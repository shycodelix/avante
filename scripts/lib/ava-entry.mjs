/* ---------------------------------------------------------------------------
   Every entry point reads the user's rules the same way.

   The rule file is `docs/andrew-rules.md`; this helper reads it and returns the
   parsed rules, the prompt block and whether the file was present. The scripts
   for feeds, answers, lessons, self-improvement and the night runner all call
   `readEntryContext` before they do anything else.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { ANDREW_RULES_PATH, parseRulesFile, rulesBlock, rulesCommand, rulesForStatus } from "../../packages/avante-engine-sdk/src/rules-file.js";
import { LESSONS_JOURNAL_PATH, lessonBlock, lessonCommand } from "../../packages/avante-engine-sdk/src/lessons.js";
import { IMPROVE_QUEUE_PATH, SELF_IMPROVE_PATH, approveImprovement, proposalDraft, queueState, rejectImprovement } from "../../packages/avante-engine-sdk/src/self-improve.js";

export const ENTRY_SURFACES = Object.freeze(["cli", "api", "telegram", "desktop", "night"]);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");

export function readIf(root, path, fallback = "") {
  const full = join(root, path);
  return existsSync(full) ? readFileSync(full, "utf8") : fallback;
}

export function writeAt(root, path, text) {
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, String(text ?? ""), "utf8");
  return full;
}

/** Read the rules file for one entry point. Never throws when it is missing. */
export function readEntryContext(root, surface = "cli") {
  const path = join(root, ANDREW_RULES_PATH);
  const present = existsSync(path);
  const rulesText = present ? readFileSync(path, "utf8") : "";
  const parsed = parseRulesFile(rulesText);
  return {
    root,
    surface,
    rulesPath: ANDREW_RULES_PATH,
    rulesPresent: present,
    rulesText,
    rules: parsed,
    rulesBlock: rulesBlock(rulesText),
    rulesStatus: rulesForStatus(rulesText),
    readOn: new Date().toISOString(),
  };
}

/** `/rules` and `/remember` for any entry point; writes only when the file changed. */
export function runRulesEntry({ root = ROOT, surface = "cli", text = "", secrets = [], day = "" } = {}) {
  const ctx = readEntryContext(root, surface);
  const out = rulesCommand(text, { rulesText: ctx.rulesText, secrets, day });
  const changed = Boolean(out.handled && out.rulesText !== ctx.rulesText);
  if (changed) writeAt(root, ANDREW_RULES_PATH, out.rulesText);
  return {
    ...out,
    entry: changed ? readEntryContext(root, surface) : ctx,
    rulesPath: ctx.rulesPath,
    rulesPresent: ctx.rulesPresent,
    changed,
  };
}

/** `/lesson`, `/teach` and `/lessons` for any entry point; writes only when changed. */
export function runLessonEntry({ root = ROOT, surface = "cli", text = "", secrets = [], day = "", who = "" } = {}) {
  const ctx = readEntryContext(root, surface);
  const journal = readIf(root, LESSONS_JOURNAL_PATH, "");
  const out = lessonCommand(text, { journal, day: day || new Date().toISOString().slice(0, 10), surface, who, secrets });
  const changed = Boolean(out.handled && out.lessonJournal !== journal);
  if (changed) writeAt(root, LESSONS_JOURNAL_PATH, out.lessonJournal);
  return {
    ...out,
    entry: changed ? readEntryContext(root, surface) : ctx,
    lessonsPath: LESSONS_JOURNAL_PATH,
    changed,
  };
}

/** `/approve <id>` or `/reject <id>` for one queued proposal; only Andy's yes lands. */
export function runApprovalEntry({ root = ROOT, text = "", day = "", who = "andy" } = {}) {
  const raw = String(text ?? "").trim();
  const match = /^(?:\/approve\s+(\S+)|yes\s+([a-z0-9._-]+))$/i.exec(raw) || /^\/reject\s+(\S+)(?:\s+([\s\S]*))?$/i.exec(raw);
  if (!match) return { handled: false, ok: false, reply: "" };
  const reject = /^\/reject\b/i.test(raw);
  const id = match[1] && !reject ? match[1] : match[2] && !reject ? match[2] : match[1];
  const queue = readIf(root, IMPROVE_QUEUE_PATH, "");
  const proposal = queueState(queue).pending.find((entry) => String(entry.id) === id);
  if (!proposal) return { handled: true, ok: false, command: reject ? "reject" : "approve", reply: `no pending proposal ${id}; nothing changed.` };
  const ledger = readIf(root, SELF_IMPROVE_PATH, "");
  try {
    const out = reject
      ? rejectImprovement(ledger, { id, by: who, day, reason: String(match[3] || "") })
      : approveImprovement(ledger, { id, approval: "yes", by: who, day });
    if (out.created) writeAt(root, SELF_IMPROVE_PATH, out.text);
    return {
      handled: true,
      ok: true,
      command: reject ? "reject" : "approve",
      proposal,
      approved: !reject,
      reply: reject
        ? `Rejected ${id}. Nothing lands or is pushed.`
        : `${out.created ? "Approved" : "Already approved"} ${id}. It can land only after the full suite passes; nothing is pushed.\n${proposalDraft(proposal).text}`,
    };
  } catch (error) {
    return { handled: true, ok: false, command: reject ? "reject" : "approve", reply: String(error?.message || error) };
  }
}

/** The relevant lessons for one task, read fresh from Ava's lessons file. */
export function readLessonBlock(root = ROOT, task = "", { secrets = [], limit = 4, cap } = {}) {
  if (!String(task || "").trim()) return "";
  return lessonBlock(readIf(root, LESSONS_JOURNAL_PATH, ""), { task, secrets, limit, ...(cap ? { cap } : {}) });
}

export { readFileSync };
