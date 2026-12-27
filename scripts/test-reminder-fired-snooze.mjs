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
import * as embedded from "../packages/avante-embedded/src/reminders.js";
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

function convertedOneOff(api) {
  const at = (hour, minute = 0) => Date.parse(`2026-12-26T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+08:00`);
  const added = api.addReminder("", { text: "daily synthetic", when: at(9), repeat: "0 9 * * *", now: at(8, 50) });
  const [due] = api.dueReminders(added.text, at(9));
  const fired = api.markFired(added.text, added.id, due.slot, at(9));
  const converted = api.editReminder(fired.text, added.id, { repeat: "none", when: at(12) }, at(10));
  assert.equal(converted.created, true);
  assert.deepEqual(api.reminderState(converted.text)[0].fired, ["2026-12-26T09:00+08:00"]);
  assert.equal(api.reminderStatus(api.reminderState(converted.text)[0], at(10, 30)), "active");
  assert.equal(api.nextSlot(api.reminderState(converted.text)[0], at(10, 30)), at(12));
  assert.ok(converted.text.startsWith(fired.text));
  return { id: added.id, journal: converted.text, previous: fired.text, at };
}

function assertTerminal(api, journal, id, at) {
  for (const result of [
    api.editReminder(journal, id, { text: "late change", chat: "later", when: at(17), repeat: "0 17 * * *" }, at(15, 1)),
    api.snoozeReminder(journal, id, at(16), at(15, 1)),
  ]) {
    assert.equal(result.created, false);
    assert.equal(result.reason, "already fired");
    assert.equal(result.text, journal);
  }
  assert.deepEqual(api.dueReminders(journal, at(17)), []);
  assert.deepEqual(api.checkReminders(journal), []);
}

for (const [label, api] of [["SDK", reminders], ["embedded", embedded]]) {
  test(`R-566 ${label}: old repeat receipt does not prevent text/chat/time edits on the unfired converted one-off`, () => {
    const { id, at, journal } = convertedOneOff(api);
    const edited = api.editReminder(journal, id, { text: "new words", chat: "local-test", when: at(13) }, at(10, 30));
    assert.equal(edited.created, true, edited.reason);
    assert.ok(edited.text.startsWith(journal));
    const state = api.reminderState(edited.text)[0];
    assert.deepEqual(state.fired, ["2026-12-26T09:00+08:00"]);
    assert.equal(state.chat, "local-test");
    assert.equal(api.reminderStatus(state, at(10, 30)), "active");
    assert.deepEqual(api.dueReminders(edited.text, at(12)), []);
    const due = api.dueReminders(edited.text, at(13));
    assert.deepEqual(due.map(x => [x.id, x.chat, x.text, x.slot]), [[id, "local-test", "new words", "2026-12-26T13:00+08:00"]]);
    const marked = api.markFired(edited.text, id, due[0].slot, at(13));
    assert.ok(marked.text.startsWith(edited.text));
    assert.deepEqual(api.reminderState(marked.text)[0].fired, ["2026-12-26T09:00+08:00", due[0].slot]);
    assert.equal(api.markFired(marked.text, id, due[0].slot, at(13)).text, marked.text);
    assertTerminal(api, marked.text, id, at);
  });

  test(`R-566 ${label}: repeat-to-once can be snoozed again before its own snooze-end fire, then stays terminal`, () => {
    const { id, at, journal } = convertedOneOff(api);
    const first = api.snoozeReminder(journal, id, at(13), at(10, 30));
    assert.equal(first.created, true, first.reason);
    assert.ok(first.text.startsWith(journal));
    const again = api.snoozeReminder(first.text, id, at(14), at(12, 30));
    assert.equal(again.created, true, again.reason);
    assert.ok(again.text.startsWith(first.text));
    assert.equal(api.reminderStatus(api.reminderState(again.text)[0], at(12, 30)), "snoozed");
    assert.deepEqual(api.dueReminders(again.text, at(13)), []);
    const due = api.dueReminders(again.text, at(14));
    assert.deepEqual(due.map(x => x.slot), ["2026-12-26T14:00+08:00"]);
    const marked = api.markFired(again.text, id, due[0].slot, at(14));
    assert.deepEqual(api.reminderState(marked.text)[0].fired, ["2026-12-26T09:00+08:00", due[0].slot]);
    assertTerminal(api, marked.text, id, at);
  });

  test(`R-566 ${label}: a converted repeat with a future existing snooze is not locked by its old scheduled receipt`, () => {
    const { id, at, previous } = convertedOneOff(api);
    const held = api.snoozeReminder(previous, id, at(12), at(10));
    assert.equal(held.created, true);
    const converted = api.editReminder(held.text, id, { repeat: "none" }, at(10, 1));
    assert.equal(converted.created, true);
    const state = api.reminderState(converted.text)[0];
    assert.equal(state.when, "2026-12-26T09:00:00+08:00");
    assert.deepEqual(state.fired, ["2026-12-26T09:00+08:00"]);
    assert.equal(api.reminderStatus(state, at(10, 30)), "snoozed");
    assert.equal(api.nextSlot(state, at(10, 30)), at(12));
    const edited = api.editReminder(converted.text, id, { text: "new words", chat: "local-test" }, at(10, 30));
    assert.equal(edited.created, true, edited.reason);
    const again = api.snoozeReminder(edited.text, id, at(14), at(10, 30));
    assert.equal(again.created, true, again.reason);
    assert.ok(again.text.startsWith(edited.text));
    assert.deepEqual(api.dueReminders(again.text, at(12)), []);
    const [due] = api.dueReminders(again.text, at(14));
    assert.deepEqual([due.chat, due.text, due.slot], ["local-test", "new words", "2026-12-26T14:00+08:00"]);
    const marked = api.markFired(again.text, id, due.slot, at(14));
    assert.deepEqual(api.reminderState(marked.text)[0].fired, ["2026-12-26T09:00+08:00", due.slot]);
    assertTerminal(api, marked.text, id, at);
  });

  test(`R-566 ${label}: repeated conversions keep old receipts and do not reset on same-mode edits`, () => {
    const { id, at, journal } = convertedOneOff(api);
    const repeatAgain = api.editReminder(journal, id, { repeat: "0 11 * * *", when: at(11) }, at(10, 30));
    assert.equal(repeatAgain.created, true, repeatAgain.reason);
    const due = api.dueReminders(repeatAgain.text, at(11));
    assert.deepEqual(due.map(x => x.slot), ["2026-12-26T11:00+08:00"]);
    const fired = api.markFired(repeatAgain.text, id, due[0].slot, at(11));
    const onceAgain = api.editReminder(fired.text, id, { repeat: "none", when: at(13) }, at(11, 30));
    assert.equal(onceAgain.created, true);
    const redundant = api.editReminder(onceAgain.text, id, { repeat: "none", text: "still once" }, at(12));
    assert.equal(redundant.created, true, redundant.reason);
    assert.ok(redundant.text.startsWith(fired.text));
    assert.deepEqual(api.reminderState(redundant.text)[0].fired, ["2026-12-26T09:00+08:00", "2026-12-26T11:00+08:00"]);
    const after = api.dueReminders(redundant.text, at(13));
    assert.deepEqual(after.map(x => x.slot), ["2026-12-26T13:00+08:00"]);
    const marked = api.markFired(redundant.text, id, after[0].slot, at(13));
    assertTerminal(api, marked.text, id, at);
  });

  test(`R-566 ${label}: cancelled, never-fired, repeating, and already-receipted same-slot controls`, () => {
    const { id, at, previous, journal } = convertedOneOff(api);
    assert.equal(api.editReminder(previous, id, { text: "still repeated" }, at(10)).created, true);
    assert.equal(api.snoozeReminder(previous, id, at(13), at(10)).created, true);
    const onceAtOldSlot = api.editReminder(previous, id, { repeat: "none", when: at(9) }, at(10));
    assert.equal(onceAtOldSlot.created, true);
    assert.deepEqual(api.dueReminders(onceAtOldSlot.text, at(10)), []);
    assertTerminal(api, onceAtOldSlot.text, id, at);
    const cancelled = api.cancelReminder(journal, id, at(10, 30));
    for (const res of [api.editReminder(cancelled.text, id, { text: "no" }, at(11)), api.snoozeReminder(cancelled.text, id, at(14), at(11))]) {
      assert.equal(res.reason, "cancelled");
      assert.equal(res.text, cancelled.text);
    }
    const fresh = api.addReminder("", { text: "fresh", when: at(12), now: at(10) });
    assert.equal(api.editReminder(fresh.text, fresh.id, { text: "yes" }, at(11)).created, true);
    assert.equal(api.snoozeReminder(fresh.text, fresh.id, at(14), at(11)).created, true);
  });
}

test("R-566 Telegram text parser: converted future one-off stays editable and snoozable; no real chat", () => {
  for (const api of [reminders, embedded]) {
    const { id, at, journal } = convertedOneOff(api);
    let out = api.remindCommand(`/remind edit ${id} text new words`, { text: journal, now: at(10, 30) });
    assert.match(out.reply, /edited: new words/);
    assert.ok(out.text.startsWith(journal));
    out = api.remindCommand(`/remind edit ${id} chat local-test`, { text: out.text, now: at(10, 30) });
    assert.match(out.reply, /edited: new words/);
    const snoozed = api.remindCommand(`/remind snooze ${id} 14:00`, { text: out.text, now: at(10, 30) });
    assert.match(snoozed.reply, /snoozed until/);
    assert.ok(snoozed.text.startsWith(out.text));
    const [due] = api.dueReminders(snoozed.text, at(14));
    assert.equal(due.chat, "local-test");
    const marked = api.markFired(snoozed.text, id, due.slot, at(14));
    for (const input of [`/remind edit ${id} text late`, `/remind snooze ${id} 16:00`]) {
      const noChange = api.remindCommand(input, { text: marked.text, now: at(15) });
      assert.match(noChange.reply, /No change: already fired\./);
      assert.equal(noChange.text, marked.text);
    }
  }
});

test("R-566 CLI: converted future one-off edits/snoozes append, terminal refusal writes nothing", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-remind-conversion-"));
  try {
    const file = join(root, "reminders.jsonl");
    const args = ["--file", file];
    const run = (command, hour, minute = "00") => {
      const result = runCli([...command, "--now", `2026-12-26T${hour}:${minute}:00+08:00`, ...args]);
      assert.equal(result.status, 0, result.stderr);
      return result.stdout;
    };
    run(["--add", "every 0 9 * * *", "daily synthetic"], "08", "50");
    const first = JSON.parse(run(["--due"], "09").trim());
    const id = first.id;
    assert.equal(first.slot, "2026-12-26T09:00+08:00");
    assert.match(run(["--edit", id, "--repeat", "none", "--at", "12:00"], "10"), /edited:/);
    const converted = readFileSync(file, "utf8");
    assert.match(run(["--edit", id, "--text", "new words", "--chat", "local-test"], "10", "30"), /edited: new words/);
    const edited = readFileSync(file, "utf8");
    assert.ok(edited.startsWith(converted));
    assert.match(run(["--snooze", id, "--until", "14:00"], "10", "30"), /snoozed until/);
    const snoozed = readFileSync(file, "utf8");
    assert.ok(snoozed.startsWith(edited));
    assert.equal(run(["--due"], "12").trim(), "");
    const own = JSON.parse(run(["--due"], "14").trim());
    assert.equal(own.chat, "local-test");
    assert.equal(own.slot, "2026-12-26T14:00+08:00");
    const fired = readFileSync(file, "utf8");
    assert.deepEqual(reminders.reminderState(fired)[0].fired, [first.slot, own.slot]);
    assert.match(run(["--edit", id, "--text", "late"], "15"), /No change: already fired\./);
    assert.match(run(["--snooze", id, "--until", "16:00"], "15"), /No change: already fired\./);
    assert.equal(run(["--due"], "16").trim(), "");
    assert.equal(readFileSync(file, "utf8"), fired);
    assert.match(run(["--check"], "16"), /well-formed/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
