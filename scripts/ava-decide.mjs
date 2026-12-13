#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-decide — take one action through the ladder and leave one line.

     node scripts/ava-decide.mjs --kind edit --chose "renamed the test" \
       --undo "git revert abc1234" [--why "the old name was wrong"] \
       [--lines 12] [--reversible] [--free] [--owns] [--gate-passed] [--dry]

   Prints exactly one line on stdout — the rung, the rule, and whether the
   action must be asked first — so a pass can read it the way it reads the
   heartbeat's one decision. Notes go to stderr.

   `--dry` decides and prints without writing the log, for a plan.
   --------------------------------------------------------------------------- */

import { classify, decisionLine, rungTells } from "../packages/avante-engine-sdk/src/authority.js";
import { appendDecision, decide, loadAuthority } from "./lib/decisions.mjs";

const arg = (name, fallback = "") => {
  const at = process.argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = process.argv[at + 1];
  return next && !next.startsWith("--") ? next : true;
};
const has = (name) => process.argv.includes(`--${name}`);

const kind = String(arg("kind", "")).trim();
if (!kind) {
  console.error("ava-decide: --kind is required (edit, test, merge, spend, message, …)");
  process.exit(2);
}

const action = {
  kind,
  lines: Number(arg("lines", "")) || undefined,
  reversible: has("reversible") || undefined,
  free: has("free") || undefined,
  owns: has("owns") || undefined,
  gatePassed: has("gate-passed") || undefined,
};
for (const key of Object.keys(action)) if (action[key] === undefined) delete action[key];

const chose = String(arg("chose", "")).trim();
const undo = String(arg("undo", "")).trim();
const why = String(arg("why", "")).trim();

const table = loadAuthority();
const verdict = classify(action, table);

if (has("dry")) {
  const line = decisionLine({ rule: verdict.rule, rung: verdict.rung, action: kind, chose: chose || "decided", why: why || verdict.text, undo: undo || "nothing to undo" });
  console.log(`${verdict.rung} ${verdict.rule}${verdict.gap ? " gap" : ""}${rungTells(verdict.rung, table) ? " tell" : ""}`);
  console.error(line);
} else if (!chose || !undo) {
  // A real log line needs what was chosen and how to undo it: a blank undo is
  // the one field that makes a decision hard to reverse after the fact.
  console.error("ava-decide: --chose and --undo are required unless --dry is set");
  process.exit(2);
} else {
  const out = decide(action, { root: undefined, chose, why, undo });
  console.log(`${out.verdict.rung} ${out.verdict.rule}${out.verdict.gap ? " gap" : ""}${rungTells(out.verdict.rung, table) ? " tell" : ""}`);
  console.error(`logged ${out.lines.length} line(s) in docs/decisions.log`);
  if (out.rule) console.error(`learned rule ${out.rule.id} in registry/authority.json`);
}

void appendDecision;
