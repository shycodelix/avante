#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-self-improve — propose, queue, check and land one change to Ava.

     node scripts/ava-self-improve.mjs propose [--limit 8] [--json]
     node scripts/ava-self-improve.mjs queue --title "Add rule: …" --kind rule --rule "…" [--day …]
     node scripts/ava-self-improve.mjs show --proposal proposal.json
     node scripts/ava-self-improve.mjs approve --proposal proposal.json --yes [--day …]
     node scripts/ava-self-improve.mjs reject --proposal proposal.json [--reason …]
     node scripts/ava-self-improve.mjs status [--day 2026-12-16]
     node scripts/ava-self-improve.mjs check --proposal proposal.json
     node scripts/ava-self-improve.mjs plan --proposal proposal.json
     node scripts/ava-self-improve.mjs run [--day …]      # the night step, real worktree

   The hard limits: one branch/worktree, full `npm test`, one commit, one
   ledger row, daily cap, no secrets or lockfiles, no test deletion, no guard
   weakening, no consumer push, no deploy, no send, no spend. A risky change or
   a user decision stops with one line. Every entry reads docs/andrew-rules.md.
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  DAILY_LAND_CAP,
  IMPROVE_QUEUE_PATH,
  SELF_IMPROVE_PATH,
  SELF_IMPROVE_KINDS,
  approveImprovement,
  improvementDecision,
  isApprovalYes,
  landedReportEntries,
  materializeImprovement,
  proposalDraft,
  proposeImprovements,
  rejectImprovement,
  queueImprovement,
  queueState,
  selfLedgerState,
} from "../packages/avante-engine-sdk/src/self-improve.js";
import { readEntryContext, readIf, writeAt } from "./lib/ava-entry.mjs";
import { nightSelfImprove } from "./lib/self-improve-runner.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function flag(argv, name, fallback = "") {
  const at = argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}
const has = (argv, name) => argv.includes(`--${name}`);

function freeWords(argv) {
  const valueFlags = new Set(["root", "limit", "day", "title", "kind", "rule", "reason", "source", "proposal", "id", "approval", "by"]);
  const out = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith("--")) {
      if (valueFlags.has(argv[i].slice(2))) i += 1;
      continue;
    }
    out.push(argv[i]);
  }
  return out;
}

function readProposal(argv) {
  const file = flag(argv, "proposal", "");
  const id = flag(argv, "id", "");
  if (!file && id) return null;
  const raw = file ? readFileSync(file, "utf8") : readFileSync(0, "utf8");
  return JSON.parse(raw);
}

function proposalFor(argv, queue) {
  const proposal = readProposal(argv);
  if (proposal) return proposal;
  const id = flag(argv, "id", "");
  return queueState(queue).pending.find((entry) => String(entry.id) === id) || null;
}

export function selfImproveCli(argv = process.argv.slice(2), { root = ROOT, stdout = console.log, stderr = console.error } = {}) {
  if (has(argv, "root")) root = flag(argv, "root", root) || root;
  const ctx = readEntryContext(root, "cli");
  const verb = freeWords(argv)[0] || "status";
  const day = flag(argv, "day", new Date().toISOString().slice(0, 10));
  const ledger = readIf(root, SELF_IMPROVE_PATH, "");
  const queue = readIf(root, IMPROVE_QUEUE_PATH, "");
  if (verb === "propose") {
    const proposals = proposeImprovements({
      lessons: readIf(root, "memory/lessons.jsonl", ""),
      roadmapText: readIf(root, "ROADMAP_LEDGER.md", ""),
      limit: Number(flag(argv, "limit", "8")) || 8,
    });
    if (has(argv, "json")) stdout(JSON.stringify({ proposals, drafts: proposals.map(proposalDraft), rulesRead: Boolean(ctx.rulesText.trim()), rulesPath: ctx.rulesPath, rulesBlock: ctx.rulesBlock }, null, 2));
    else {
      if (!proposals.length) stdout("no improvements proposed");
      for (const proposal of proposals) stdout(proposalDraft(proposal).text);
      stdout(`rules read: ${ctx.rulesPath} (${ctx.rulesPresent ? "present" : "missing"})`);
    }
    return 0;
  }
  if (verb === "show") {
    const proposal = proposalFor(argv, queue);
    if (!proposal) {
      stderr("ava-self-improve: usage: show --proposal proposal.json | show --id <queue-id>");
      return 2;
    }
    stdout(has(argv, "json") ? JSON.stringify(proposalDraft(proposal), null, 2) : proposalDraft(proposal).text);
    return 0;
  }
  if (verb === "approve") {
    const proposal = proposalFor(argv, queue);
    if (!proposal) {
      stderr("ava-self-improve: usage: approve --proposal proposal.json --yes");
      return 2;
    }
    const approval = has(argv, "yes") ? "yes" : flag(argv, "approval", "");
    if (!isApprovalYes(approval, proposal.id)) {
      stderr('ava-self-improve: approval needs a clear yes (--yes); nothing landed or pushed');
      return 2;
    }
    try {
      const out = approveImprovement(ledger, { id: proposal.id, approval, by: flag(argv, "by", "andy"), day });
      if (out.created) writeAt(root, SELF_IMPROVE_PATH, out.text);
      stdout(`${out.created ? "approved" : "already approved"} ${proposal.id}; nothing is pushed. Run the night step or land it after the full suite passes.`);
      stdout(proposalDraft(proposal).text);
      return 0;
    } catch (error) {
      stderr(`ava-self-improve: ${error.message}`);
      return 2;
    }
  }
  if (verb === "reject") {
    const proposal = proposalFor(argv, queue);
    if (!proposal) {
      stderr("ava-self-improve: usage: reject --proposal proposal.json [--reason …]");
      return 2;
    }
    try {
      const out = rejectImprovement(ledger, { id: proposal.id, by: flag(argv, "by", "andy"), day, reason: flag(argv, "reason", "") });
      if (out.created) writeAt(root, SELF_IMPROVE_PATH, out.text);
      stdout(`${out.created ? "rejected" : "already rejected"} ${proposal.id}.`);
      return 0;
    } catch (error) {
      stderr(`ava-self-improve: ${error.message}`);
      return 2;
    }
  }
  if (verb === "queue") {
    const title = flag(argv, "title", "") || freeWords(argv).slice(1).join(" ").trim();
    if (!title) {
      stderr('ava-self-improve: usage: queue --title "Add rule: …" --kind rule --rule "…"');
      return 2;
    }
    const filesRaw = flag(argv, "files", "");
    const improvement = {
      title,
      kind: SELF_IMPROVE_KINDS.includes(flag(argv, "kind", "docs")) ? flag(argv, "kind", "docs") : "docs",
      files: filesRaw ? filesRaw.split(",").map((entry) => entry.trim()).filter(Boolean) : undefined,
      rule: flag(argv, "rule", ""),
      reason: flag(argv, "reason", ""),
      source: flag(argv, "source", "cli"),
      risky: has(argv, "risky"),
      needsDecision: has(argv, "needs-decision"),
    };
    if (improvement.kind === "rule" && !improvement.files) improvement.files = ["docs/andrew-rules.md"];
    const out = queueImprovement(queue, improvement, { day });
    if (out.created) writeAt(root, IMPROVE_QUEUE_PATH, out.text);
    stdout(out.created ? `queued ${out.id}: ${improvement.title}` : `already queued as ${out.id}`);
    stdout(proposalDraft(out.improvement).text);
    return 0;
  }
  if (verb === "status") {
    const state = selfLedgerState(ledger);
    const pending = queueState(queue).pending;
    const today = state.landed.filter((row) => row.day === day).length;
    if (has(argv, "json")) {
      stdout(JSON.stringify({
        landed: state.landed,
        asked: state.asked,
        failed: state.failed,
        approved: state.approved,
        rejected: state.rejected,
        today,
        cap: DAILY_LAND_CAP,
        pending,
        drafts: pending.map(proposalDraft),
        rulesPath: ctx.rulesPath,
        rulesRead: Boolean(ctx.rulesText.trim()),
        rulesBlock: ctx.rulesBlock,
      }, null, 2));
      return 0;
    }
    stdout(`ledger: ${state.landed.length} landed, ${state.asked.length} asked, ${state.failed.length} failed`);
    stdout(`today ${day}: ${today} of ${DAILY_LAND_CAP} landed change(s) allowed`);
    stdout(`queue: ${pending.length} pending`);
    for (const row of landedReportEntries(ledger, day)) stdout(`landed ${row.sha} — ${row.title} · ${row.revert}`);
    for (const proposal of pending) stdout(proposalDraft(proposal).text);
    stdout(`rules read: ${ctx.rulesPath} (${ctx.rulesPresent ? "present" : "missing"})`);
    return 0;
  }
  if (verb === "check") {
    let proposal;
    try {
      proposal = readProposal(argv);
    } catch (error) {
      stderr(`ava-self-improve: could not read the proposal (${error.message})`);
      return 2;
    }
    const decision = improvementDecision(proposal, { ledgerText: ledger, day, cap: DAILY_LAND_CAP });
    stdout(`${decision.action}${decision.line ? `: ${decision.line}` : ""}`);
    if (has(argv, "json")) stdout(JSON.stringify({ ...decision, rulesPath: ctx.rulesPath, rulesRead: Boolean(ctx.rulesText.trim()), rulesBlock: ctx.rulesBlock }, null, 2));
    return decision.allowed ? 0 : 2;
  }
  if (verb === "plan") {
    let proposal;
    try {
      proposal = readProposal(argv);
    } catch (error) {
      stderr(`ava-self-improve: could not read the proposal (${error.message})`);
      return 2;
    }
    const decision = improvementDecision(proposal, { ledgerText: ledger, day, cap: DAILY_LAND_CAP });
    if (!decision.allowed) {
      stdout(`${decision.action}: ${decision.line}`);
      return 2;
    }
    const out = materializeImprovement(proposal, { rulesText: ctx.rulesText, day });
    if (!out.ok) {
      stdout(out.needsAgent ? `needs an agent-written diff: ${out.reason}` : `nothing to write: ${out.reason}`);
      return 2;
    }
    for (const [path, content] of Object.entries(out.files)) stdout(`${path}: ${String(content).split("\n").length} line(s)`);
    return 0;
  }
  if (verb === "run") {
    const out = nightSelfImprove({ root, day, approval: flag(argv, "approval", ""), approvedBy: flag(argv, "by", "andy") });
    stdout(out.line || (out.landed ? `landed ${out.sha}` : out.action));
    if (out.draft) stdout(out.draft.text);
    if (out.entry) stdout(`revert: ${out.entry.revert}`);
    return out.landed ? 0 : out.action === "none" ? 0 : 1;
  }
  stderr("usage: ava-self-improve propose | queue | show | approve --yes | reject | status | check --proposal file | plan --proposal file | run");
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(selfImproveCli());
}
