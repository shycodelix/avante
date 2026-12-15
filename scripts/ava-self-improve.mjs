#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-self-improve — propose, queue, check and land one change to Ava.

     node scripts/ava-self-improve.mjs propose [--limit 8] [--json]
     node scripts/ava-self-improve.mjs queue --title "Add rule: …" --kind rule --rule "…" [--day …]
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
  improvementDecision,
  landedReportEntries,
  materializeImprovement,
  proposeImprovements,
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
  const valueFlags = new Set(["root", "limit", "day", "title", "kind", "rule", "reason", "source", "proposal"]);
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
  const raw = file ? readFileSync(file, "utf8") : readFileSync(0, "utf8");
  return JSON.parse(raw);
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
    if (has(argv, "json")) stdout(JSON.stringify({ proposals, rulesRead: Boolean(ctx.rulesText.trim()), rulesPath: ctx.rulesPath, rulesBlock: ctx.rulesBlock }, null, 2));
    else {
      if (!proposals.length) stdout("no improvements proposed");
      for (const proposal of proposals) stdout(`${proposal.id} · ${proposal.kind} · ${proposal.title}${proposal.needsDecision ? " · needs your decision" : ""} · ${proposal.source}`);
      stdout(`rules read: ${ctx.rulesPath} (${ctx.rulesPresent ? "present" : "missing"})`);
    }
    return 0;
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
        today,
        cap: DAILY_LAND_CAP,
        pending,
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
    const out = nightSelfImprove({ root, day });
    stdout(out.line || (out.landed ? `landed ${out.sha}` : out.action));
    if (out.entry) stdout(`revert: ${out.entry.revert}`);
    return out.landed ? 0 : out.action === "none" ? 0 : 1;
  }
  stderr("usage: ava-self-improve propose | queue | status | check --proposal file | plan --proposal file | run");
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(selfImproveCli());
}
