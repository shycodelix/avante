#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-remind — reminders that fire on his clock, in Asia/Manila.

     node scripts/ava-remind.mjs --add "2026-12-14 15:00" "call mum"
     node scripts/ava-remind.mjs --add "8:00pm" "standup"
     node scripts/ava-remind.mjs --add "in 2h" "check the oven"
     node scripts/ava-remind.mjs --add "tomorrow 9am" "water plants"
     node scripts/ava-remind.mjs --add "next friday 8:00pm" "call mum"
     node scripts/ava-remind.mjs --add "every 0 9 * * *" "check the repos"
     node scripts/ava-remind.mjs --due --now 2026-12-14T15:00:30+08:00
     node scripts/ava-remind.mjs --list [--status active|snoozed|done|cancelled]
     node scripts/ava-remind.mjs --cancel r-000001
     node scripts/ava-remind.mjs --snooze r-000001 --until "in 10 minutes"
     node scripts/ava-remind.mjs --edit r-000001 [--text "<text>"] [--prompt "<text>"] [--at "<when>"] [--repeat "<cron|none>"] [--chat <chat>]
     node scripts/ava-remind.mjs --check
     node scripts/ava-remind.mjs --help
     node scripts/ava-remind.mjs "/remind 8:00pm standup"      the Telegram text

   `--due` prints one JSON line per due reminder and writes the slot as fired in
   the same run. A second `--due` in the same minute prints nothing and writes
   nothing, so a heartbeat that runs twice is one text.

   Nothing here reads the machine's zone: `--now` may be any ISO text with an
   offset, and a time with no offset is Manila.

   `memory/reminders.jsonl` is append-only. A fire, a cancel, a snooze and an edit are lines.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  REMINDER_STATUSES, REMINDERS_PATH, addReminder, cancelReminder, checkReminders, describeReminder, dueReminders, editReminder, filterReminders, manilaStamp, markFired,
  nextSlot, parseManila, remindCommand, reminderState, reminderWakeText, snoozeReminder, splitReminderTime,
} from "../packages/avante-engine-sdk/src/reminders.js";
import { parseRemindFlags, flagValue, hasFlag } from "../packages/avante-engine-sdk/src/mri.js";
import { cliHelpText, isHelpRequest } from "./lib/ava-cli-help.mjs";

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

const argv = process.argv.slice(2);
const terminator = argv.indexOf("--");
const switches = terminator < 0 ? argv : argv.slice(0, terminator);
if (isHelpRequest(switches)) {
  console.log(cliHelpText("remind"));
  process.exit(0);
}

// Count the operation tokens before MRI can collapse repeated/negated
// booleans. An attached string value belongs to its own option; separate
// values starting with "-" are switches under MRI's existing grammar.
let primary = "";
for (let i = 0; i < switches.length; i += 1) {
  // MRI recognizes the no- branch after any nonzero number of hyphens,
  // unlike positive long flags, which require exactly two.
  const flag = /^(--|-+no-)(add|due|list|cancel|snooze|edit|next|check)(?:=(.*))?$/s.exec(switches[i]);
  if (!flag) continue;
  const [, prefix, name, assigned] = flag;
  const negated = prefix !== "--";
  const booleanMode = name === "due" || name === "list" || name === "check";
  if (primary || negated || (booleanMode && (assigned !== undefined || /^(true|false)$/i.test(switches[i + 1] || "")))) {
    console.error("usage: ava-remind: choose one primary operation; do not repeat or negate it, or assign a value to a standalone switch.");
    process.exit(2);
  }
  primary = name;
}

// The flags are parsed by the whole MIT mri part through the adapter; the
// adapter keeps string values and free arguments in the old shape.
const parsedFlags = parseRemindFlags(argv);
const has = (name) => hasFlag(parsedFlags, name);
const arg = (name, fallback = "") => flagValue(parsedFlags, name, fallback);
const freeArgs = () => parsedFlags._.map(String);

const file = arg("file", "") ? arg("file") : REMINDERS_FILE;
const journal = readReminders(file);
const now = nowFrom(arg("now"));

if (has("add")) {
  const at = process.argv.indexOf("--add");
  const parts = words(at + 1);
  // `"every 0 9 * * *"` in one shell word, or `every 0 9 * * *` in five.
  const packed = /^every\s+(.+)$/i.exec(parts[0] || "");
  const sparse = /^every$/i.test(parts[0] || "");
  const repeat = arg("repeat", "") || (packed ? packed[1].trim() : sparse ? parts.slice(1, 6).join(" ") : "none");
  const rest = packed ? parts.slice(1) : sparse ? parts.slice(6) : parts;
  // The time is the longest prefix that reads as a time; the words are the rest:
  // `--add "2026-12-14 15:00" "call mum"` and `--add 2026-12-14 15:00 call mum`.
  const picked = splitReminderTime(rest, { now });
  const time = picked ? picked.time : "";
  let text = picked ? picked.text : "";
  // A repeat has its time in the cron line, so every word left is the reminder.
  if (!text && repeat !== "none") text = rest.join(" ");
  if (!text) throw new Error('usage: ava-remind --add "<when>" "<text>"');
  let out;
  try {
    out = addReminder(journal, { text, prompt: arg("prompt"), when: time || now, repeat, chat: arg("chat", "main"), now });
  } catch (error) {
    console.error(`ava-remind: ${error.message}`);
    process.exit(1);
  }
  save(out.text, file);
  const next = out.next ? manilaStamp(out.next).slice(0, 16).replace("T", " ") : manilaStamp(out.at).slice(0, 16).replace("T", " ");
  console.log(`${out.id} set: ${text}, ${manilaStamp(out.at).slice(0, 16).replace("T", " ")} Manila${repeat === "none" ? "" : `, repeats ${repeat} Manila`}; next ${next} Manila`);
} else if (has("due")) {
  const due = dueReminders(journal, now);
  let text = journal;
  for (const item of due) {
    const marked = markFired(text, item.id, item.slot, now);
    if (marked.created) text = marked.text;
    console.log(JSON.stringify({ id: item.id, chat: item.chat, text: item.text, prompt: item.prompt || "", wake: reminderWakeText(item), slot: item.slot }));
  }
  if (text !== journal) save(text, file);
  console.error(`ava-remind: ${due.length} due at ${manilaStamp(now)}`);
} else if (has("list")) {
  const status = arg("status", "").trim().toLowerCase();
  if (has("status") && !REMINDER_STATUSES.includes(status)) {
    console.error("ava-remind: status must be active, snoozed, done or cancelled");
    process.exit(2);
  }
  const total = reminderState(journal);
  if (!total.length) console.log("no reminders yet");
  const shown = status ? filterReminders(total, { status, now }) : total;
  for (const reminder of shown) console.log(describeReminder(reminder, now));
  if (status && total.length) console.log(`${shown.length} of ${total.length} reminder(s) match status ${status}.`);
} else if (has("cancel")) {
  const out = cancelReminder(journal, arg("cancel"), now);
  if (out.created) save(out.text, file);
  console.log(out.created ? `${arg("cancel")} is off. It will not fire again.` : `No change: ${out.reason}.`);
} else if (has("snooze")) {
  const id = arg("snooze");
  if (!id) {
    console.error('usage: ava-remind --snooze <id> --until "<Manila time or in 10 minutes>"');
    process.exit(2);
  }
  const when = arg("until") || "in 10 minutes";
  try {
    const out = snoozeReminder(journal, id, when, now);
    if (out.created) save(out.text, file);
    if (!out.created) {
      console.log(`No change: ${out.reason}.`);
    } else {
      const reminder = reminderState(out.text).find((entry) => entry.id === id);
      const next = nextSlot(reminder, now);
      console.log(`${id} snoozed until ${manilaStamp(out.until).slice(0, 16).replace("T", " ")} Manila${next ? `; next ${manilaStamp(next).slice(0, 16).replace("T", " ")} Manila` : ""}.`);
    }
  } catch (error) {
    console.error(`ava-remind: ${error.message}`);
    process.exit(1);
  }
} else if (has("edit")) {
  const id = arg("edit");
  if (!id) {
    console.error('usage: ava-remind --edit <id> [--text "<text>"] [--prompt "<text>"] [--at "<when>"] [--repeat "<cron|none>"] [--chat <chat>]');
    process.exit(2);
  }
  const changes = {};
  if (has("text")) changes.text = arg("text");
  if (has("prompt")) changes.prompt = arg("prompt");
  if (has("at")) changes.when = arg("at");
  if (has("repeat")) changes.repeat = arg("repeat");
  if (has("chat")) changes.chat = arg("chat");
  if (!Object.keys(changes).length) {
    console.error('usage: ava-remind --edit <id> [--text "<text>"] [--prompt "<text>"] [--at "<when>"] [--repeat "<cron|none>"] [--chat <chat>]');
    process.exit(2);
  }
  try {
    const out = editReminder(journal, id, changes, now);
    if (out.created) save(out.text, file);
    if (!out.created) {
      console.log(`No change: ${out.reason}.`);
    } else {
      const reminder = reminderState(out.text).find((entry) => entry.id === id);
      const next = out.next ? manilaStamp(out.next).slice(0, 16).replace("T", " ") : "";
      console.log(`${id} edited: ${reminder.text}${next ? `, next ${next} Manila` : ""}`);
    }
  } catch (error) {
    console.error(`ava-remind: ${error.message}`);
    process.exit(1);
  }
} else if (has("check")) {
  const problems = checkReminders(journal);
  if (problems.length) {
    for (const problem of problems) console.error(`ava-remind: ${problem}`);
    process.exit(1);
  }
  const state = reminderState(journal);
  const live = state.filter((reminder) => !reminder.cancelled);
  console.log(`ava-remind: ${REMINDERS_PATH} is well-formed — ${live.length} live of ${state.length}, no slot fired twice`);
} else if (has("next")) {
  const reminder = reminderState(journal).find((entry) => entry.id === arg("next"));
  const at = reminder ? nextSlot(reminder, now) : 0;
  console.log(at ? manilaStamp(at) : "none");
} else {
  const said = freeArgs().join(" ");
  if (!said) {
    console.error('usage: ava-remind --add "<when>" "<text>" | --due | --list [--status active|snoozed|done|cancelled] | --cancel <id> | --snooze <id> --until "<time>" | --edit <id> [--text "<text>"] [--prompt "<text>"] [--at "<when>"] [--repeat "<cron|none>"] | --check');
    process.exit(2);
  }
  // The Telegram text, answered the way the site answers it.
  const out = remindCommand(said, { text: journal, now });
  if (out.text !== journal) save(out.text, file);
  console.log(out.reply);
}
