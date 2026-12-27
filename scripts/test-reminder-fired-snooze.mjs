#!/usr/bin/env node
/* R-561 (pass 80): a one-off reminder that fired at its snooze end must not
   be snoozed or edited back into life. Covers the SDK, the CLI and Telegram,
   plus seeded property checks and help/docs parity. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as reminders from "../packages/avante-engine-sdk/src/reminders.js";
import { AVA_CLI_HELP, cliHelpText } from "./lib/ava-cli-help.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-remind.mjs");
const T0_TEXT = "2026-12-26T13:00:00+08:00";
const T0 = Date.parse(T0_TEXT);
const T1_TEXT = "2026-12-26T15:00:30+08:00";
const T1 = Date.parse(T1_TEXT);
const T2_TEXT = "2026-12-26T16:00:30+08:00";
const T2 = Date.parse(T2_TEXT);

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

function reminderOf(text, id) {
  return reminders.reminderState(text).find((entry) => entry.id === id);
}

function fireAtSnoozeEnd() {
  const added = reminders.addReminder("", { text: "call mum", when: "2026-12-26 14:00", now: T0 });
  const snoozed = reminders.snoozeReminder(added.text, added.id, "2026-12-26 15:00", T0);
  assert.equal(snoozed.created, true, "the initial snooze is allowed");
  const due = reminders.dueReminders(snoozed.text, T1);
  assert.equal(due.length, 1, "the one-off fires at its snooze end");
  assert.equal(due[0].slot, "2026-12-26T15:00+08:00");
  let fired = snoozed.text;
  for (const item of due) fired = reminders.markFired(fired, item.id, item.slot, T1).text;
  assert.equal(reminderOf(fired, added.id).fired.length, 1);
  assert.equal(reminders.reminderStatus(reminderOf(fired, added.id), T1), "done");
  return { id: added.id, fired };
}

function runCli(args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
}

test("R-561 SDK: a one-off fired at its snooze end refuses later snooze and edit without mutation", () => {
  const { id, fired } = fireAtSnoozeEnd();
  const snoozeAgain = reminders.snoozeReminder(fired, id, "2026-12-26 16:00", T1);
  assert.equal(snoozeAgain.created, false, "a fired snoozed one-off cannot be snoozed again");
  assert.equal(snoozeAgain.reason, "already fired");
  assert.equal(snoozeAgain.text, fired, "the refused snooze changes no byte");
  assert.deepEqual(reminders.dueReminders(snoozeAgain.text, T2), [], "no second fire at the new snooze end");

  for (const changes of [{ text: "call dad" }, { when: "2026-12-26 17:00" }, { prompt: "wake" }, { chat: "work" }]) {
    const edit = reminders.editReminder(fired, id, changes, T1);
    assert.equal(edit.created, false, `a fired snoozed one-off refuses ${Object.keys(changes)[0]} edit`);
    assert.equal(edit.reason, "already fired");
    assert.equal(edit.text, fired, "the refused edit changes no byte");
  }
  assert.deepEqual(reminders.checkReminders(fired), []);

  const added = reminders.addReminder("", { text: "before fire", when: "2026-12-26 14:00", now: T0 });
  const snoozed = reminders.snoozeReminder(added.text, added.id, "2026-12-26 15:00", T0).text;
  assert.equal(reminders.snoozeReminder(snoozed, added.id, "2026-12-26 16:00", T1 - 3600000).created, true, "an unfired snoozed one-off can still move");
  assert.equal(reminders.editReminder(snoozed, added.id, { text: "still editable" }, T1 - 3600000).created, true, "an unfired snoozed one-off can still be edited");

  const repeatBase = Date.parse("2026-12-26T14:00:00+08:00");
  let repeat = reminders.addReminder("", { text: "repeat", when: "2026-12-26 14:00", repeat: "0 14 * * *", now: repeatBase }).text;
  const due = reminders.dueReminders(repeat, Date.parse("2026-12-26T14:00:30+08:00"));
  assert.equal(due.length, 1);
  repeat = reminders.markFired(repeat, due[0].id, due[0].slot, Date.parse("2026-12-26T14:00:30+08:00")).text;
  const repeatId = due[0].id;
  assert.equal(reminders.snoozeReminder(repeat, repeatId, "in 2 hours", Date.parse("2026-12-26T14:01:00+08:00")).created, true, "a repeating reminder can still be snoozed after a fire");
  assert.equal(reminders.editReminder(repeat, repeatId, { text: "still repeating" }, Date.parse("2026-12-26T14:01:00+08:00")).created, true, "a repeating reminder can still be edited after a fire");
});

test("R-561 CLI: --snooze and --edit refuse a one-off fired at its snooze end and keep the journal byte for byte", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-remind-fired-snooze-"));
  try {
    const file = join(root, "reminders.jsonl");
    const baseArgs = ["--file", file];
    const add = runCli(["--add", "14:00", "call mum", "--now", T0_TEXT, ...baseArgs]);
    assert.equal(add.status, 0, add.stderr);
    const snooze = runCli(["--snooze", "r-000001", "--until", "15:00", "--now", T0_TEXT, ...baseArgs]);
    assert.equal(snooze.status, 0, snooze.stderr);
    const due = runCli(["--due", "--now", T1_TEXT, ...baseArgs]);
    assert.equal(due.status, 0, due.stderr);
    assert.equal(JSON.parse(due.stdout.trim()).slot, "2026-12-26T15:00+08:00");
    const afterFire = readFileSync(file, "utf8");

    const badSnooze = runCli(["--snooze", "r-000001", "--until", "16:00", "--now", T1_TEXT, ...baseArgs]);
    assert.equal(badSnooze.status, 0, badSnooze.stderr);
    assert.equal(badSnooze.stderr, "");
    assert.equal(badSnooze.stdout, "No change: already fired.\n");
    assert.equal(readFileSync(file, "utf8"), afterFire, "the refused CLI snooze writes no line");

    const badEdit = runCli(["--edit", "r-000001", "--text", "call dad", "--now", T1_TEXT, ...baseArgs]);
    assert.equal(badEdit.status, 0, badEdit.stderr);
    assert.equal(badEdit.stderr, "");
    assert.equal(badEdit.stdout, "No change: already fired.\n");
    assert.equal(readFileSync(file, "utf8"), afterFire, "the refused CLI edit writes no line");

    const later = runCli(["--due", "--now", T2_TEXT, ...baseArgs]);
    assert.equal(later.status, 0, later.stderr);
    assert.equal(later.stdout.trim(), "", "the refused snooze does not fire again at 16:00");
    assert.match(later.stderr, /0 due/);
    assert.equal(readFileSync(file, "utf8"), afterFire);
    const check = runCli(["--check", ...baseArgs]);
    assert.equal(check.status, 0, check.stderr);
    assert.match(check.stdout, /well-formed/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-561 Telegram parity: /remind snooze and /remind edit refuse a one-off fired at its snooze end", () => {
  const added = reminders.remindCommand("/remind 14:00 call mum", { text: "", now: T0 });
  const id = reminders.reminderState(added.text)[0].id;
  const snoozed = reminders.remindCommand(`/remind snooze ${id} 15:00`, { text: added.text, now: T0 });
  assert.equal(snoozed.text.startsWith(added.text), true);
  const due = reminders.dueReminders(snoozed.text, T1);
  assert.equal(due.length, 1);
  let fired = snoozed.text;
  for (const item of due) fired = reminders.markFired(fired, item.id, item.slot, T1).text;

  const badSnooze = reminders.remindCommand(`/remind snooze ${id} 16:00`, { text: fired, now: T1 });
  assert.match(badSnooze.reply, /No change: already fired\./);
  assert.equal(badSnooze.text, fired, "the refused Telegram snooze changes no byte");
  assert.deepEqual(reminders.dueReminders(badSnooze.text, T2), [], "no second Telegram fire at 16:00");

  for (const [field, value] of [["text", "call dad"], ["at", "17:00"], ["prompt", "wake"], ["chat", "work"]]) {
    const badEdit = reminders.remindCommand(`/remind edit ${id} ${field} ${value}`, { text: fired, now: T1 });
    assert.match(badEdit.reply, /No change: already fired\./, `Telegram refuses ${field} edit after the snooze-end fire`);
    assert.equal(badEdit.text, fired, `the refused Telegram ${field} edit changes no byte`);
  }
});

test("R-561 property: 24 seeded snoozed one-offs never fire a second time through later snooze or edit", () => {
  const rng = seeded(561);
  for (let i = 0; i < 24; i += 1) {
    const base = T0 + i * 60000;
    const whenAt = base + (30 + Math.floor(rng() * 120)) * 60000;
    const holdLater = i % 3 !== 0;
    const holdAt = holdLater ? whenAt + (15 + Math.floor(rng() * 120)) * 60000 : Math.max(base + 60000, whenAt - 20 * 60000);
    let journal = reminders.addReminder("", { text: `seed ${i}`, when: whenAt, now: base }).text;
    const id = reminders.reminderState(journal)[0].id;
    journal = reminders.snoozeReminder(journal, id, holdAt, base).text;
    const fireAt = Math.max(whenAt, holdAt);
    const fireTime = fireAt + 30000;
    const due = reminders.dueReminders(journal, fireTime);
    assert.equal(due.length, 1, `case ${i} has one fire`);
    const slot = due[0].slot;
    journal = reminders.markFired(journal, id, slot, fireTime).text;
    const afterFire = journal;
    assert.equal(reminders.reminderStatus(reminderOf(journal, id), fireTime), "done");

    const snoozed = reminders.snoozeReminder(journal, id, fireAt + 2 * 3600000, fireTime);
    assert.equal(snoozed.created, false, `case ${i} refuses later snooze`);
    assert.equal(snoozed.reason, "already fired");
    assert.equal(snoozed.text, afterFire);
    const edited = reminders.editReminder(journal, id, { text: `changed ${i}`, when: fireAt + 3 * 3600000 }, fireTime);
    assert.equal(edited.created, false, `case ${i} refuses later edit`);
    assert.equal(edited.reason, "already fired");
    assert.equal(edited.text, afterFire);
    assert.deepEqual(reminders.dueReminders(afterFire, fireAt + 4 * 3600000, { lookBackDays: 2 }), [], `case ${i} never fires twice`);
    assert.deepEqual(reminders.checkReminders(afterFire), []);
  }
});

test("R-561 help and docs name the already-fired guard for snooze and edit", () => {
  const help = cliHelpText("remind");
  assert.equal(help, AVA_CLI_HELP.remind.body.trimEnd());
  assert.match(help, /--snooze <id> --until\s+delay one reminder to a future Manila time or duration \(not after it fired\)/);
  assert.match(help, /--edit <id>\s+change one reminder; at least one of the flags below \(not after it fired\)/);
  const docs = readFileSync(join(ROOT, "docs", "ava-reminders.md"), "utf8");
  assert.match(docs, /already-fired reminder, including a one-off that fired\s+at its\s+snooze end/);
  assert.match(docs, /already-fired one-off reminders, including a one-off that fired\s+at its snooze end/);
});
