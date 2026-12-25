#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-knowledge — read the lesson base before touching a module.

   The pass calls this first, not last:

     node scripts/ava-knowledge.mjs before components/room07/Room07.js
     node scripts/ava-knowledge.mjs search "capture handler"
     node scripts/ava-knowledge.mjs add --module <path> --trap <line> --check <how> --proof <commit|run|url>
     node scripts/ava-knowledge.mjs stale k-0002 <commit-that-made-it-stale>

   `add` merges when the module and the trap are already there: a repeat keeps
   the older id and takes the newer proof. Every command prints what it did in
   one line, and a lesson with no proof is refused.
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  LESSONS_PATH, before, mergeLesson, nextId, parseLessons, renderLessons, search, staleAt, staleLesson,
} from "../packages/avante-engine-sdk/src/knowledge.js";
import {
  UNKNOWNS_PATH, UNKNOWN_PREAMBLE, closeUnknown, openUnknowns, parseUnknowns, renderUnknowns,
} from "../packages/avante-engine-sdk/src/unknowns.js";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const FILE = join(ROOT, LESSONS_PATH);
const UNKNOWN_FILE = join(ROOT, UNKNOWNS_PATH);

const LEAD = `# Lessons, by module

What a pass learned, in the shape a pass can use. One block is one lesson; read
it before touching the module. A repeat merges into the block that is already
here; a lesson that stopped being true is marked \`stale <commit>\` and is never
returned again.

Proof is a commit, a run id or a URL. No proof, no entry.`;

const load = () => (existsSync(FILE) ? parseLessons(readFileSync(FILE, "utf8")) : []);
const save = (entries) => writeFileSync(FILE, renderLessons(entries, { lead: LEAD }), "utf8");

const flag = (name) => {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 ? process.argv[at + 1] : "";
};

const [command, ...rest] = process.argv.slice(2);

if (command === "before") {
  const path = rest[0];
  if (!path) throw new Error("usage: ava-knowledge before <path>");
  const lessons = before(load(), path);
  if (!lessons.length) {
    console.log(`no lesson for ${path} yet — this pass may be the first to learn one`);
    process.exit(0);
  }
  for (const lesson of lessons) console.log(`${lesson.id} · ${lesson.module} · ${lesson.trap}`);
  console.log(`${lessons.length} lesson(s) for ${path}`);
} else if (command === "search") {
  const query = rest.join(" ");
  const found = search(load(), query);
  for (const lesson of found) console.log(`${lesson.id} · ${lesson.module} · ${lesson.trap}`);
  console.log(`${found.length} live lesson(s) match "${query}"`);
} else if (command === "add") {
  const lesson = { module: flag("module"), trap: flag("trap"), check: flag("check"), proof: flag("proof") };
  const entries = load();
  const out = mergeLesson(entries, lesson);
  if (!out.merged) save(out.entries);
  console.log(`${out.merged ? "merged into" : "added"} ${out.id}${out.merged ? "" : ` (next was ${nextId(entries)})`}`);
} else if (command === "stale") {
  const [id, commit] = rest;
  save(staleLesson(load(), id, commit));
  console.log(`marked ${id} stale at ${commit}`);
} else if (command === "list") {
  const entries = load();
  for (const entry of entries) {
    const stale = staleAt(entry);
    console.log(`${entry.id} · ${entry.module} · ${stale.stale ? `stale ${stale.commit}` : "live"} · ${entry.trap}`);
  }
} else if (command === "unknown") {
  const sub = rest[0];
  const items = existsSync(UNKNOWN_FILE) ? parseUnknowns(readFileSync(UNKNOWN_FILE, "utf8")) : [];
  if (sub === "list") {
    const open = openUnknowns(items);
    for (const item of open) console.log(`- ${item.text}`);
    console.log(`${open.length} open unknown item(s), ${items.length - open.length} closed`);
  } else if (sub === "close") {
    const query = rest[1] || "";
    const out = closeUnknown(items, query, { proof: flag("proof"), day: flag("day") });
    writeFileSync(UNKNOWN_FILE, renderUnknowns(out.items, { preamble: UNKNOWN_PREAMBLE }), "utf8");
    console.log(`closed unknown item: ${out.item.text}`);
  } else {
    throw new Error("usage: ava-knowledge unknown <list|close <text> --proof <source> [--day yyyy-mm-dd]>");
  }
} else {
  console.error("usage: ava-knowledge <before|search|add|stale|list|unknown> …");
  process.exitCode = 2;
}

void resolve;
