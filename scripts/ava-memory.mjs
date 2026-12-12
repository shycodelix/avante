#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-memory — mirror memory/*.md into AVA_MEMORY.md.

   `AVA_MEMORY.md` is the live brain the brief (section 21.2) names. Its
   hand-written half — identity, where things live — is the file's own text and
   this script never touches it. The four `memory/*.md` files are mirrored
   below a generated marker, so the private files cannot drift from the public
   copy and a person's edit to the top of the file survives a regeneration.

     node scripts/ava-memory.mjs --write   refresh the mirrored section
     node scripts/ava-memory.mjs --check   fail when the two disagree
   --------------------------------------------------------------------------- */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, "AVA_MEMORY.md");

export const START = "<!-- generated:memory-mirror:start -->";
export const END = "<!-- generated:memory-mirror:end -->";

/** Order matters: who, the rules, the decisions, then what broke. */
export const SOURCES = [
  ["memory/andy.md", "Andy"],
  ["memory/rules.md", "The rules"],
  ["memory/decisions.md", "Decisions"],
  ["memory/lessons.md", "What broke, and why"],
];

/** The hand-written part: everything before the generated marker. */
export function lead(text) {
  const at = text.indexOf(START);
  const head = at >= 0 ? text.slice(0, at) : text;
  return head.trimEnd();
}

/**
 * The file's new text: the lead unchanged, then the four sources under the
 * marker. The first heading of each source is dropped because the section
 * heading here already says it; every other line is kept verbatim.
 */
export function render(root = ROOT) {
  const current = existsSync(OUT) ? readFileSync(OUT, "utf8") : "# Ava's memory\n";
  const parts = [lead(current), "", START, ""];
  for (const [path, title] of SOURCES) {
    const full = join(root, path);
    if (!existsSync(full)) throw new Error(`${path} is missing, so AVA_MEMORY.md cannot be built`);
    const lines = readFileSync(full, "utf8").replace(/\r\n/g, "\n").split("\n");
    const body = lines[0].startsWith("# ") ? lines.slice(1) : lines;
    parts.push(`## ${title}`, "", body.join("\n").trim(), "");
  }
  parts.push(END, "");
  return `${parts.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;
}

const arg = process.argv[2] || "--check";
const text = render();
if (arg === "--write") {
  writeFileSync(OUT, text);
  console.log(`ava-memory: wrote AVA_MEMORY.md (${text.split("\n").length} lines)`);
} else if (arg === "--check") {
  const current = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  if (current !== text) {
    console.error("ava-memory: AVA_MEMORY.md is stale. Run: node scripts/ava-memory.mjs --write");
    process.exit(1);
  }
  console.log("ava-memory: AVA_MEMORY.md matches memory/*.md");
} else {
  console.error("ava-memory: use --write or --check");
  process.exit(2);
}
