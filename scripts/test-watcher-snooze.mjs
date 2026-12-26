#!/usr/bin/env node
/* R-516 (pass 85): watcher snooze. A snooze is an append-only line that holds
   every wake path until its end. Schedule slots before the end are skipped,
   not caught up; event wakes during the snooze are not queued. The CLI is run
   as a real subprocess. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as watchLib from "../packages/avante-engine-sdk/src/watchers.js";
import { manilaMinute, nextCronSlot } from "../packages/avante-engine-sdk/src/reminders.js";

const {
  addWatcher, appEventWatches, checkWatches, describeWatcher, dueScheduleWatches,
  finishedWatches, isLiveWatch, markWatched, nextWatchFire, pauseWatcher, snoozeWatcher,
  stopWatcher, watcherState,
} = watchLib;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-watch.mjs");
const NOW = Date.parse("2026-12-26T10:00:00+08:00");
const HOLD = Date.parse("2026-12-26T12:00:00+08:00");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test("R-516 snoozeWatcher appends one line and refuses missing, stopped, paused or past targets", () => {
  assert.equal(typeof snoozeWatcher, "function", "snoozeWatcher is exported");
  let journal = addWatcher("", { kind: "schedule", spec: "0 * * * *", prompt: "hourly look", now: NOW }).text;
  const original = journal;
  const out = snoozeWatcher(journal, "w-000001", "in 2 hours", NOW);
  assert.equal(out.created, true);
  assert.equal(out.reason, "snoozed");
  assert.equal(out.until, HOLD);
  assert.ok(out.text.startsWith(original), "append-only and the watcher line is untouched");
  assert.equal(out.text.split("\n").filter(Boolean).length, original.split("\n").filter(Boolean).length + 1);
  const line = JSON.parse(out.text.trim().split("\n").at(-1));
  assert.deepEqual({ kind: line.kind, id: line.id, until: line.until }, { kind: "snooze", id: "w-000001", until: HOLD });
  const state = watcherState(out.text)[0];
  assert.equal(state.snoozedUntil, HOLD);
  assert.equal(isLiveWatch(state, HOLD - 1), false);
  assert.equal(isLiveWatch(state, HOLD), true);
  assert.match(describeWatcher(state, NOW), /snoozed until 2026-12-26 12:00 Manila/);
  assert.match(describeWatcher(state, HOLD), /repeating/);
  assert.ok(!out.text.endsWith("stop\n") && state.cancelled === false && state.paused === false);

  const missing = snoozeWatcher(journal, "w-999999", HOLD, NOW);
  assert.deepEqual([missing.created, missing.reason, missing.text], [false, "no such watcher", journal]);
  const stopped = stopWatcher(journal, "w-000001", NOW).text;
  const stoppedOut = snoozeWatcher(stopped, "w-000001", HOLD, NOW);
  assert.deepEqual([stoppedOut.created, stoppedOut.reason, stoppedOut.text], [false, "stopped", stopped]);
  const paused = pauseWatcher(journal, "w-000001", NOW).text;
  const pausedOut = snoozeWatcher(paused, "w-000001", HOLD, NOW);
  assert.deepEqual([pausedOut.created, pausedOut.reason, pausedOut.text], [false, "paused", paused]);
  assert.throws(() => snoozeWatcher(journal, "w-000001", "2026-12-26T09:00:00+08:00", NOW), /future/);
  assert.throws(() => snoozeWatcher(journal, "w-000001", "2026-12-26T10:00:00+08:00", NOW), /future/);
  assert.throws(() => snoozeWatcher(journal, "w-000001", "not a time", NOW), /needs a time/);
  assert.equal(JSON.stringify(watcherState(out.text)), JSON.stringify(watcherState(out.text)));
});

test("R-516 property: every wake path stays quiet before the snooze and resumes after it", () => {
  assert.equal(typeof snoozeWatcher, "function", "snoozeWatcher is exported");
  let journal = addWatcher("", { kind: "schedule", spec: "0 * * * *", prompt: "hourly", now: NOW }).text;
  journal = addWatcher(journal, { kind: "order", spec: "101", prompt: "order", now: NOW }).text;
  journal = addWatcher(journal, { kind: "job", spec: "job-9", prompt: "job", now: NOW }).text;
  journal = addWatcher(journal, { kind: "command", spec: "echo ok", prompt: "command", now: NOW }).text;
  journal = addWatcher(journal, { kind: "app", spec: "gmail:new-email", prompt: "mail", now: NOW }).text;
  assert.equal(dueScheduleWatches(journal, NOW + 5 * 60000).length, 1, "schedule is due before snooze");
  const beforeOrder = finishedWatches(journal, { orderId: "101", exitCode: 0, tail: "done", now: NOW + 5 * 60000 });
  assert.ok(beforeOrder.some((wake) => wake.id === "w-000002"), "order watcher is due before snooze");
  assert.ok(beforeOrder.some((wake) => wake.id === "w-000004"), "command watcher wakes on an order end before snooze");
  assert.equal(appEventWatches(journal, { app: "gmail", event: "new-email", id: "m-1" }, NOW + 5 * 60000).length, 1);

  for (const id of ["w-000001", "w-000002", "w-000003", "w-000004", "w-000005"]) {
    journal = snoozeWatcher(journal, id, HOLD, NOW).text;
  }
  assert.deepEqual(checkWatches(journal), []);
  for (const now of [NOW + 5 * 60000, HOLD - 60000, HOLD - 1]) {
    assert.equal(dueScheduleWatches(journal, now).length, 0, `schedule quiet at ${now}`);
    assert.equal(finishedWatches(journal, { orderId: "101", exitCode: 0, tail: "done", now }).length, 0, `order quiet at ${now}`);
    assert.equal(finishedWatches(journal, { jobId: "job-9", status: "finished", exitCode: 0, tail: "done", now }).length, 0, `job quiet at ${now}`);
    assert.equal(finishedWatches(journal, { exitCode: 0, tail: "same result", now }).length, 0, `command quiet at ${now}`);
    assert.equal(appEventWatches(journal, { app: "gmail", event: "new-email", id: "m-1" }, now).length, 0, `app quiet at ${now}`);
  }
  const state = watcherState(journal);
  const schedule = state.find((entry) => entry.id === "w-000001");
  assert.equal(nextWatchFire(schedule, NOW), HOLD, "next fire is the first slot at the snooze end");
  assert.equal(nextWatchFire(schedule, HOLD - 1), HOLD);
  const dueAtEnd = dueScheduleWatches(journal, HOLD);
  assert.equal(dueAtEnd.length, 1, "schedule fires at the snooze end");
  assert.equal(dueAtEnd[0].slot, manilaMinute(HOLD));
  assert.equal(nextWatchFire(schedule, HOLD), nextCronSlot("0 * * * *", HOLD + 60000));

  const orderWakes = finishedWatches(journal, { orderId: "101", exitCode: 0, tail: "done", now: HOLD });
  const jobWakes = finishedWatches(journal, { jobId: "job-9", status: "finished", exitCode: 0, tail: "done", now: HOLD });
  const commandWakes = finishedWatches(journal, { exitCode: 0, tail: "same result", now: HOLD });
  const appWakes = appEventWatches(journal, { app: "gmail", event: "new-email", id: "m-1" }, HOLD);
  assert.ok(orderWakes.some((wake) => wake.id === "w-000002"), "order watcher resumes at hold");
  assert.ok(jobWakes.some((wake) => wake.id === "w-000003"), "job watcher resumes at hold");
  assert.ok(commandWakes.some((wake) => wake.id === "w-000004"), "command watcher resumes at hold");
  assert.equal(appWakes.length, 1);
  const unique = new Map();
  for (const wake of [dueAtEnd[0], ...orderWakes, ...jobWakes, ...commandWakes, ...appWakes]) unique.set(`${wake.id}|${wake.slot}`, wake);
  let fired = journal;
  for (const wake of unique.values()) fired = markWatched(fired, wake, HOLD).text;
  assert.equal(dueScheduleWatches(fired, HOLD + 5 * 60000).length, 0, "same slot is not fired twice");
  assert.equal(finishedWatches(fired, { orderId: "101", exitCode: 0, tail: "done", now: HOLD + 5 * 60000 }).length, 0);
  assert.equal(appEventWatches(fired, { app: "gmail", event: "new-email", id: "m-1" }, HOLD + 5 * 60000).length, 0);
  assert.deepEqual(checkWatches(fired), []);
});

test("R-516 property: seeded schedules never fire a slot before the snooze end", () => {
  const rng = seeded(516);
  const specs = ["0 * * * *", "*/15 * * * *", "30 7 * * *", "0 8 * * 1-5"];
  for (let i = 0; i < 30; i += 1) {
    const base = NOW + Math.floor(rng() * 6) * 3600000;
    const holdMin = 1 + Math.floor(rng() * 240);
    const hold = base + holdMin * 60000;
    const spec = specs[Math.floor(rng() * specs.length)];
    let journal = addWatcher("", { kind: "schedule", spec, prompt: "generated", now: base }).text;
    journal = snoozeWatcher(journal, "w-000001", hold, base).text;
    assert.deepEqual(checkWatches(journal), []);
    const watcher = watcherState(journal)[0];
    const next = nextWatchFire(watcher, base + Math.floor(rng() * Math.max(1, holdMin - 1)) * 60000);
    assert.ok(next === 0 || next >= hold, `next fire ${next} is not before hold ${hold}`);
    for (let k = 0; k < 8; k += 1) {
      const probe = base + Math.floor(rng() * holdMin) * 60000;
      if (probe >= hold) continue;
      assert.equal(isLiveWatch(watcher, probe), false);
      assert.equal(dueScheduleWatches(journal, probe).length, 0, `no wake before hold at ${probe}`);
      assert.equal(finishedWatches(journal, { orderId: "101", exitCode: 0, tail: "x", now: probe }).length, 0);
    }
    const after = hold + Math.floor(rng() * 180) * 60000;
    for (const wake of dueScheduleWatches(journal, after, { lookBackDays: 2 })) {
      assert.ok(wake.at >= hold, `slot ${wake.at} is not before hold ${hold}`);
      assert.ok(wake.slot >= manilaMinute(hold));
    }
  }
});

test("R-516 real CLI snooze: --list, --due, --check and refused bad input", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-watch-snooze-"));
  try {
    mkdirSync(join(root, "memory"), { recursive: true });
    const file = join(root, "memory", "watchers.jsonl");
    const initial = addWatcher("", { kind: "schedule", spec: "0 * * * *", prompt: "hourly look", now: NOW }).text;
    writeFileSync(file, initial);
    const run = (args) => spawnSync(process.execPath, [CLI, ...args, "--file", file], { encoding: "utf8" });

    const snoozeRun = run(["--snooze", "w-000001", "--until", "in 2 hours", "--now", "2026-12-26T10:00:00+08:00"]);
    assert.equal(snoozeRun.status, 0, snoozeRun.stderr);
    assert.match(snoozeRun.stdout, /w-000001 is snoozed until 2026-12-26 12:00 Manila/);
    const snoozed = readFileSync(file, "utf8");
    assert.ok(snoozed.startsWith(initial), "CLI appends, never rewrites");
    assert.equal(JSON.parse(snoozed.trim().split("\n").at(-1)).kind, "snooze");

    const listRun = run(["--list", "--now", "2026-12-26T10:30:00+08:00"]);
    assert.equal(listRun.status, 0, listRun.stderr);
    assert.match(listRun.stdout, /snoozed until 2026-12-26 12:00 Manila/);
    assert.match(listRun.stdout, /next 2026-12-26 12:00 Manila/);

    const before = run(["--due", "--now", "2026-12-26T11:59:00+08:00"]);
    assert.equal(before.status, 0, before.stderr);
    assert.equal(before.stdout.trim(), "", "no wake before the snooze end");
    assert.match(before.stderr, /0 schedule wake\(s\)/);
    assert.equal(readFileSync(file, "utf8"), snoozed, "quiet due writes nothing");

    const atEnd = run(["--due", "--now", "2026-12-26T12:00:00+08:00"]);
    assert.equal(atEnd.status, 0, atEnd.stderr);
    const wake = JSON.parse(atEnd.stdout.trim());
    assert.equal(wake.id, "w-000001");
    assert.equal(wake.slot, "2026-12-26T12:00+08:00");
    const afterFire = readFileSync(file, "utf8");
    const again = run(["--due", "--now", "2026-12-26T12:00:00+08:00"]);
    assert.equal(again.status, 0, again.stderr);
    assert.equal(again.stdout.trim(), "", "second due at the same slot is quiet");
    assert.equal(readFileSync(file, "utf8"), afterFire);

    const checkRun = run(["--check"]);
    assert.equal(checkRun.status, 0, checkRun.stderr);
    assert.match(checkRun.stdout, /well-formed/);

    const snapshot = readFileSync(file, "utf8");
    const past = run(["--snooze", "w-000001", "--until", "2026-12-26T09:00:00+08:00", "--now", "2026-12-26T10:00:00+08:00"]);
    assert.equal(past.status, 1);
    assert.match(past.stderr, /future/);
    assert.equal(readFileSync(file, "utf8"), snapshot);
    const badTime = run(["--snooze", "w-000001", "--until", "not a time", "--now", "2026-12-26T10:00:00+08:00"]);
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
});
