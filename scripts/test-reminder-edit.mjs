#!/usr/bin/env node
/* R-549 (pass 74): reminder edit and reschedule. `editReminder()` appends one
   `edit` line, `ava-remind --edit` and Telegram `/remind edit` use it, and the
   journal keeps its original reminder, fire, snooze and cancel lines. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as reminders from "../packages/avante-engine-sdk/src/reminders.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-remind.mjs");
const NOW_TEXT = "2026-12-26T10:30:00+08:00";
const NOW = Date.parse(NOW_TEXT);
const HOLD = Date.parse("2026-12-26T12:00:00+08:00");
const DONE_AT = Date.parse("2026-12-26T10:00:00+08:00");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const add = (journal, text, when, extra = {}) => reminders.addReminder(journal, { text, when, now: NOW, ...extra });
const find = (journal, id) => reminders.reminderState(journal).find((entry) => entry.id === id);

test("R-549 editReminder appends one edit line and leaves the original reminder line byte for byte", () => {
  assert.equal(typeof reminders.editReminder, "function", "editReminder is exported");
  let journal = "";
  const added = add(journal, "call mum", "2026-12-26 14:00");
  journal = added.text;
  const reminderLine = journal.split("\n")[0];
  const out = reminders.editReminder(journal, added.id, {
    text: "call dad",
    when: "2026-12-26 15:30",
    repeat: "0 9 * * *",
    prompt: "say happy birthday",
  }, NOW);
  assert.equal(out.created, true, "the edit is appended");
  assert.equal(out.id, added.id);
  assert.ok(out.text.startsWith(journal), "the existing journal is a prefix");
  const lines = out.text.trimEnd().split("\n");
  assert.equal(lines.length, 2, "one reminder line and one edit line");
  assert.equal(lines[0], reminderLine, "the original reminder line is not rewritten");
  const edit = JSON.parse(lines[1]);
  assert.deepEqual(edit, {
    kind: "edit",
    id: added.id,
    text: "call dad",
    when: "2026-12-26T15:30:00+08:00",
    repeat: "0 9 * * *",
    prompt: "say happy birthday",
    day: "2026-12-26",
  });
  const state = find(out.text, added.id);
  assert.equal(state.kind, "remind");
  assert.equal(state.text, "call dad");
  assert.equal(state.when, "2026-12-26T15:30:00+08:00");
  assert.equal(state.repeat, "0 9 * * *");
  assert.equal(state.prompt, "say happy birthday");
  assert.deepEqual(state.fired, []);
  assert.equal(reminders.nextSlot(state, NOW), Date.parse("2026-12-27T09:00:00+08:00"), "repeat next slot uses the edited cron");
  assert.deepEqual(reminders.checkReminders(out.text), []);

  const latest = reminders.editReminder(out.text, added.id, { text: "call the dentist" }, NOW);
  assert.equal(latest.created, true);
  assert.equal(latest.text.trimEnd().split("\n").length, 3);
  assert.equal(find(latest.text, added.id).text, "call the dentist", "latest text wins");
  assert.equal(find(latest.text, added.id).when, "2026-12-26T15:30:00+08:00", "fields not named in an edit stay");
  assert.equal(find(latest.text, added.id).repeat, "0 9 * * *");
  assert.equal(find(latest.text, added.id).prompt, "say happy birthday");
});

test("R-549 editReminder refuses missing, cancelled, fired, bad and no-op targets without mutation", () => {
  let journal = add("", "call mum", "2026-12-26 14:00").text;
  const id = reminders.reminderState(journal)[0].id;
  const missing = reminders.editReminder(journal, "r-999999", { text: "x" }, NOW);
  assert.deepEqual(missing, { text: journal, created: false, reason: "no such reminder" });
  assert.equal(reminders.editReminder(journal, id, { text: "call mum" }, NOW).created, false, "same text is no change");
  assert.equal(reminders.editReminder(journal, id, { text: "call mum" }, NOW).reason, "no change");
  assert.throws(() => reminders.editReminder(journal, id, {}, NOW), /at least one of text, prompt, when or repeat/);
  assert.throws(() => reminders.editReminder(journal, id, { text: "" }, NOW), /needs words/);
  assert.throws(() => reminders.editReminder(journal, id, { text: "a\nb" }, NOW), /one line/);
  assert.throws(() => reminders.editReminder(journal, id, { prompt: "a\nb" }, NOW), /one line/);
  assert.throws(() => reminders.editReminder(journal, id, { when: "not a time" }, NOW), /not a time/);
  assert.throws(() => reminders.editReminder(journal, id, { repeat: "bad" }, NOW), /five cron fields/);
  for (const changes of [{ text: "" }, { when: "not a time" }, { repeat: "bad" }]) {
    assert.throws(() => reminders.editReminder(journal, id, changes, NOW));
    assert.equal(reminders.reminderState(journal)[0].text, "call mum");
  }

  const cancelled = reminders.cancelReminder(journal, id, NOW).text;
  const off = reminders.editReminder(cancelled, id, { text: "call dad" }, NOW);
  assert.equal(off.created, false);
  assert.equal(off.reason, "cancelled");
  assert.equal(off.text, cancelled);

  const fired = reminders.markFired(journal, id, reminders.manilaMinute(Date.parse("2026-12-26T14:00:00+08:00")), NOW).text;
  const done = reminders.editReminder(fired, id, { text: "call dad" }, NOW);
  assert.equal(done.created, false);
  assert.equal(done.reason, "already fired");
  assert.equal(done.text, fired);

  const snoozedAdd = add("", "call mum", "2026-12-26 14:00");
  const snoozed = reminders.snoozeReminder(snoozedAdd.text, snoozedAdd.id, HOLD, NOW).text;
  const held = reminders.editReminder(snoozed, snoozedAdd.id, { text: "call dad" }, NOW).text;
  assert.equal(find(held, snoozedAdd.id).text, "call dad");
  assert.equal(find(held, snoozedAdd.id).snoozedUntil, HOLD, "an edit keeps the snooze hold");
  assert.equal(held.trimEnd().split("\n").length, 3);

  let prompt = add("", "call mum", "2026-12-26 14:00", { prompt: "wake" });
  const cleared = reminders.editReminder(prompt.text, prompt.id, { prompt: "" }, NOW);
  assert.equal(cleared.created, true);
  assert.equal(find(cleared.text, prompt.id).prompt, "", "an empty prompt clears it");
  assert.equal(JSON.parse(cleared.text.trimEnd().split("\n").at(-1)).prompt, "");

  const orphan = `${journal}{"kind":"edit","id":"r-999999","text":"x","day":"2026-12-26"}\n`;
  assert.ok(reminders.checkReminders(orphan).some((problem) => /edits a reminder that has no line/.test(problem)));
  const bad = `${journal}{"kind":"edit","id":"${id}","when":"nope","day":"2026-12-26"}\n`;
  assert.ok(reminders.checkReminders(bad).some((problem) => /no readable when/.test(problem)));
});

test("R-549 property: seeded edits never rewrite a line, latest fields win, and due uses the edited time and repeat", () => {
  const rng = seeded(549);
  const ids = [];
  const expected = new Map();
  let journal = "";
  for (let i = 0; i < 30; i += 1) {
    const when = new Date(NOW + (i + 1) * 3600000).toISOString().slice(0, 16).replace("T", " ");
    const added = add(journal, `reminder ${i}`, when);
    journal = added.text;
    ids.push(added.id);
    expected.set(added.id, { text: `reminder ${i}`, when: added.at, repeat: "none", prompt: "" });
  }
  const originalLines = journal.trimEnd().split("\n");
  let edits = 0;
  for (let round = 0; round < 60; round += 1) {
    const id = ids[Math.floor(rng() * ids.length)];
    const pick = Math.floor(rng() * 4);
    const changes = {};
    const want = { ...expected.get(id) };
    if (pick === 0) {
      const text = `edited ${round} ${Math.floor(rng() * 1000)}`;
      changes.text = text;
      want.text = text;
    } else if (pick === 1) {
      const at = Date.parse("2026-12-27T09:00:00+08:00") + Math.floor(rng() * 48) * 3600000;
      changes.when = at;
      want.when = at;
    } else if (pick === 2) {
      const repeat = rng() < 0.5 ? "none" : "0 9 * * *";
      changes.repeat = repeat;
      want.repeat = repeat;
    } else {
      const prompt = rng() < 0.5 ? "" : `prompt ${round}`;
      changes.prompt = prompt;
      want.prompt = prompt;
    }
    const out = reminders.editReminder(journal, id, changes, NOW);
    if (out.created) {
      journal = out.text;
      expected.set(id, want);
      edits += 1;
    }
  }
  assert.ok(edits > 20, "many seeded edits were appended");
  const lines = journal.trimEnd().split("\n");
  assert.equal(lines.length, originalLines.length + edits, "one line per appended edit");
  assert.deepEqual(lines.slice(0, originalLines.length), originalLines, "no original line was rewritten");
  for (const id of ids) {
    const state = find(journal, id);
    const want = expected.get(id);
    assert.equal(state.text, want.text);
    assert.equal(Date.parse(state.when), want.when);
    assert.equal(state.repeat, want.repeat);
    assert.equal(state.prompt || "", want.prompt);
  }
  assert.deepEqual(reminders.checkReminders(journal), []);

  let dueJournal = add("", "original", "2026-12-26 14:00").text;
  const dueId = reminders.reminderState(dueJournal)[0].id;
  dueJournal = reminders.editReminder(dueJournal, dueId, { text: "moved", when: "2026-12-26 15:30" }, NOW).text;
  assert.deepEqual(reminders.dueReminders(dueJournal, Date.parse("2026-12-26T14:00:30+08:00")), [], "old slot is gone");
  const due = reminders.dueReminders(dueJournal, Date.parse("2026-12-26T15:30:30+08:00"));
  assert.equal(due.length, 1);
  assert.equal(due[0].id, dueId);
  assert.equal(due[0].text, "moved", "due uses edited text");
  assert.equal(due[0].slot, "2026-12-26T15:30+08:00");
  let repeatJournal = add("", "once", "2026-12-26 14:00").text;
  const repeatId = reminders.reminderState(repeatJournal)[0].id;
  repeatJournal = reminders.editReminder(repeatJournal, repeatId, { repeat: "0 9 * * *" }, NOW).text;
  const repeatDue = reminders.dueReminders(repeatJournal, Date.parse("2026-12-27T09:00:30+08:00"));
  assert.equal(repeatDue.length, 1, "editing a once reminder into a repeat makes the cron due");
  assert.equal(repeatDue[0].slot, "2026-12-27T09:00+08:00");
});

test("R-549 real CLI edits, lists, fires at the new time, and refuses bad input without a write", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-remind-edit-"));
  try {
    mkdirSync(join(root, "memory"), { recursive: true });
    const file = join(root, "memory", "reminders.jsonl");
    const run = (args) => spawnSync(process.execPath, [CLI, ...args, "--now", NOW_TEXT, "--file", file], { encoding: "utf8" });
    const addRun = run(["--add", "14:00", "call mum"]);
    assert.equal(addRun.status, 0, addRun.stderr);
    const added = readFileSync(file, "utf8");
    const id = /^r-\d{6}/.exec(addRun.stdout)[0];
    const editRun = run(["--edit", id, "--text", "call dad", "--at", "15:30", "--prompt", "say happy birthday"]);
    assert.equal(editRun.status, 0, editRun.stderr);
    assert.match(editRun.stdout, new RegExp(`${id} edited: call dad`));
    assert.match(editRun.stdout, /next 2026-12-26 15:30 Manila/);
    const edited = readFileSync(file, "utf8");
    assert.ok(edited.startsWith(added), "CLI appends without rewriting");
    assert.equal(edited.trimEnd().split("\n").length, 2);
    assert.equal(JSON.parse(edited.trimEnd().split("\n")[1]).kind, "edit");

    const listRun = run(["--list"]);
    assert.equal(listRun.status, 0, listRun.stderr);
    assert.match(listRun.stdout, /call dad/);
    assert.doesNotMatch(listRun.stdout, /call mum/);
    const before = readFileSync(file, "utf8");
    const badTime = run(["--edit", id, "--at", "not a time"]);
    assert.equal(badTime.status, 1);
    assert.match(badTime.stderr, /ava-remind: reminders: that time is not a time/);
    assert.equal(readFileSync(file, "utf8"), before, "bad time leaves the journal unchanged");
    const noId = spawnSync(process.execPath, [CLI, "--edit", "--text", "x", "--file", file], { encoding: "utf8" });
    assert.equal(noId.status, 2, "missing edit id exits 2");
    assert.equal(readFileSync(file, "utf8"), before);
    const noChange = run(["--edit", id]);
    assert.equal(noChange.status, 2, "no fields to edit exits 2");
    assert.equal(readFileSync(file, "utf8"), before);
    const oldDue = run(["--due"]);
    assert.equal(oldDue.status, 0, oldDue.stderr);
    assert.equal(oldDue.stdout.trim(), "", "the old 14:00 slot does not fire");
    const afterRun = spawnSync(process.execPath, [CLI, "--due", "--now", "2026-12-26T15:30:30+08:00", "--file", file], { encoding: "utf8" });
    assert.equal(afterRun.status, 0, afterRun.stderr);
    const dueLine = JSON.parse(afterRun.stdout.trim());
    assert.equal(dueLine.id, id);
    assert.equal(dueLine.text, "call dad");
    assert.equal(dueLine.slot, "2026-12-26T15:30+08:00");
    const checkRun = run(["--check"]);
    assert.equal(checkRun.status, 0, checkRun.stderr);
    const help = spawnSync(process.execPath, [CLI, "--help"], { encoding: "utf8" });
    assert.equal(help.status, 0);
    assert.match(help.stdout, /--edit <id>/);
    assert.equal(help.stderr, "", "help keeps stderr empty");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-549 Telegram /remind edit text, at, repeat and prompt, and refuses bad forms without mutation", () => {
  let journal = reminders.remindCommand("/remind 14:00 call mum", { text: "", now: NOW }).text;
  const id = reminders.reminderState(journal)[0].id;
  const text = reminders.remindCommand(`/remind edit ${id} text call dad`, { text: journal, now: NOW });
  assert.equal(text.text.includes('"kind":"edit"'), true);
  assert.match(text.reply, new RegExp(`${id} edited: call dad`));
  journal = text.text;
  assert.equal(find(journal, id).text, "call dad");

  const at = reminders.remindCommand(`/remind edit ${id} at 15:30`, { text: journal, now: NOW });
  assert.match(at.reply, new RegExp(`${id} edited: call dad; next 2026-12-26 15:30 Manila`));
  journal = at.text;
  assert.equal(find(journal, id).when, "2026-12-26T15:30:00+08:00");

  const repeat = reminders.remindCommand(`/remind edit ${id} repeat 0 9 * * *`, { text: journal, now: NOW });
  assert.match(repeat.reply, /next 2026-12-27 09:00 Manila/);
  journal = repeat.text;
  assert.equal(find(journal, id).repeat, "0 9 * * *");

  const prompt = reminders.remindCommand(`/remind edit ${id} prompt say happy birthday`, { text: journal, now: NOW });
  assert.equal(prompt.text.includes("happy birthday"), true);
  journal = prompt.text;
  assert.equal(find(journal, id).prompt, "say happy birthday");
  const cleared = reminders.remindCommand(`/remind edit ${id} prompt -`, { text: journal, now: NOW });
  assert.equal(cleared.text.includes("kind\":\"edit"), true);
  journal = cleared.text;
  assert.equal(find(journal, id).prompt, "");

  const snapshot = journal;
  const missing = reminders.remindCommand("/remind edit r-999999 text x", { text: journal, now: NOW });
  assert.match(missing.reply, /No change: no such reminder/);
  assert.equal(missing.text, snapshot);
  const noField = reminders.remindCommand(`/remind edit ${id}`, { text: journal, now: NOW });
  assert.match(noField.reply, /Say it like \/remind edit/);
  assert.equal(noField.text, snapshot);
  const badField = reminders.remindCommand(`/remind edit ${id} colour red`, { text: journal, now: NOW });
  assert.match(badField.reply, /Say it like \/remind edit/);
  assert.equal(badField.text, snapshot);
  const badTime = reminders.remindCommand(`/remind edit ${id} at nope`, { text: journal, now: NOW });
  assert.match(badTime.reply, /that time is not a time/);
  assert.equal(badTime.text, snapshot);
  const badRepeat = reminders.remindCommand(`/remind edit ${id} repeat nope`, { text: journal, now: NOW });
  assert.match(badRepeat.reply, /five cron fields/);
  assert.equal(badRepeat.text, snapshot);
  const listed = reminders.remindCommand("/reminders", { text: journal, now: NOW });
  assert.match(listed.reply, /call dad/);
});
