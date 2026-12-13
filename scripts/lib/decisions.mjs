/* ---------------------------------------------------------------------------
   The write half of the authority ladder.

   `authority.js` decides; this file touches the disk. Two files, one writer
   each:

   - `docs/decisions.log` only ever grows. `appendDecision` opens it for append,
     never for write, and refuses a line with a newline in it.
   - `registry/authority.json` gains a rule when an action matched none.
     `learnRule` reads the table, adds the rule through `withRule` (which keeps
     a duplicate id out) and writes the whole file back with the same shape.

   Kept apart from the module so a browser bundle never pulls `node:fs` in.
   --------------------------------------------------------------------------- */

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  AUTHORITY_PATH, DECISIONS_LOG, classify, decisionLine, parseDecisions, ruleForGap, withRule,
} from "../../packages/avante-engine-sdk/src/authority.js";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export function authorityPath(root = ROOT) {
  return resolve(root, AUTHORITY_PATH);
}

export function decisionsPath(root = ROOT) {
  return resolve(root, DECISIONS_LOG);
}

/** The table as data. A missing file throws: an empty ladder decides nothing. */
export function loadAuthority(root = ROOT) {
  return JSON.parse(readFileSync(authorityPath(root), "utf8"));
}

/**
 * Append one decision. Returns the line it wrote.
 *
 * Append-only by construction: no truncation, no rewrite, no reordering. The
 * one guard is the shape — a newline would make one decision look like two.
 */
export function appendDecision(decision, { root = ROOT, at = new Date() } = {}) {
  const line = decisionLine(decision, at);
  if (line.includes("\n")) throw new Error("decisions: a decision is one line");
  const file = decisionsPath(root);
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, `${line}\n`, "utf8");
  return line;
}

/** The log as records. Missing log is an empty log, not an error. */
export function readDecisions(root = ROOT) {
  const file = decisionsPath(root);
  return existsSync(file) ? parseDecisions(readFileSync(file, "utf8")) : [];
}

/** Whether one log is a prefix of another: the append-only invariant, checked. */
export function onlyAppended(before, after) {
  return String(after).startsWith(String(before));
}

/**
 * Decide one action and write its line. A gap asks first and writes the rule
 * it learned, in that order: the line for the ask, then the rule, then the
 * line that says the rule was written — three records, none of them lost.
 */
export function decide(action, { root = ROOT, chose, why, undo, at = new Date(), learn = true } = {}) {
  const table = loadAuthority(root);
  const verdict = classify(action, table);
  const lines = [];
  lines.push(appendDecision({
    rule: verdict.rule,
    rung: verdict.rung,
    action: action.kind,
    chose,
    why: why || verdict.text,
    undo,
  }, { root, at }));

  let rule = null;
  if (verdict.gap && learn) {
    rule = ruleForGap(action, { id: `gap-${String(action.kind).replace(/[^a-z0-9-]/gi, "-").toLowerCase()}` });
    learnRule(rule, { root, at });
    lines.push(appendDecision({
      rule: rule.id,
      rung: rule.rung,
      action: action.kind,
      chose: "wrote the rule this action was missing",
      why: "a decision that matches no rule is a rule gap",
      undo: `remove rule ${rule.id} from ${AUTHORITY_PATH}`,
    }, { root, at }));
  }
  return { verdict, rule, lines };
}

/** Add a rule to the table. Same shape, same order, one trailing newline. */
export function learnRule(rule, { root = ROOT } = {}) {
  const table = loadAuthority(root);
  const next = withRule(table, rule);
  if (next === table) return { added: false, rule };
  writeFileSync(authorityPath(root), `${JSON.stringify(next, null, 2)}\n`, "utf8");
  return { added: true, rule };
}
