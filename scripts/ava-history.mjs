#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-history — one thread per chat, and every word of it readable again.

     node scripts/ava-history.mjs <chat>                        # the last 20 turns
     node scripts/ava-history.mjs <chat> --day 2026-12-14       # that day, whole
     node scripts/ava-history.mjs <chat> --query "the licence"  # turns holding it
     node scripts/ava-history.mjs <chat> --all                  # every turn
     node scripts/ava-history.mjs <chat> --prompt               # the prompt block
     node scripts/ava-history.mjs <chat> --append "…" --who andy --role user
     node scripts/ava-history.mjs <chat> --fold --keep 12       # fold the old ones
     node scripts/ava-history.mjs <chat> --check                # is the fold behind?

   The journal is `memory/threads/<chat>.jsonl`. A turn is one line, kept as it
   was given. A fold is a line too, and the turns it covers stay below it, so a
   read-back prints them all, byte for byte, folded or not.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  KEEP_TURNS, foldThread, promptThread, readBack, tailTurns, threadBlock, threadPath, turnsOf, parseThread,
} from "../packages/avante-engine-sdk/src/thread.js";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

export const HISTORY_TAIL = 20;

const arg = (name, fallback = "") => {
  const at = process.argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = process.argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
};
const has = (name) => process.argv.includes(`--${name}`);

/** The words after `--append`, as given, with no trimming of the middle. */
function words() {
  const at = process.argv.indexOf("--append");
  if (at < 0) return "";
  const out = [];
  for (let i = at + 1; i < process.argv.length; i += 1) {
    if (process.argv[i].startsWith("--")) break;
    out.push(process.argv[i]);
  }
  return out.join(" ");
}

const chat = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "terminal";
const file = join(ROOT, threadPath(chat));
const journal = existsSync(file) ? readFileSync(file, "utf8") : "";
const save = (text) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text, "utf8");
};

if (has("append")) {
  const text = words();
  if (!text) throw new Error("usage: ava-history <chat> --append \"the words\" [--who andy] [--role user]");
  const { appendTurn } = await import("../packages/avante-engine-sdk/src/thread.js");
  const out = appendTurn(journal, {
    day: arg("day") || new Date().toISOString().slice(0, 10),
    who: arg("who", "andy"),
    role: arg("role", "user"),
    text,
  });
  if (out.created) save(out.text);
  console.log(`${out.created ? "appended" : "already there:"} ${out.id} · ${threadPath(chat)}`);
} else if (has("fold")) {
  const out = foldThread(journal, { keep: Number(arg("keep", KEEP_TURNS)) || KEEP_TURNS, day: arg("day") });
  if (out.created) save(out.text);
  console.log(out.created ? `folded ${out.covered} turn(s) into ${out.id}` : "nothing to fold, or folded already");
} else if (has("prompt")) {
  process.stdout.write(threadBlock(journal, { keep: Number(arg("keep", KEEP_TURNS)) || KEEP_TURNS }) || "no thread yet\n");
} else if (has("check")) {
  const turns = turnsOf(parseThread(journal));
  const folded = promptThread(journal, { keep: Number(arg("keep", KEEP_TURNS)) || KEEP_TURNS });
  const behind = turns.length - folded.turns.length - folded.covered;
  if (behind > 0) {
    console.error(`ava-history: ${behind} turn(s) are past the fold; run --fold`);
    process.exit(1);
  }
  console.log(`ava-history: ${threadPath(chat)} is current — ${turns.length} turn(s), ${folded.foldId || "no fold"}`);
} else {
  if (has("all") || arg("day") || arg("query")) {
    const picked = readBack(journal, { day: arg("day"), query: arg("query") });
    for (const turn of picked) console.log(`${turn.id} · ${turn.day} · ${turn.who} · ${turn.role} · ${turn.text}`);
    console.log(`${picked.length} turn(s) in ${threadPath(chat)}`);
  } else {
    // The tail only: read from the end, so 10 000 turns cost what 20 cost.
    const { turns } = tailTurns(journal, HISTORY_TAIL);
    for (const turn of turns) console.log(`${turn.id} · ${turn.day} · ${turn.who} · ${turn.role} · ${turn.text}`);
    console.log(`last ${turns.length} turn(s) of ${threadPath(chat)}${turns.length ? "" : " — no turns yet"}`);
  }
}
