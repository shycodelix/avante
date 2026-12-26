#!/usr/bin/env node
/* R-517 (pass 86): reminder snooze. A snooze is an append-only line. A one-off
   reminder fires at the snooze end; a repeating reminder skips held slots and
   resumes at its first cron slot at or after the end. The CLI and Telegram text
   command are real entry points, and the CLI is run as a subprocess. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as reminderLib from "../packages/avante-engine-sdk/src/reminders.js";
import { manilaMinute } from "../packages/avante-engine-sdk/src/reminders.js";

const {
  addReminder, cancelReminder, checkReminders, describeReminder, dueReminders, markFired,
  nextFire, nextSlot, remindCommand, reminderState, reminderWakeText, snoozeReminder,
} = reminderLib;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-remind.mjs");
const NOW = Date.parse("2026-12-26T13:00:00+08:00");
const HOLD = Date.parse("2026-12-26T15:00:00+08:00");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test("R-517 snoozeReminder appends one line and refuses missing, cancelled, fired or bad targets", () => {
  assert.equal(typeof snoozeReminder, "function", "snoozeReminder is exported");
  let journal = addReminder("", { text: "call mum", when: "2026-12-26 14:00", now: NOW }).text;
  const original = journal;
  const out = snoozeReminder(journal, "r-000001", "in 2 hours", NOW);
  assert.equal(out.created, true);
  assert.equal(out.reason, "snoozed");
  assert.equal(out.until, HOLD);
  assert.ok(out.text.startsWith(original), "append-only and the reminder line is untouched");
  assert.equal(out.text.split("\n").filter(Boolean).length, original.split("\n").filter(Boolean).length + 1);
  const line = JSON.parse(out.text.trim().split("\n").at(-1));
  assert.deepEqual({ kind: line.kind, id: line.id, until: line.until }, { kind: "snooze", id: "r-000001", until: HOLD });
  const state = reminderState(out.text)[0];
  assert.equal(state.snoozedUntil, HOLD);
  assert.equal(state.cancelled, false);
  assert.match(describeReminder(state, NOW), /snoozed until 2026-12-26 15:00 Manila/);
  assert.deepEqual(checkReminders(out.text), []);
  const same = snoozeReminder(out.text, "r-000001", HOLD, NOW);
  assert.deepEqual([same.created, same.reason, same.text], [false, "already snoozed until then", out.text]);

  const missing = snoozeReminder(journal, "r-999999", HOLD, NOW);
  assert.deepEqual([missing.created, missing.reason, missing.text], [false, "no such reminder", journal]);
  const cancelled = cancelReminder(journal, "r-000001", NOW).text;
  const cancelledOut = snoozeReminder(cancelled, "r-000001", HOLD, NOW);
  assert.deepEqual([cancelledOut.created, cancelledOut.reason, cancelledOut.text], [false, "cancelled", cancelled]);
  const fired = markFired(journal, "r-000001", "2026-12-26T14:00+08:00", NOW).text;
  const firedOut = snoozeReminder(fired, "r-000001", HOLD, NOW);
  assert.deepEqual([firedOut.created, firedOut.reason, firedOut.text], [false, "already fired", fired]);
  assert.throws(() => snoozeReminder(journal, "r-000001", "2026-12-26T12:00:00+08:00", NOW), /future/);
  assert.throws(() => snoozeReminder(journal, "r-000001", "2026-12-26T13:00:00+08:00", NOW), /future/);
  assert.throws(() => snoozeReminder(journal, "r-000001", "not a time", NOW), /needs a time/);
});

test("R-517 one-off and repeating reminders stay quiet before the snooze and resume after it", () => {
  assert.equal(typeof snoozeReminder, "function", "snoozeReminder is exported");
  let once = addReminder("", { text: "call mum", prompt: "call mum now", when: "2026-12-26 14:00", now: NOW }).text;
  once = snoozeReminder(once, "r-000001", "in 2 hours", NOW).text;
  assert.deepEqual(dueReminders(once, Date.parse("2026-12-26T14:00:30+08:00")), [], "old one-off slot is skipped");
  assert.equal(dueReminders(once, HOLD - 1).length, 0, "one-off is not due before the hold end");
  const onceState = reminderState(once)[0];
  assert.equal(nextSlot(onceState, NOW), HOLD);
  assert.equal(nextFire(onceState, NOW), HOLD);
  const dueOnce = dueReminders(once, HOLD + 30000);
  assert.equal(dueOnce.length, 1, "one-off fires once at the hold end");
  assert.equal(dueOnce[0].slot, "2026-12-26T15:00+08:00");
  assert.equal(dueOnce[0].at, HOLD);
  assert.match(reminderWakeText(dueOnce[0]), /call mum now/);
  assert.match(reminderWakeText(dueOnce[0]), /2026-12-26 15:00 Manila/);
  let fired = markFired(once, dueOnce[0].id, dueOnce[0].slot, HOLD + 30000).text;
  assert.deepEqual(dueReminders(fired, HOLD + 60000), [], "a second check after firing is quiet");
  assert.equal(nextSlot(reminderState(fired)[0], HOLD + 60000), 0);
  assert.deepEqual(checkReminders(fired), []);

  const base = Date.parse("2026-12-26T14:00:00+08:00");
  const repeatHold = Date.parse("2026-12-26T16:30:00+08:00");
  let repeat = addReminder("", { text: "check the repos", when: base, repeat: "0 * * * *", now: base }).text;
  repeat = snoozeReminder(repeat, "r-000001", repeatHold, base).text;
  for (const probe of [base + 30000, Date.parse("2026-12-26T15:00:30+08:00"), Date.parse("2026-12-26T16:00:30+08:00"), repeatHold - 1]) {
    assert.deepEqual(dueReminders(repeat, probe), [], `repeating reminder is quiet at ${probe}`);
  }
  const repeatState = reminderState(repeat)[0];
  assert.equal(nextSlot(repeatState, base), Date.parse("2026-12-26T17:00:00+08:00"), "next slot is the first cron slot after the hold");
  assert.equal(nextFire(repeatState, base), Date.parse("2026-12-26T17:00:00+08:00"));
  const dueRepeat = dueReminders(repeat, Date.parse("2026-12-26T17:00:30+08:00"));
  assert.equal(dueRepeat.length, 1, "repeat resumes at 17:00 and does not catch up 14:00, 15:00 or 16:00");
  assert.equal(dueRepeat[0].slot, "2026-12-26T17:00+08:00");
  assert.deepEqual(dueReminders(repeat, Date.parse("2026-12-26T17:30:00+08:00")).map((item) => item.slot), ["2026-12-26T17:00+08:00"]);
  repeat = markFired(repeat, dueRepeat[0].id, dueRepeat[0].slot, Date.parse("2026-12-26T17:00:30+08:00")).text;
  assert.deepEqual(dueReminders(repeat, Date.parse("2026-12-26T17:30:00+08:00")), []);
  assert.equal(nextSlot(reminderState(repeat)[0], Date.parse("2026-12-26T17:30:00+08:00")), Date.parse("2026-12-26T18:00:00+08:00"));
  assert.deepEqual(checkReminders(repeat), []);
});

test("R-517 property: seeded reminders never fire before their snooze end", () => {
  const rng = seeded(517);
  const repeats = ["0 * * * *", "*/15 * * * *", "0 9 * * *", "30 7 * * 1-5"];
  for (let i = 0; i < 40; i += 1) {
    const base = NOW + Math.floor(rng() * 5) * 3600000;
    const repeat = rng() < 0.5 ? "none" : repeats[Math.floor(rng() * repeats.length)];
    const whenAt = repeat === "none" ? base + (10 + Math.floor(rng() * 170)) * 60000 : base;
    const hold = base + (1 + Math.floor(rng() * 240)) * 60000;
    let journal = addReminder("", { text: "generated", when: whenAt, repeat, now: base }).text;
    journal = snoozeReminder(journal, "r-000001", hold, base).text;
    assert.deepEqual(checkReminders(journal), []);
    const reminder = reminderState(journal)[0];
    for (let k = 0; k < 6; k += 1) {
      const probe = base + Math.floor(rng() * Math.max(1, hold - base));
      if (probe >= hold) continue;
      assert.deepEqual(dueReminders(journal, probe), [], `no due reminder before hold at ${probe}`);
      const next = nextSlot(reminder, probe);
      assert.ok(next === 0 || next >= hold, `next ${next} is not before hold ${hold}`);
    }
    for (const item of dueReminders(journal, hold + 2 * 3600000, { lookBackDays: 2 })) {
      assert.ok(Date.parse(item.slot) >= hold - 60000, `fired slot ${item.slot} is not before hold ${hold}`);
      assert.equal(item.id, "r-000001");
    }
  }
});

test("R-517 real CLI and Telegram snooze: list, due, check and refused bad input", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-remind-snooze-"));
  try {
    mkdirSync(join(root, "memory"), { recursive: true });
    const file = join(root, "memory", "reminders.jsonl");
    const nowText = "2026-12-26T13:00:00+08:00";
    const added = spawnSync(process.execPath, [CLI, "--add", "14:00", "call mum", "--now", nowText, "--file", file], { encoding: "utf8" });
    assert.equal(added.status, 0, added.stderr);
    const initial = readFileSync(file, "utf8");
    const run = (args) => spawnSync(process.execPath, [CLI, ...args, "--file", file], { encoding: "utf8" });

    const snoozeRun = run(["--snooze", "r-000001", "--until", "in 2 hours", "--now", nowText]);
    assert.equal(snoozeRun.status, 0, snoozeRun.stderr);
    assert.match(snoozeRun.stdout, /r-000001 snoozed until 2026-12-26 15:00 Manila; next 2026-12-26 15:00 Manila\./);
    const snoozed = readFileSync(file, "utf8");
    assert.ok(snoozed.startsWith(initial), "CLI appends, never rewrites");
    assert.equal(JSON.parse(snoozed.trim().split("\n").at(-1)).kind, "snooze");

    const listRun = run(["--list", "--now", "2026-12-26T13:30:00+08:00"]);
    assert.equal(listRun.status, 0, listRun.stderr);
    assert.match(listRun.stdout, /snoozed until 2026-12-26 15:00 Manila/);

    const oldSlot = run(["--due", "--now", "2026-12-26T14:00:30+08:00"]);
    assert.equal(oldSlot.status, 0, oldSlot.stderr);
    assert.equal(oldSlot.stdout.trim(), "", "the old 14:00 slot does not fire");
    assert.match(oldSlot.stderr, /0 due/);
    assert.equal(readFileSync(file, "utf8"), snoozed, "quiet due writes nothing");

    const atEnd = run(["--due", "--now", "2026-12-26T15:00:30+08:00"]);
    assert.equal(atEnd.status, 0, atEnd.stderr);
    const wake = JSON.parse(atEnd.stdout.trim());
    assert.equal(wake.id, "r-000001");
    assert.equal(wake.slot, "2026-12-26T15:00+08:00");
    assert.match(wake.wake, /Reminder: call mum/);
    const afterFire = readFileSync(file, "utf8");
    const again = run(["--due", "--now", "2026-12-26T15:00:40+08:00"]);
    assert.equal(again.status, 0, again.stderr);
    assert.equal(again.stdout.trim(), "", "second due in the same minute is quiet");
    assert.equal(readFileSync(file, "utf8"), afterFire);

    const checkRun = run(["--check"]);
    assert.equal(checkRun.status, 0, checkRun.stderr);
    assert.match(checkRun.stdout, /well-formed/);

    const snapshot = readFileSync(file, "utf8");
    const past = run(["--snooze", "r-000001", "--until", "2026-12-26T12:00:00+08:00", "--now", nowText]);
    assert.equal(past.status, 1);
    assert.match(past.stderr, /future/);
    assert.equal(readFileSync(file, "utf8"), snapshot);
    const badTime = run(["--snooze", "r-000001", "--until", "not a time", "--now", nowText]);
    assert.equal(badTime.status, 1);
    assert.match(badTime.stderr, /needs a time/);
    assert.equal(readFileSync(file, "utf8"), snapshot);
    const noId = run(["--snooze"]);
    assert.equal(noId.status, 2);
    assert.match(noId.stderr, /usage:/);
    assert.equal(readFileSync(file, "utf8"), snapshot);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }

  let chat = remindCommand("/remind 14:00 call mum", { text: "", now: NOW }).text;
  const snoozedChat = remindCommand("/remind snooze r-000001 in 2 hours", { text: chat, now: NOW });
  assert.match(snoozedChat.reply, /r-000001 snoozed until 2026-12-26 15:00 Manila; next 2026-12-26 15:00 Manila\./);
  assert.ok(snoozedChat.text.startsWith(chat));
  chat = snoozedChat.text;
  assert.equal(dueReminders(chat, Date.parse("2026-12-26T14:00:30+08:00")).length, 0);
  assert.match(remindCommand("/reminders", { text: chat, now: Date.parse("2026-12-26T13:30:00+08:00") }).reply, /snoozed until 2026-12-26 15:00 Manila/);
  const badChat = remindCommand("/remind snooze r-000001 not a time", { text: chat, now: NOW });
  assert.match(badChat.reply, /needs a time/);
  assert.equal(badChat.text, chat, "a bad Telegram snooze changes nothing");
  const missingChat = remindCommand("/remind snooze r-999999 in 2 hours", { text: chat, now: NOW });
  assert.match(missingChat.reply, /No change: no such reminder\./);
  assert.equal(missingChat.text, chat);
  assert.equal(manilaMinute(HOLD), "2026-12-26T15:00+08:00");
});
