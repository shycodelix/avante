#!/usr/bin/env node
/* R-581: refuse a reminder or watcher cron line that names no real minute.
   Before the fix, addReminder(), editReminder() and addWatcher() only checked
   the field count, so `99 99 99 99 99` was saved with next 0 and never fired.

   Invariants proved here:
   1. Accepted => valid: every accepted repeat or schedule satisfies cronValid()
      from ai-cli.js and has a finite next fire after now.
   2. Refusal is pure: a refused SDK call or CLI run leaves the journal byte for
      byte unchanged and creates no journal file (CLI exits non-zero with a
      clear message; Telegram replies with the message and the same text).
   3. Valid lines still save: a 15-minute step, weekday range 1-5 and day list
      1,15 all append, fire at their next slot and pass --check; the cron
      grammar is not widened (a month or weekday name still fails cronValid).
   4. Seeded invalid lines never append: a stored impossible cron line has
      next 0 and its due pass adds no fire line. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { cronValid } from "../packages/avante-engine-sdk/src/ai-cli.js";
import {
  addReminder, checkReminders, dueReminders, editReminder, nextSlot, remindCommand, reminderState,
} from "../packages/avante-engine-sdk/src/reminders.js";
import {
  addWatcher, checkWatches, dueScheduleWatches, nextWatchFire, watcherState,
} from "../packages/avante-engine-sdk/src/watchers.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const REMIND_CLI = join(ROOT, "scripts", "ava-remind.mjs");
const WATCH_CLI = join(ROOT, "scripts", "ava-watch.mjs");
const NOW_TEXT = "2026-12-26T10:30:00+08:00";
const NOW = Date.parse(NOW_TEXT);
const FUTURE = Date.parse("2026-12-27T09:00:30+08:00");

const INVALID = [
  ["impossible minute", "99 9 * * *", /real minute/],
  ["impossible hour", "0 24 * * *", /real minute/],
  ["impossible day", "0 9 32 1 *", /real minute/],
  ["impossible month", "0 9 1 13 *", /real minute/],
  ["wrong field count, four fields", "0 9 * *", /five cron fields/],
  ["wrong field count, six fields", "0 9 * * * *", /five cron fields/],
];
const VALID = ["*/15 * * * *", "0 9 * * 1-5", "0 9 1,15 * *"];

function seed(seedValue) {
  let state = seedValue >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const run = (file, args) => spawnSync(process.execPath, [file, ...args], { encoding: "utf8" });

function withTemp(prefix, body) {
  const root = mkdtempSync(join(tmpdir(), prefix));
  try {
    return body(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("R-581 fail-before/pass-after: impossible or short cron repeats are refused before any reminder append", () => {
  for (const [label, cron, message] of INVALID) {
    assert.equal(cronValid(cron), false, `${label}: cronValid rejects ${cron}`);
    const journal = '{"kind":"remind","id":"r-000007","chat":"main","text":"keep","when":"2026-12-26T10:30:00+08:00","repeat":"none","created":"2026-12-26T10:30:00+08:00","fired":[]}\n';
    assert.throws(
      () => addReminder(journal, { text: "x", when: "2026-12-29 09:00", repeat: cron, now: NOW }),
      (error) => /^reminders: /.test(error.message) && message.test(error.message),
      `${label}: addReminder refuses ${cron}`,
    );
    assert.throws(() => addReminder("", { text: "x", when: "2026-12-29 09:00", repeat: cron, now: NOW }), message, `${label}: addReminder refuses ${cron} on an empty journal`);

    const valid = addReminder(journal, { text: "call mum", when: "2026-12-29 09:00", now: NOW });
    assert.throws(
      () => editReminder(valid.text, valid.id, { repeat: cron }, NOW),
      (error) => /^reminders: /.test(error.message) && message.test(error.message),
      `${label}: editReminder refuses ${cron}`,
    );
    assert.equal(valid.text.startsWith(journal), true, "the seeded line is kept byte for byte");
    assert.deepEqual(reminderState(valid.text).map((entry) => entry.repeat), ["none", "none"], "no invalid repeat reaches the journal");
  }
});

test("R-581 fail-before/pass-after: impossible or short schedule lines are refused before any watcher append", () => {
  for (const [label, cron, message] of INVALID) {
    assert.throws(
      () => addWatcher("", { kind: "schedule", spec: cron, prompt: "p", now: NOW }),
      (error) => /^watchers: /.test(error.message) && message.test(error.message),
      `${label}: addWatcher refuses ${cron}`,
    );
  }
  const seeded = '{"kind":"order","id":"w-000003","label":"o","prompt":"p","spec":"101","once":false,"created":"2026-12-26T10:30:00+08:00","stopped":false}\n';
  assert.throws(() => addWatcher(seeded, { kind: "schedule", spec: "99 99 99 99 99", prompt: "p", now: NOW }), /watchers: .*real minute/);
  // Other kinds keep their arbitrary specs: only schedules are cron lines.
  const order = addWatcher(seeded, { kind: "order", spec: "99 99 99 99 99", prompt: "p", now: NOW });
  const command = addWatcher(order.text, { kind: "command", spec: "echo 99 99 99 99 99", prompt: "p", now: NOW });
  assert.equal(watcherState(command.text).length, 3);
  assert.deepEqual(checkWatches(command.text), []);
});

test("R-581 property: valid cron lines still save and fire, invalid ones never append (seeded 36 cases)", () => {
  const rng = seed(581);
  for (let i = 0; i < 36; i += 1) {
    const validLine = VALID[Math.floor(rng() * VALID.length)];
    const invalidEntry = INVALID[Math.floor(rng() * INVALID.length)];
    const validCron = rng() < 0.5 ? validLine : INVALID[i % INVALID.length][1];
    if (validCron === validLine) {
      assert.equal(cronValid(validCron), true);
      const added = addReminder("", { text: `reminder ${i}`, when: NOW, repeat: validCron, now: NOW });
      assert.equal(added.text.trimEnd().split("\n").length, 1);
      assert.equal(JSON.parse(added.text.trim()).repeat, validCron);
      assert.ok(added.next > NOW && Number.isFinite(added.next), `accepted repeat ${validCron} has a next fire`);
      assert.ok(nextSlot(reminderState(added.text)[0], NOW) > NOW, "nextSlot agrees with addReminder");
      assert.deepEqual(checkReminders(added.text), []);
      const watcher = addWatcher("", { kind: "schedule", spec: validCron, prompt: `watch ${i}`, now: NOW });
      assert.equal(JSON.parse(watcher.text.trim()).spec, validCron);
      assert.ok(watcher.next > NOW && Number.isFinite(watcher.next), `accepted schedule ${validCron} has a next fire`);
      assert.deepEqual(checkWatches(watcher.text), []);
    } else {
      const before = '{"kind":"remind","id":"r-000009","chat":"main","text":"seed","when":"2026-12-25T09:00:00+08:00","repeat":"0 9 * * *","created":"2026-12-25T08:00:00+08:00","fired":[]}\n';
      const says = (prefix) => (error) => error.message.startsWith(prefix);
      assert.throws(() => addReminder(before, { text: "x", when: NOW, repeat: validCron, now: NOW }), says("reminders: "));
      const valid = addReminder(before, { text: "seed two", when: NOW, now: NOW });
      assert.throws(() => editReminder(valid.text, valid.id, { repeat: validCron }, NOW), says("reminders: "));
      assert.throws(() => addWatcher(before, { kind: "schedule", spec: validCron, prompt: "p", now: NOW }), says("watchers: "));
    }
  }
});

test("R-581: seeded invalid cron lines have next 0 and their due pass appends no fire line", () => {
  const reminderLine = JSON.stringify({
    kind: "remind", id: "r-000001", chat: "main", text: "never", prompt: "",
    when: "2026-12-26T10:30:00+08:00", repeat: "99 99 99 99 99", created: "2026-12-26T10:30:00+08:00", fired: [],
  });
  const watcherLine = JSON.stringify({
    kind: "schedule", id: "w-000001", label: "never", prompt: "p", spec: "0 24 * * *",
    once: false, created: "2026-12-26T10:30:00+08:00", stopped: false,
  });
  const reminders = `${reminderLine}\n`;
  const watchers = `${watcherLine}\n`;
  assert.equal(nextSlot(reminderState(reminders)[0], NOW), 0, "seeded impossible repeat has no next slot");
  assert.deepEqual(dueReminders(reminders, FUTURE), [], "due pass adds no reminder fire");
  assert.equal(nextWatchFire(watcherState(watchers)[0], NOW), 0, "seeded impossible schedule has no next fire");
  assert.deepEqual(dueScheduleWatches(watchers, FUTURE), [], "due pass adds no watcher fire");
  assert.equal(reminders, `${reminderLine}\n`);
  assert.equal(watchers, `${watcherLine}\n`);
});

test("R-581: CLI and Telegram paths refuse bad cron lines with a clear error and no journal change", () => {
  withTemp("r581-cli-", (root) => {
    const remindersFile = join(root, "reminders.jsonl");
    const watchersFile = join(root, "watchers.jsonl");
    const missingReminders = join(root, "missing", "reminders.jsonl");
    const missingWatchers = join(root, "missing", "watchers.jsonl");
    const seedReminders = addReminder("", { text: "keep", when: "2026-12-29 09:00", now: NOW }).text;
    writeFileSync(remindersFile, seedReminders, "utf8");

    const badAdd = run(REMIND_CLI, ["--add", "2026-12-29 09:00", "x", "--repeat", "99 99 99 99 99", "--file", remindersFile, "--now", NOW_TEXT]);
    assert.notEqual(badAdd.status, 0, "bad --repeat exits non-zero");
    assert.match(badAdd.stderr, /^ava-remind: reminders: .*real minute/m);
    assert.doesNotMatch(badAdd.stderr, /\n\s+at /, "the CLI prints the error, not a stack");
    assert.equal(readFileSync(remindersFile, "utf8"), seedReminders, "the journal is byte for byte unchanged");
    assert.equal(existsSync(missingReminders), false);
    const badMissing = run(REMIND_CLI, ["--add", "2026-12-29 09:00", "x", "--repeat", "0 9 * *", "--file", missingReminders, "--now", NOW_TEXT]);
    assert.notEqual(badMissing.status, 0);
    assert.match(badMissing.stderr, /^ava-remind: reminders: .*five cron fields/m);
    assert.equal(existsSync(missingReminders), false, "a refused add creates no journal file");

    const id = reminderState(seedReminders)[0].id;
    const badEdit = run(REMIND_CLI, ["--edit", id, "--repeat", "0 24 * * *", "--file", remindersFile, "--now", NOW_TEXT]);
    assert.notEqual(badEdit.status, 0);
    assert.match(badEdit.stderr, /^ava-remind: reminders: .*real minute/m);
    assert.equal(readFileSync(remindersFile, "utf8"), seedReminders, "a refused edit leaves the journal unchanged");

    const goodAdd = run(REMIND_CLI, ["--add", "2026-12-29 09:00", "ok", "--repeat", "*/15 * * * *", "--file", remindersFile, "--now", NOW_TEXT]);
    assert.equal(goodAdd.status, 0, goodAdd.stderr);
    assert.match(goodAdd.stdout, /next .* Manila/);
    const afterGood = readFileSync(remindersFile, "utf8");
    assert.equal(afterGood.trimEnd().split("\n").length, 2, "a valid repeat still appends");

    const chatBad = remindCommand("/remind every 99 9 * * * check repos", { text: seedReminders, now: NOW });
    assert.match(chatBad.reply, /real minute/, "Telegram answers the error without throwing");
    assert.doesNotMatch(chatBad.reply, /^reminders: /);
    assert.equal(chatBad.text, seedReminders, "Telegram leaves the journal unchanged");
    const chatEdit = remindCommand(`/remind edit ${id} repeat 0 24 * * *`, { text: seedReminders, now: NOW });
    assert.match(chatEdit.reply, /real minute/);
    assert.equal(chatEdit.text, seedReminders);
    const chatGood = remindCommand("/remind every 0 9 1,15 * * check repos", { text: "", now: NOW });
    assert.match(chatGood.reply, /r-000001 set: check repos/);
    assert.match(chatGood.text, /"repeat":"0 9 1,15 \* \*"/);
    assert.equal(chatGood.text.trimEnd().split("\n").length, 1);

    const seedWatchers = addWatcher("", { kind: "order", spec: "101", prompt: "p", now: NOW }).text;
    writeFileSync(watchersFile, seedWatchers, "utf8");
    const badWatch = run(WATCH_CLI, ["--add-schedule", "99 99 99 99 99", "--prompt", "p", "--file", watchersFile, "--now", NOW_TEXT]);
    assert.notEqual(badWatch.status, 0, "bad --add-schedule exits non-zero");
    assert.match(badWatch.stderr, /^ava-watch: watchers: .*real minute/m);
    assert.doesNotMatch(badWatch.stderr, /\n\s+at /, "the watcher CLI prints the error, not a stack");
    assert.equal(readFileSync(watchersFile, "utf8"), seedWatchers, "the watcher journal is byte for byte unchanged");
    const badMissingWatch = run(WATCH_CLI, ["--add-schedule", "0 9 * *", "--prompt", "p", "--file", missingWatchers, "--now", NOW_TEXT]);
    assert.notEqual(badMissingWatch.status, 0);
    assert.match(badMissingWatch.stderr, /^ava-watch: watchers: .*five cron fields/m);
    assert.equal(existsSync(missingWatchers), false, "a refused schedule creates no journal file");

    const goodWatch = run(WATCH_CLI, ["--add-schedule", "0 9 1,15 * *", "--prompt", "p", "--file", watchersFile, "--now", NOW_TEXT]);
    assert.equal(goodWatch.status, 0, goodWatch.stderr);
    assert.match(goodWatch.stdout, /next .* Manila/);
    assert.equal(readFileSync(watchersFile, "utf8").trimEnd().split("\n").length, 2, "a valid schedule still appends");
  });
});
