#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-remind — reminders that fire on his clock, in Asia/Manila.

     node scripts/ava-remind.mjs --add "2026-12-14 15:00" "call mum"
     node scripts/ava-remind.mjs --add "8:00pm" "standup"
     node scripts/ava-remind.mjs --add "every 0 9 * * *" "check the repos"
     node scripts/ava-remind.mjs --due --now 2026-12-14T15:00:30+08:00
     node scripts/ava-remind.mjs --list
     node scripts/ava-remind.mjs --cancel r-000001
     node scripts/ava-remind.mjs --check
     node scripts/ava-remind.mjs "/remind 8:00pm standup"      the Telegram text

   `--due` prints one JSON line per due reminder and writes the slot as fired in
   the same run. A second `--due` in the same minute prints nothing and writes
   nothing, so a heartbeat that runs twice is one text.

   Nothing here reads the machine's zone: `--now` may be any ISO text with an
   offset, and a time with no offset is Manila.

   `memory/reminders.jsonl` is append-only. A fire is a line; a cancel is a line.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  REMINDERS_PATH, addReminder, cancelReminder, checkReminders, describeReminder, dueReminders, manilaStamp, markFired,
  nextSlot, parseManila, remindCommand, reminderState,
} from "../packages/avante-engine-sdk/src/reminders.js";
import {
  DEFAULT_DAYS, FOLLOWUPS_PATH, checkFollowups, dueFollowups, openWorkFromStatus,
} from "../packages/avante-engine-sdk/src/followups.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const REMINDERS_FILE = join(ROOT, REMINDERS_PATH);

/** The journal as text, or empty when there is none yet. */
export function readReminders(file = REMINDERS_FILE) {
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

function save(text, file = REMINDERS_FILE) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text, "utf8");
}

/** `--name value`, or "" when the flag is not there. */
function arg(name, fallback = "") {
  const at = process.argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = process.argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}

const has = (name) => process.argv.includes(`--${name}`);
const words = (from) => {
  const out = [];
  for (let i = from; i < process.argv.length; i += 1) {
    if (process.argv[i].startsWith("--")) break;
    out.push(process.argv[i]);
  }
  return out;
};

/** The instant `--now` names, or the clock. */
export function nowFrom(value) {
  if (!value) return Date.now();
  const at = parseManila(value);
  return at || Date.now();
}

/**
 * The arguments that are not flags or a flag's value.
 *
 * `--now 2026-12-14T09:00:00+08:00 "/remind 8:00pm standup"` has one command in
 * it, and the offset is not part of it.
 */
const VALUE_FLAGS = new Set(["file", "now", "chat", "repeat", "add", "cancel", "status", "days", "followups-file"]);
function freeArgs() {
  const out = [];
  for (let i = 2; i < process.argv.length; i += 1) {
    const part = process.argv[i];
    if (part.startsWith("--")) {
      if (VALUE_FLAGS.has(part.slice(2))) i += 1;
      continue;
    }
    out.push(part);
  }
  return out;
}

const file = arg("file", "") ? arg("file") : REMINDERS_FILE;
const journal = readReminders(file);
const now = nowFrom(arg("now"));

if (has("followups")) {
  const statusPath = arg("status", join(ROOT, "status.json"));
  const status = existsSync(statusPath) ? JSON.parse(readFileSync(statusPath, "utf8")) : {};
  const followFile = arg("followups-file", join(ROOT, FOLLOWUPS_PATH));
  const prior = existsSync(followFile) ? readFileSync(followFile, "utf8") : "";
  const days = Number(arg("days", DEFAULT_DAYS)) || DEFAULT_DAYS;
  const out = dueFollowups(prior, { work: openWorkFromStatus(status), now, days });
  if (out.changed) save(out.text, followFile);
  for (const item of out.due) console.log(JSON.stringify(item));
  console.error(`ava-remind: ${out.due.length} follow-up(s) due at ${manilaStamp(now)}`);
} else if (has("add")) {
  const at = process.argv.indexOf("--add");
  const parts = words(at + 1);
  // `"every 0 9 * * *"` in one shell word, or `every 0 9 * * *` in five.
  const packed = /^every\s+(.+)$/i.exec(parts[0] || "");
  const sparse = /^every$/i.test(parts[0] || "");
  const repeat = arg("repeat", "") || (packed ? packed[1].trim() : sparse ? parts.slice(1, 6).join(" ") : "none");
  const rest = packed ? parts.slice(1) : sparse ? parts.slice(6) : parts;
  // The time is the longest prefix that reads as a time; the words are the rest:
  // `--add "2026-12-14 15:00" "call mum"` and `--add 2026-12-14 15:00 call mum`.
  let time = "";
  let text = "";
  for (let take = Math.min(rest.length - 1, 3); take >= 1; take -= 1) {
    if (parseManila(rest.slice(0, take).join(" "), now)) {
      time = rest.slice(0, take).join(" ");
      text = rest.slice(take).join(" ");
      break;
    }
  }
  // A repeat has its time in the cron line, so every word left is the reminder.
  if (!text && repeat !== "none") text = rest.join(" ");
  if (!text) throw new Error('usage: ava-remind --add "<when>" "<text>"');
  const out = addReminder(journal, { text, when: time || now, repeat, chat: arg("chat", "main"), now });
  save(out.text, file);
  console.log(`${out.id} set: ${text}, ${manilaStamp(out.at).slice(0, 16).replace("T", " ")} Manila${repeat === "none" ? "" : `, repeats ${repeat} Manila`}`);
} else if (has("due")) {
  const due = dueReminders(journal, now);
  let text = journal;
  for (const item of due) {
    const marked = markFired(text, item.id, item.slot, now);
    if (marked.created) text = marked.text;
    console.log(JSON.stringify({ id: item.id, chat: item.chat, text: item.text, slot: item.slot }));
  }
  if (text !== journal) save(text, file);
  console.error(`ava-remind: ${due.length} due at ${manilaStamp(now)}`);
} else if (has("list")) {
  const state = reminderState(journal);
  if (!state.length) console.log("no reminders yet");
  for (const reminder of state) console.log(describeReminder(reminder, now));
} else if (has("cancel")) {
  const out = cancelReminder(journal, arg("cancel"), now);
  if (out.created) save(out.text, file);
  console.log(out.created ? `${arg("cancel")} is off. It will not fire again.` : `No change: ${out.reason}.`);
} else if (has("check")) {
  const problems = checkReminders(journal);
  const followFile = join(ROOT, FOLLOWUPS_PATH);
  if (existsSync(followFile)) problems.push(...checkFollowups(readFileSync(followFile, "utf8")));
  if (problems.length) {
    for (const problem of problems) console.error(`ava-remind: ${problem}`);
    process.exit(1);
  }
  const state = reminderState(journal);
  const live = state.filter((reminder) => !reminder.cancelled);
  console.log(`ava-remind: ${REMINDERS_PATH} is well-formed — ${live.length} live of ${state.length}, no slot fired twice; follow-ups clean`);
} else if (has("next")) {
  const reminder = reminderState(journal).find((entry) => entry.id === arg("next"));
  const at = reminder ? nextSlot(reminder, now) : 0;
  console.log(at ? manilaStamp(at) : "none");
} else {
  const said = freeArgs().join(" ");
  if (!said) {
    console.error('usage: ava-remind --add "<when>" "<text>" | --due | --list | --cancel <id> | --check');
    process.exit(2);
  }
  // The Telegram text, answered the way the site answers it.
  const out = remindCommand(said, { text: journal, now });
  if (out.text !== journal) save(out.text, file);
  console.log(out.reply);
}
