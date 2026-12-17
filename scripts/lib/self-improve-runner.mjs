/* ---------------------------------------------------------------------------
   The real side effects of the self-improvement loop.

   Pure planning lives in `packages/avante-engine-sdk/src/self-improve.js`.
   This module owns the one place that touches git and the test runner:

   - a separate git worktree branch (`ava/self-<slug>`);
   - the full suite (`npm test`) in that worktree;
   - one commit, then a fast-forward onto master only when the suite passed;
   - a worktree cleanup, and never a push, deploy, message or spend.

   Every command passes `selfImproveActionAllowed` first. Tests inject their
   own tools; the night worker uses these defaults.
   --------------------------------------------------------------------------- */

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import {
  DAILY_LAND_CAP,
  IMPROVE_QUEUE_PATH,
  SELF_IMPROVE_PATH,
  assertSelfImproveSafe,
  improvementDecision,
  landSelfImprovement,
  landedReportEntries,
  markImprovementDone,
  materializeImprovement,
  proposeImprovements,
  queueState,
  selfLedgerState,
} from "../../packages/avante-engine-sdk/src/self-improve.js";
import { ANDREW_RULES_PATH } from "../../packages/avante-engine-sdk/src/rules-file.js";
import { readEntryContext, readIf, writeAt } from "./ava-entry.mjs";

function runGit(cwd, args, { spawn = spawnSync } = {}) {
  assertSelfImproveSafe(`git ${args.join(" ")}`);
  const out = spawn("git", ["-C", cwd, ...args], { encoding: "utf8", timeout: 120000 });
  if (out?.status !== 0) {
    const text = `${out?.stdout || ""}\n${out?.stderr || ""}`.trim();
    throw new Error(`git ${args[0]} failed: ${text.split("\n").filter(Boolean).pop() || out?.status}`);
  }
  return String(out.stdout || "").trim();
}

/** Run the full suite in the worktree; returns ok, passed, failed and the tail. */
export function runFullSuite({ cwd, spawn = spawnSync, timeoutMs = 30 * 60000 } = {}) {
  assertSelfImproveSafe("npm test");
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const out = spawn(npm, ["test"], { cwd, encoding: "utf8", timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 });
  const text = `${out?.stdout || ""}\n${out?.stderr || ""}`;
  let passed = 0;
  let failed = 0;
  for (const match of text.matchAll(/^[ℹ#]\s*pass\s+(\d+)\s*$/gm)) passed += Number(match[1]);
  for (const match of text.matchAll(/^[ℹ#]\s*fail\s+(\d+)\s*$/gm)) failed += Number(match[1]);
  const tail = text.split("\n").filter(Boolean).slice(-12).join("\n");
  return {
    ok: out?.status === 0,
    status: out?.status ?? 1,
    passed,
    failed,
    command: "npm test",
    full: true,
    tail,
  };
}

export function createRealSelfImproveTools({ repoRoot, spawn = spawnSync, now = () => Date.now(), timeoutMs = 30 * 60000 } = {}) {
  const worktreeAdd = async ({ branch, base = "HEAD" }) => {
    const parent = mkdtempSync(join(tmpdir(), "ava-self-"));
    const cwd = join(parent, "worktree");
    mkdirSync(cwd, { recursive: true });
    runGit(repoRoot, ["worktree", "add", "-b", branch, cwd, base], { spawn });
    return { cwd, dir: cwd, branch };
  };
  const apply = async ({ cwd, proposal, day }) => {
    const rulesText = readIf(cwd, ANDREW_RULES_PATH, "");
    const existing = {};
    for (const file of proposal.files || []) {
      const path = typeof file === "string" ? file : file.path;
      if (path && existsSync(join(cwd, path))) existing[path] = readFileSync(join(cwd, path), "utf8");
    }
    if (proposal.kind === "rule" || proposal.kind === "prompt") existing[ANDREW_RULES_PATH] = rulesText;
    const built = materializeImprovement(proposal, { rulesText, day, existing });
    if (!built.ok) return { files: [] };
    const files = [];
    for (const [path, content] of Object.entries(built.files)) {
      const before = existsSync(join(cwd, path)) ? readFileSync(join(cwd, path), "utf8") : "";
      writeAt(cwd, path, content);
      const beforeLines = before ? before.split("\n") : [];
      const afterLines = String(content).split("\n");
      files.push({
        path,
        action: before ? "edit" : "add",
        content: String(content),
        addedText: String(content),
        removedText: before,
        addedLines: Math.max(0, afterLines.length - beforeLines.length),
        removedLines: Math.max(0, beforeLines.length - afterLines.length),
      });
    }
    return { files };
  };
  const runTests = async ({ cwd }) => runFullSuite({ cwd, spawn, timeoutMs });
  const commit = async ({ cwd, message, files = [] }) => {
    runGit(cwd, ["add", "-A"], { spawn });
    const status = runGit(cwd, ["status", "--porcelain"], { spawn });
    if (!status) throw new Error("self-improve: nothing to commit");
    runGit(cwd, ["commit", "-q", "-m", message], { spawn });
    const sha = runGit(cwd, ["rev-parse", "HEAD"], { spawn });
    return { sha, commits: 1 };
  };
  const merge = async ({ branch }) => {
    try {
      runGit(repoRoot, ["merge", "--ff-only", branch], { spawn });
      return { ok: true };
    } catch (error) {
      return { ok: false, error: String(error?.message || error) };
    }
  };
  const cleanup = async ({ cwd, branch }) => {
    try { runGit(repoRoot, ["worktree", "remove", "--force", cwd], { spawn }); } catch { /* already gone */ }
    try { runGit(repoRoot, ["branch", "-D", branch], { spawn }); } catch { /* already gone */ }
  };
  return { worktreeAdd, apply, runTests, commit, merge, cleanup, now };
}

/**
 * One night's self-improvement: pick one queued (or proposed) improvement,
 * build it in a worktree, run the full suite, land it only when green, and
 * return the report entry. A risky decision returns one line asking the user.
 */
export async function nightSelfImprove({
  root,
  day = "",
  ledgerText = null,
  cap = DAILY_LAND_CAP,
  now = Date.now(),
  deadline = null,
  secrets = [],
  tools = null,
  queueText = null,
  proposals = null,
  spawn = spawnSync,
  timeoutMs = 30 * 60000,
  approval = "",
  approvedBy = "andy",
} = {}) {
  if (!root) throw new Error("self-improve: root is required");
  if (deadline && Number(now) >= Number(deadline)) {
    return { landed: false, action: "wake", line: "wake time reached; no improvement started", asked: "", entry: null, rulesBlock: readEntryContext(root, "night").rulesBlock };
  }
  const ctx = readEntryContext(root, "night");
  const ledger = ledgerText ?? readIf(root, SELF_IMPROVE_PATH, "");
  const queue = queueText ?? readIf(root, IMPROVE_QUEUE_PATH, "");
  const lessons = readIf(root, "memory/lessons.jsonl", "");
  const roadmap = readIf(root, "ROADMAP_LEDGER.md", "");
  let pending = queueState(queue).pending;
  if (!pending.length) pending = proposeImprovements({ lessons, roadmapText: roadmap, limit: 8 });
  if (!pending.length) return { landed: false, action: "none", line: "no improvement to pick tonight", asked: "", entry: null, ledgerText: ledger, rulesBlock: ctx.rulesBlock, rulesPath: ctx.rulesPath, rulesPresent: ctx.rulesPresent };
  const chosen = pending[0];
  const decision = improvementDecision(chosen, { ledgerText: ledger, day, cap, repo: "shycodelix/avante", secrets });
  if (!decision.allowed) {
    const due = decision.action === "ask" ? String(decision.line) : "";
    if (due) {
      const nextLedger = `${ledger.trimEnd()}${ledger.trim() ? "\n" : ""}${JSON.stringify({ op: "asked", day, line: due })}\n`;
      writeAt(root, SELF_IMPROVE_PATH, nextLedger);
      return { landed: false, action: "ask", line: due, asked: due, entry: null, ledgerText: nextLedger, rulesBlock: ctx.rulesBlock };
    }
    return { landed: false, action: "refuse", line: decision.line, asked: "", entry: null, ledgerText: ledger, violations: decision.violations, rulesBlock: ctx.rulesBlock };
  }
  const material = materializeImprovement(chosen, { rulesText: ctx.rulesText, day, existing: {} });
  if (!material.ok && !chosen.edits) {
    const line = material.needsAgent ? `Need your call on "${chosen.title}": it needs an agent-written diff` : `refused: ${material.reason}`;
    return { landed: false, action: material.needsAgent ? "ask" : "refuse", line, asked: material.needsAgent ? line : "", entry: null, ledgerText: ledger, rulesBlock: ctx.rulesBlock };
  }
  const impl = tools || createRealSelfImproveTools({ repoRoot: root, spawn, timeoutMs });
  const result = await landSelfImprovement({
    proposal: chosen,
    ledgerText: ledger,
    day,
    cap,
    repo: "shycodelix/avante",
    secrets,
    approval,
    approvedBy,
    worktreeAdd: impl.worktreeAdd,
    apply: impl.apply,
    runTests: impl.runTests,
    commit: impl.commit,
    merge: impl.merge,
    cleanup: impl.cleanup,
    now,
  });
  if (result.landed) {
    writeAt(root, SELF_IMPROVE_PATH, result.ledgerText);
    const qs = queueState(queue);
    if (qs.pending.some((entry) => entry.id === chosen.id)) {
      writeAt(root, IMPROVE_QUEUE_PATH, markImprovementDone(queue, chosen.id, { sha: result.sha, day }));
    }
  } else if (result.action === "ask" || result.action === "awaiting-approval") {
    const nextLedger = `${ledger.trimEnd()}${ledger.trim() ? "\n" : ""}${JSON.stringify({ op: "asked", day, line: result.line, ...(result.draft ? { proposal: result.draft.id } : {}) })}\n`;
    writeAt(root, SELF_IMPROVE_PATH, nextLedger);
    if (result.draft) result.askedDraft = result.draft.text;
  }
  return {
    ...result,
    asked: result.action === "ask" || result.action === "awaiting-approval" ? result.line : "",
    entry: result.reportEntry || null,
    rulesBlock: ctx.rulesBlock,
    rulesPath: ctx.rulesPath,
    rulesPresent: ctx.rulesPresent,
  };
}

export { landedReportEntries, selfLedgerState };
