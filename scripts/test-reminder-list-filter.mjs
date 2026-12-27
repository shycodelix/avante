#!/usr/bin/env node
/* R-547 (pass 73): reminder list filters. `ava-remind --list --status` and
   Telegram `/reminders <status>` show one lifecycle class (active, snoozed,
   done, cancelled). The pure helpers classify and filter without changing the
   journal. The CLI runs as a real subprocess. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

function sampleJournal() {
  let journal = "";
  const ids = {};
  const add = (name, when, extra = {}) => {
    const out = reminders.addReminder(journal, { text: name, when, now: NOW, ...extra });
    journal = out.text;
    ids[name] = out.id;
    return out.id;
  };
  add("activeOnce", "2026-12-26 15:00");
  add("activeRepeat", "2026-12-26 09:00", { repeat: "0 9 * * *" });
  const snoozedOnce = add("snoozedOnce", "2026-12-26 11:30");
  journal = reminders.snoozeReminder(journal, snoozedOnce, HOLD, NOW).text;
  const snoozedRepeat = add("snoozedRepeat", "2026-12-26 09:00", { repeat: "0 13 * * *" });
  journal = reminders.snoozeReminder(journal, snoozedRepeat, HOLD, NOW).text;
  const done = add("doneOnce", "2026-12-26 10:00");
  journal = reminders.markFired(journal, done, reminders.manilaMinute(DONE_AT), NOW).text;
  const cancelled = add("cancelledOnce", "2026-12-26 16:00");
  journal = reminders.cancelReminder(journal, cancelled, NOW).text;
  return { journal, ids };
}

test("R-547 reminderStatus/reminder filter classify every lifecycle state without mutation", () => {
  assert.deepEqual([...reminders.REMINDER_STATUSES], ["active", "snoozed", "done", "cancelled"]);
  assert.equal(typeof reminders.reminderStatus, "function", "reminderStatus is exported");
  assert.equal(typeof reminders.filterReminders, "function", "filterReminders is exported");
  const { journal, ids } = sampleJournal();
  const state = reminders.reminderState(journal);
  const byId = Object.fromEntries(Object.entries(ids).map(([name, id]) => [name, state.find((entry) => entry.id === id)]));
  assert.deepEqual(
    state.map((reminder) => reminders.reminderStatus(reminder, NOW)),
    ["active", "active", "snoozed", "snoozed", "done", "cancelled"],
    "status order follows the saved reminder order",
  );
  assert.equal(reminders.reminderStatus(byId.snoozedOnce, HOLD - 1), "snoozed", "one millisecond before until is snoozed");
  assert.equal(reminders.reminderStatus(byId.snoozedRepeat, HOLD), "active", "a repeating snooze is active at its end");
  assert.equal(reminders.reminderStatus(byId.snoozedOnce, HOLD), "done", "a one-off whose slot has passed is done");
  assert.equal(reminders.reminderStatus({ ...byId.cancelledOnce, snoozedUntil: HOLD }, NOW), "cancelled", "cancelled wins over snoozed");
  assert.equal(reminders.reminderStatus(byId.doneOnce, NOW), "done");

  const snapshot = JSON.stringify(state);
  const idsOf = (status) => reminders.filterReminders(state, { status, now: NOW }).map((reminder) => reminder.id);
  assert.deepEqual(idsOf("active"), [ids.activeOnce, ids.activeRepeat]);
  assert.deepEqual(idsOf("snoozed"), [ids.snoozedOnce, ids.snoozedRepeat]);
  assert.deepEqual(idsOf("done"), [ids.doneOnce]);
  assert.deepEqual(idsOf("cancelled"), [ids.cancelledOnce]);
  assert.deepEqual(idsOf(""), state.map((reminder) => reminder.id), "no status keeps every reminder in order");
  assert.throws(() => reminders.filterReminders(state, { status: "sleeping", now: NOW }), /status must be active, snoozed, done or cancelled/);
  assert.equal(JSON.stringify(state), snapshot, "filtering never mutates reminder objects");
});

test("R-547 property: seeded reminders have one status, filters partition the list, and each subset matches the oracle in saved order", () => {
  const rng = seeded(547);
  let journal = "";
  const expected = [];
  const choices = ["active", "snoozed", "done", "cancelled"];
  for (let i = 0; i < 40; i += 1) {
    const status = choices[Math.floor(rng() * choices.length)];
    const repeat = rng() < 0.35 ? "0 9 * * *" : "none";
    let added;
    if (status === "active") {
      added = reminders.addReminder(journal, { text: `reminder ${i}`, when: "2026-12-26 15:00", repeat, now: NOW });
      journal = added.text;
    } else if (status === "snoozed") {
      added = reminders.addReminder(journal, { text: `reminder ${i}`, when: "2026-12-26 11:30", repeat, now: NOW });
      journal = added.text;
      journal = reminders.snoozeReminder(journal, added.id, HOLD, NOW).text;
    } else if (status === "done") {
      added = reminders.addReminder(journal, { text: `reminder ${i}`, when: "2026-12-26 10:00", repeat: "none", now: NOW });
      journal = added.text;
      journal = reminders.markFired(journal, added.id, reminders.manilaMinute(DONE_AT), NOW).text;
    } else {
      added = reminders.addReminder(journal, { text: `reminder ${i}`, when: "2026-12-26 16:00", repeat: "none", now: NOW });
      journal = added.text;
      journal = reminders.cancelReminder(journal, added.id, NOW).text;
    }
    expected.push({ id: added.id, status });
  }
  const state = reminders.reminderState(journal);
  const snapshot = JSON.stringify(state);
  assert.equal(state.length, 40);
  assert.deepEqual(state.map((reminder) => reminder.id), expected.map((entry) => entry.id), "saved order is kept");
  for (const entry of expected) {
    const reminder = state.find((item) => item.id === entry.id);
    assert.equal(reminders.reminderStatus(reminder, NOW), entry.status, `status for ${entry.id}`);
  }
  for (const status of reminders.REMINDER_STATUSES) {
    const got = reminders.filterReminders(state, { status, now: NOW }).map((reminder) => reminder.id);
    const want = expected.filter((entry) => entry.status === status).map((entry) => entry.id);
    assert.deepEqual(got, want, `status ${status}`);
    assert.equal(new Set(got).size, got.length, `no duplicate ids for status ${status}`);
  }
  const partition = reminders.REMINDER_STATUSES.flatMap((status) => reminders.filterReminders(state, { status, now: NOW }).map((reminder) => reminder.id));
  assert.equal(partition.length, state.length, "statuses partition all reminders");
  assert.equal(new Set(partition).size, state.length, "each reminder appears once across statuses");
  assert.equal(JSON.stringify(state), snapshot, "property filtering never mutates reminder state");
});

test("R-547 Telegram /reminders status filters the reply and rejects an unknown status without changing the journal", () => {
  const { journal, ids } = sampleJournal();
  const snapshot = journal;
  const plain = reminders.remindCommand("/reminders", { text: journal, now: NOW });
  assert.match(plain.reply, /^6 reminder\(s\), Manila time:/);
  for (const id of Object.values(ids)) assert.ok(plain.reply.includes(id), `plain list includes ${id}`);
  assert.equal(plain.text, snapshot);

  const snoozed = reminders.remindCommand("/reminders snoozed", { text: journal, now: NOW });
  assert.match(snoozed.reply, /^2 of 6 reminder\(s\) match status snoozed, Manila time:/);
  assert.ok(snoozed.reply.includes(ids.snoozedOnce));
  assert.ok(snoozed.reply.includes(ids.snoozedRepeat));
  assert.ok(!snoozed.reply.includes(ids.activeOnce));
  assert.match(snoozed.reply, /snoozed until 2026-12-26 12:00 Manila/);
  assert.equal(snoozed.text, snapshot);

  const done = reminders.remindCommand("/reminders done", { text: journal, now: NOW });
  assert.match(done.reply, /^1 of 6 reminder\(s\) match status done, Manila time:/);
  assert.ok(done.reply.includes(ids.doneOnce));
  assert.ok(!done.reply.includes(ids.cancelledOnce));

  const cancelled = reminders.remindCommand("/reminders cancelled", { text: journal, now: NOW });
  assert.match(cancelled.reply, /^1 of 6 reminder\(s\) match status cancelled, Manila time:/);
  assert.ok(cancelled.reply.includes(ids.cancelledOnce));

  const bad = reminders.remindCommand("/reminders sleeping", { text: journal, now: NOW });
  assert.match(bad.reply, /Say \/reminders or \/reminders active\|snoozed\|done\|cancelled/);
  assert.equal(bad.text, snapshot, "bad status leaves the journal unchanged");
  const empty = reminders.remindCommand("/reminders active", { text: "", now: NOW });
  assert.match(empty.reply, /No reminders yet/);
});

test("R-547 real CLI --list --status: exact subsets, count summary, unchanged plain list, invalid filter exit 2 and no journal write", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-remind-list-filter-"));
  try {
    mkdirSync(join(root, "memory"), { recursive: true });
    const file = join(root, "memory", "reminders.jsonl");
    const { journal, ids } = sampleJournal();
    writeFileSync(file, journal);
    const run = (args) => spawnSync(process.execPath, [CLI, ...args, "--file", file], { encoding: "utf8" });

    const plain = run(["--list", "--now", NOW_TEXT]);
    assert.equal(plain.status, 0, plain.stderr);
    const plainLines = plain.stdout.trim().split("\n");
    assert.equal(plainLines.length, 6, "plain --list prints only the six reminder lines");
    for (const id of Object.values(ids)) assert.ok(plain.stdout.includes(id), `plain list includes ${id}`);
    assert.ok(!plain.stdout.includes("reminder(s) match"), "plain list has no filter summary");
    assert.equal(readFileSync(file, "utf8"), journal, "plain list does not write the journal");

    const active = run(["--list", "--status", "active", "--now", NOW_TEXT]);
    assert.equal(active.status, 0, active.stderr);
    for (const id of [ids.activeOnce, ids.activeRepeat]) assert.ok(active.stdout.includes(id), `active includes ${id}`);
    for (const id of [ids.snoozedOnce, ids.snoozedRepeat, ids.doneOnce, ids.cancelledOnce]) assert.ok(!active.stdout.includes(id), `active excludes ${id}`);
    assert.equal(active.stdout.trimEnd().split("\n").at(-1), "2 of 6 reminder(s) match status active.");

    const snoozed = run(["--list", "--status", "snoozed", "--now", NOW_TEXT]);
    assert.equal(snoozed.status, 0, snoozed.stderr);
    assert.ok(snoozed.stdout.includes(ids.snoozedOnce));
    assert.ok(snoozed.stdout.includes(ids.snoozedRepeat));
    assert.ok(!snoozed.stdout.includes(ids.activeOnce));
    assert.match(snoozed.stdout, /snoozed until 2026-12-26 12:00 Manila/);
    assert.equal(snoozed.stdout.trimEnd().split("\n").at(-1), "2 of 6 reminder(s) match status snoozed.");

    const done = run(["--list", "--status", "done", "--now", NOW_TEXT]);
    assert.equal(done.status, 0, done.stderr);
    assert.ok(done.stdout.includes(ids.doneOnce));
    assert.ok(!done.stdout.includes(ids.cancelledOnce));
    assert.equal(done.stdout.trimEnd().split("\n").at(-1), "1 of 6 reminder(s) match status done.");

    const cancelled = run(["--list", "--status", "cancelled", "--now", NOW_TEXT]);
    assert.equal(cancelled.status, 0, cancelled.stderr);
    assert.ok(cancelled.stdout.includes(ids.cancelledOnce));
    assert.ok(!cancelled.stdout.includes(ids.activeOnce));
    assert.equal(cancelled.stdout.trimEnd().split("\n").at(-1), "1 of 6 reminder(s) match status cancelled.");

    const snapshot = readFileSync(file, "utf8");
    const badStatus = run(["--list", "--status", "sleeping", "--now", NOW_TEXT]);
    assert.equal(badStatus.status, 2);
    assert.match(badStatus.stderr, /status must be active, snoozed, done or cancelled/);
    assert.equal(readFileSync(file, "utf8"), snapshot);

    const missing = run(["--list", "--status", "--now", NOW_TEXT]);
    assert.equal(missing.status, 2);
    assert.match(missing.stderr, /status must be active, snoozed, done or cancelled/);
    assert.equal(readFileSync(file, "utf8"), snapshot);

    writeFileSync(file, "");
    const empty = run(["--list", "--status", "active"]);
    assert.equal(empty.status, 0, empty.stderr);
    assert.equal(empty.stdout.trim(), "no reminders yet");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
