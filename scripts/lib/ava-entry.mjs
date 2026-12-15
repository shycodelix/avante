/* ---------------------------------------------------------------------------
   Every entry point reads the user's rules the same way.

   The rule file is `docs/andrew-rules.md`; this helper reads it and returns the
   parsed rules, the prompt block and whether the file was present. The scripts
   for feeds, answers, lessons, self-improvement and the night runner all call
   `readEntryContext` before they do anything else.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { ANDREW_RULES_PATH, parseRulesFile, rulesBlock, rulesForStatus } from "../../packages/avante-engine-sdk/src/rules-file.js";

export const ENTRY_SURFACES = Object.freeze(["cli", "api", "telegram", "desktop", "night"]);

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

export { readFileSync };
