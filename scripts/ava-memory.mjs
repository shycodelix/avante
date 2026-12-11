#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-memory — compile AVA_MEMORY.md from memory/*.md.

   `AVA_MEMORY.md` is the live brain the brief (section 21.2) names: decisions,
   fixes, routing quirks and lessons in one file, mirrored into every consumer.
   It is generated, never hand-edited, so the four private files cannot drift
   from the one public copy.

     node scripts/ava-memory.mjs --write   write AVA_MEMORY.md
     node scripts/ava-memory.mjs --check   fail when the two disagree
   --------------------------------------------------------------------------- */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, "AVA_MEMORY.md");

/** Order matters: who, the rules, the decisions, then what broke. */
export const SOURCES = [
  ["memory/andy.md", "Andy"],
  ["memory/rules.md", "The rules"],
  ["memory/decisions.md", "Decisions"],
  ["memory/lessons.md", "What broke, and why"],
];

/**
 * The file's text. The first heading of each source is dropped because the
 * section heading here already says it; every other line is kept verbatim.
 */
export function render(root = ROOT) {
  const parts = [
    "# AVA_MEMORY",
    "",
    "The live brain: decisions, fixes, routing quirks and lessons. Generated from",
    "`memory/*.md` by `node scripts/ava-memory.mjs --write`; do not edit it by hand.",
    "It is mirrored into every consumer with `packages/avante-embedded/`, so a",
    "consumer with no network still knows what the engine knows.",
    "",
  ];
  for (const [path, title] of SOURCES) {
    const full = join(root, path);
    if (!existsSync(full)) throw new Error(`${path} is missing, so AVA_MEMORY.md cannot be built`);
    const lines = readFileSync(full, "utf8").replace(/\r\n/g, "\n").split("\n");
    const body = lines[0].startsWith("# ") ? lines.slice(1) : lines;
    parts.push(`## ${title}`, "", body.join("\n").trim(), "");
  }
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
