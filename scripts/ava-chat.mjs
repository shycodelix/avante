#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-chat — stop, rename and archive a chat.

   The repo has no chat store of its own; this is the smallest one that works:
   `memory/chats.jsonl`, append-only, a line per event. A chat's journal stays in
   `memory/threads/<chat>.jsonl`, and archiving one hides it without touching a
   word of it.

     node scripts/ava-chat.mjs --rename main "the Ava port"
     node scripts/ava-chat.mjs --stop main --reason "waiting on the gate"
     node scripts/ava-chat.mjs --resume main
     node scripts/ava-chat.mjs --archive main
     node scripts/ava-chat.mjs --restore main
     node scripts/ava-chat.mjs --list [--all]
     node scripts/ava-chat.mjs --check
     node scripts/ava-chat.mjs "/stop main waiting on the gate"
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CHATS_PATH, archiveChat, chatCommand, chatState, describeChat, liveChats, renameChat, resumeChat, restoreChat, stopChat,
} from "../packages/avante-engine-sdk/src/chats.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const CHATS_FILE = join(ROOT, CHATS_PATH);

export function readChats(file = CHATS_FILE) {
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

function save(text, file = CHATS_FILE) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text, "utf8");
}

const has = (name) => process.argv.includes(`--${name}`);
function arg(name, fallback = "") {
  const at = process.argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = process.argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}

const file = arg("file", "") || CHATS_FILE;
const journal = readChats(file);

if (has("stop")) {
  const chat = arg("stop");
  if (!chat) {
    console.error('usage: ava-chat --stop <chat> [--reason "..."]');
    process.exit(2);
  }
  const out = stopChat(journal, chat, arg("reason", ""), Date.now());
  if (out.created) save(out.text, file);
  console.log(out.created ? `${chat} is stopped.${arg("reason", "") ? ` (${arg("reason")})` : ""} Its journal stays; --resume ${chat} starts it again.` : `No change: ${out.reason}.`);
} else if (has("resume")) {
  const out = resumeChat(journal, arg("resume"), Date.now());
  if (out.created) save(out.text, file);
  console.log(out.created ? `${arg("resume")} is back. It can work again.` : `No change: ${out.reason}.`);
} else if (has("check")) {
  let problems = [];
  try {
    chatState(journal);
  } catch (error) {
    problems = [String(error.message || error)];
  }
  if (problems.length) {
    for (const problem of problems) console.error(`ava-chat: ${problem}`);
    process.exit(1);
  }
  const state = chatState(journal);
  const stopped = state.filter((entry) => entry.stopped).length;
  console.log(`ava-chat: ${CHATS_PATH} is well-formed — ${state.length} chat(s), ${stopped} stopped, every line a known event`);
} else if (has("rename")) {
  // `--rename main "the Ava port"` and `--rename main --title "the Ava port"`.
  const chat = arg("rename");
  const at = process.argv.indexOf("--rename");
  const after = process.argv[at + 2];
  const title = arg("title", "") || (after && !after.startsWith("--") ? after : "");
  const out = renameChat(journal, chat, title);
  if (out.created) save(out.text, file);
  console.log(out.created ? `${chat} is now "${title}".` : `No change: ${out.reason}.`);
} else if (has("archive")) {
  const out = archiveChat(journal, arg("archive"));
  if (out.created) save(out.text, file);
  console.log(out.created ? `${arg("archive")} is archived. Its journal is still readable.` : `No change: ${out.reason}.`);
} else if (has("restore")) {
  const out = restoreChat(journal, arg("restore"));
  if (out.created) save(out.text, file);
  console.log(out.created ? `${arg("restore")} is back.` : `No change: ${out.reason}.`);
} else if (has("list")) {
  const entries = liveChats(journal, { all: has("all") });
  if (!entries.length) console.log(has("all") ? "no chats yet" : "no open chats; --all shows the archived ones");
  for (const entry of entries) console.log(describeChat(entry));
} else {
  const VALUE_FLAGS = new Set(["file", "rename", "stop", "resume", "archive", "restore", "reason", "title"]);
  const parts = [];
  for (let i = 2; i < process.argv.length; i += 1) {
    const part = process.argv[i];
    if (part.startsWith("--")) {
      if (VALUE_FLAGS.has(part.slice(2))) i += 1;
      continue;
    }
    parts.push(part);
  }
  const said = parts.join(" ");
  if (/^\/(?:stop|resume)\b/i.test(said)) {
    const out = chatCommand(said, { text: journal, now: Date.now() });
    if (out.created) save(out.text, file);
    console.log(out.reply);
  } else {
    console.error('usage: ava-chat --rename <chat> "<title>" | --stop <chat> [--reason "..."] | --resume <chat> | --archive <chat> | --restore <chat> | --list [--all] | --check | "/stop <chat> [reason]"');
    process.exit(2);
  }
}
