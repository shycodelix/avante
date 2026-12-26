#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-memory — the facts Ava keeps, and the mirror of memory/*.md.

   Two jobs, one command:

     node scripts/ava-memory.mjs save "the words, exactly" --who andy --day 2026-12-13
     node scripts/ava-memory.mjs save "…" --replaces f-0003
     node scripts/ava-memory.mjs search "which commit is live"
     node scripts/ava-memory.mjs forget f-0002 p-1a2b3c4d
     node scripts/ava-memory.mjs notes
     node scripts/ava-memory.mjs list
     node scripts/ava-memory.mjs --write   refresh the mirror in AVA_MEMORY.md
     node scripts/ava-memory.mjs --check   fail when the mirror is stale

   The fact journal is `memory/facts.jsonl` and only ever grows: a save is a
   line, a replace is a line, a forget is a line. The facts' own words are never
   rewritten. `notes` prints the note list that goes in front of Ava every turn:
   the live facts, one per line, oldest first, exactly as saved.
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { normalizeNewline } from "../packages/avante-engine-sdk/src/normalize-newline.js";

import {
  FACTS_PATH, PASSAGE_SOURCES, forgetIds, liveFacts, noteList, passages, promptBlock, readJournal, rememberFromText, saveFact, searchMemory,
} from "../packages/avante-engine-sdk/src/recall.js";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, "AVA_MEMORY.md");
const FACTS = join(ROOT, FACTS_PATH);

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
  return (at >= 0 ? text.slice(0, at) : text).trimEnd();
}

/** The file's new text: the lead unchanged, then the four sources under the marker. */
export function render(root = ROOT) {
  const current = existsSync(OUT) ? readFileSync(OUT, "utf8") : "# Ava's memory\n";
  const parts = [lead(current), "", START, ""];
  for (const [path, title] of SOURCES) {
    const full = join(root, path);
    if (!existsSync(full)) throw new Error(`${path} is missing, so AVA_MEMORY.md cannot be built`);
    const lines = normalizeNewline(readFileSync(full, "utf8")).split("\n");
    const body = lines[0].startsWith("# ") ? lines.slice(1) : lines;
    parts.push(`## ${title}`, "", body.join("\n").trim(), "");
  }
  parts.push(END, "");
  return `${parts.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;
}

const flag = (name) => {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 ? process.argv[at + 1] : "";
};

const readFacts = () => (existsSync(FACTS) ? readFileSync(FACTS, "utf8") : "");
const writeFacts = (text) => writeFileSync(FACTS, text, "utf8");

/** Every memory file, as a map of path to text, for the passage index. */
function passageFiles() {
  const files = {};
  for (const path of PASSAGE_SOURCES) {
    const full = join(ROOT, path);
    if (existsSync(full)) files[path] = readFileSync(full, "utf8");
  }
  return files;
}

const [command, ...rest] = process.argv.slice(2);

if (command === "--write") {
  const text = render();
  writeFileSync(OUT, text);
  console.log(`ava-memory: wrote AVA_MEMORY.md (${text.split("\n").length} lines)`);
} else if (command === "--check" || command === undefined) {
  const text = render();
  const current = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  if (current !== text) {
    console.error("ava-memory: AVA_MEMORY.md is stale. Run: node scripts/ava-memory.mjs --write");
    process.exit(1);
  }
  console.log("ava-memory: AVA_MEMORY.md matches memory/*.md");
} else if (command === "save") {
  const words = rest.filter((word, at) => !word.startsWith("--") && !(at && rest[at - 1].startsWith("--"))).join(" ");
  const out = saveFact(readFacts(), {
    text: words,
    who: flag("who"),
    day: flag("day") || new Date().toISOString().slice(0, 10),
    replaces: flag("replaces"),
  });
  if (out.created) writeFacts(out.text);
  console.log(`${out.created ? "saved" : "already saved as"} ${out.id}`);
} else if (command === "remember") {
  const words = rest.join(" ");
  const out = rememberFromText(readFacts(), words, {
    who: flag("who"),
    day: flag("day") || new Date().toISOString().slice(0, 10),
  });
  if (out.text !== readFacts()) writeFacts(out.text);
  if (!out.shouldSave && !out.saved) {
    console.log("nothing kept: say what to remember, or state a lasting preference");
  } else {
    console.log(`${out.saved ? "saved" : "already saved as"} ${out.id} (${out.reason})`);
  }
} else if (command === "search") {
  const query = rest.join(" ");
  const hits = searchMemory(readFacts(), passageFiles(), query, { limit: 8 });
  if (!hits.length) console.log(`no fact or passage means "${query}"`);
  for (const hit of hits) {
    console.log(`${hit.id} · ${hit.kind} · ${hit.score.toFixed(3)} · ${hit.label} · ${hit.text.slice(0, 120)}`);
  }
  console.log(`${hits.length} hit(s) for "${query}"`);
} else if (command === "forget") {
  const out = forgetIds(readFacts(), rest);
  if (out.count) writeFacts(out.text);
  console.log(`forgot ${out.count} of ${rest.length}: ${out.forgotten.join(" ") || "nothing"}`);
} else if (command === "notes") {
  // The same block the prompt carries, so what a reader sees here is what Ava
  // reads: capped at 4 KB, oldest notes dropped first, and no block at all when
  // there is nothing to remember.
  const block = promptBlock(readFacts(), { cap: flag("cap") ? Number(flag("cap")) : undefined });
  console.log(block || "no notes: the prompt carries no block");
  console.log(`${noteList(readFacts()).length} note(s)`);
} else if (command === "list") {
  const state = readJournal(readFacts());
  for (const fact of state.facts) {
    const gone = fact.gone ? "forgotten" : fact.replacedBy ? `replaced by ${fact.replacedBy}` : "live";
    console.log(`${fact.id} · ${fact.day} · ${fact.who} · ${gone} · ${fact.text}`);
  }
  const kept = passages(passageFiles()).filter((passage) => !state.gone.has(passage.id));
  console.log(`${liveFacts(readFacts()).length} live fact(s), ${kept.length} passage(s)`);
} else {
  console.error("usage: ava-memory <save|remember|search|forget|notes|list|--write|--check> …");
  process.exitCode = 2;
}
