#!/usr/bin/env node
/* R-520 (pass 88): watcher list filters. `ava-watch --list` can show only one
   lifecycle status and/or one watcher kind, with a count summary. The shared
   pure helpers classify and filter without changing the journal. The CLI is
   run as a real subprocess. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  WATCH_KINDS,
  WATCHER_STATUSES,
  addWatcher,
  filterWatchers,
  pauseWatcher,
  snoozeWatcher,
  stopWatcher,
  watcherState,
  watcherStatus,
} from "../packages/avante-engine-sdk/src/watchers.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-watch.mjs");
const NOW_TEXT = "2026-12-26T10:30:00+08:00";
const NOW = Date.parse(NOW_TEXT);
const HOLD = Date.parse("2026-12-26T12:00:00+08:00");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function sampleJournal() {
  let journal = "";
  const add = (kind, spec, prompt, extra = {}) => {
    const out = addWatcher(journal, { kind, spec, prompt, now: NOW, ...extra });
    journal = out.text;
    return out.id;
  };
  const ids = {
    activeSchedule: add("schedule", "0 * * * *", "active schedule"),
    onceCommand: add("command", "true", "once command", { once: true }),
    order: add("order", "101", "watch order"),
    app: add("app", "gmail:new-email", "watch mail"),
    pausedSchedule: add("schedule", "30 9 * * *", "paused schedule"),
    snoozedSchedule: add("schedule", "0 12 * * *", "snoozed schedule"),
    stoppedCommand: add("command", "false", "stopped command"),
  };
  journal = pauseWatcher(journal, ids.pausedSchedule, NOW).text;
  journal = snoozeWatcher(journal, ids.snoozedSchedule, HOLD, NOW).text;
  journal = stopWatcher(journal, ids.stoppedCommand, NOW).text;
  return { journal, ids };
}

test("R-520 watcherStatus classifies every lifecycle state and filterWatchers filters by status and kind without mutation", () => {
  assert.deepEqual([...WATCHER_STATUSES], ["active", "paused", "snoozed", "stopped"]);
  const { journal, ids } = sampleJournal();
  const state = watcherState(journal);
  const byId = Object.fromEntries(Object.entries(ids).map(([name, id]) => [id, state.find((entry) => entry.id === id)]));
  assert.deepEqual(
    state.map((watcher) => watcherStatus(watcher, NOW)),
    ["active", "active", "active", "active", "paused", "snoozed", "stopped"],
    "status order follows the saved watcher order",
  );
  assert.equal(watcherStatus(byId[ids.onceCommand], NOW), "active", "an unfired once watcher is active");
  assert.equal(watcherStatus(byId[ids.snoozedSchedule], HOLD - 1), "snoozed", "one millisecond before until is snoozed");
  assert.equal(watcherStatus(byId[ids.snoozedSchedule], HOLD), "active", "at until the snooze is over");
  assert.equal(watcherStatus({ ...byId[ids.snoozedSchedule], paused: true }, NOW), "paused", "paused wins over snoozed");
  assert.equal(watcherStatus({ ...byId[ids.stoppedCommand], paused: true, snoozedUntil: HOLD }, NOW), "stopped", "stopped wins over all");

  const snapshot = JSON.stringify(state);
  assert.deepEqual(filterWatchers(state, { status: "active", now: NOW }).map((watcher) => watcher.id), [
    ids.activeSchedule, ids.onceCommand, ids.order, ids.app,
  ]);
  assert.deepEqual(filterWatchers(state, { status: "paused", now: NOW }).map((watcher) => watcher.id), [ids.pausedSchedule]);
  assert.deepEqual(filterWatchers(state, { status: "snoozed", now: NOW }).map((watcher) => watcher.id), [ids.snoozedSchedule]);
  assert.deepEqual(filterWatchers(state, { status: "stopped", now: NOW }).map((watcher) => watcher.id), [ids.stoppedCommand]);
  assert.deepEqual(filterWatchers(state, { kind: "schedule", now: NOW }).map((watcher) => watcher.id), [
    ids.activeSchedule, ids.pausedSchedule, ids.snoozedSchedule,
  ]);
  assert.deepEqual(filterWatchers(state, { kind: "command", status: "active", now: NOW }).map((watcher) => watcher.id), [ids.onceCommand]);
  assert.deepEqual(filterWatchers(state, { kind: "schedule", status: "snoozed", now: NOW }).map((watcher) => watcher.id), [ids.snoozedSchedule]);
  assert.deepEqual(filterWatchers(state, { status: "stopped", kind: "schedule", now: NOW }), []);
  assert.deepEqual(filterWatchers(state, { now: NOW }).map((watcher) => watcher.id), state.map((watcher) => watcher.id));
  assert.throws(() => filterWatchers(state, { status: "sleeping" }), /status must be active, paused, snoozed or stopped/);
  assert.throws(() => filterWatchers(state, { kind: "cron" }), /kind must be order, schedule, command, app or job/);
  assert.equal(JSON.stringify(state), snapshot, "filtering never mutates watcher objects");
});

test("R-520 property: every seeded watcher has one status, status filters partition the list, and status/kind filters match the independent oracle in saved order", () => {
  const rng = seeded(520);
  let journal = "";
  const expected = [];
  for (let i = 0; i < 40; i += 1) {
    const kind = WATCH_KINDS[Math.floor(rng() * WATCH_KINDS.length)];
    const spec = kind === "schedule" ? "0 * * * *" : kind === "order" ? String(i + 1) : kind === "job" ? `job-${i + 1}` : kind === "app" ? "gmail:new-email" : "true";
    const added = addWatcher(journal, { kind, spec, prompt: `watcher ${i}`, once: rng() < 0.25, now: NOW });
    journal = added.text;
    const wanted = WATCHER_STATUSES[Math.floor(rng() * WATCHER_STATUSES.length)];
    if (wanted === "paused") journal = pauseWatcher(journal, added.id, NOW).text;
    if (wanted === "snoozed") journal = snoozeWatcher(journal, added.id, HOLD, NOW).text;
    if (wanted === "stopped") {
      if (rng() < 0.5) journal = pauseWatcher(journal, added.id, NOW).text;
      journal = stopWatcher(journal, added.id, NOW).text;
    }
    expected.push({ id: added.id, kind, status: wanted });
  }
  const state = watcherState(journal);
  const snapshot = JSON.stringify(state);
  assert.equal(state.length, 40);
  assert.equal(JSON.stringify(state.map((watcher) => watcher.id)), JSON.stringify(expected.map((entry) => entry.id)), "saved order is kept");
  for (const entry of expected) {
    const watcher = state.find((item) => item.id === entry.id);
    assert.equal(watcherStatus(watcher, NOW), entry.status, `status for ${entry.id}`);
  }
  for (const status of WATCHER_STATUSES) {
    const got = filterWatchers(state, { status, now: NOW }).map((watcher) => watcher.id);
    const want = expected.filter((entry) => entry.status === status).map((entry) => entry.id);
    assert.deepEqual(got, want, `status ${status}`);
    assert.equal(new Set(got).size, got.length, `no duplicate ids for status ${status}`);
  }
  const partition = WATCHER_STATUSES.flatMap((status) => filterWatchers(state, { status, now: NOW }).map((watcher) => watcher.id));
  assert.equal(partition.length, state.length, "statuses partition all watchers");
  assert.equal(new Set(partition).size, state.length, "each watcher appears once across statuses");
  for (const kind of WATCH_KINDS) {
    const got = filterWatchers(state, { kind, now: NOW }).map((watcher) => watcher.id);
    const want = expected.filter((entry) => entry.kind === kind).map((entry) => entry.id);
    assert.deepEqual(got, want, `kind ${kind}`);
  }
  for (const status of WATCHER_STATUSES) {
    for (const kind of WATCH_KINDS) {
      const got = filterWatchers(state, { status, kind, now: NOW }).map((watcher) => watcher.id);
      const want = expected.filter((entry) => entry.status === status && entry.kind === kind).map((entry) => entry.id);
      assert.deepEqual(got, want, `combined ${status}/${kind}`);
    }
  }
  assert.equal(JSON.stringify(state), snapshot, "property filtering never mutates watcher state");
});

test("R-520 real CLI --list filter: exact subsets, count summary, unchanged plain list, invalid filter exit 2 and no journal write", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-watch-list-filter-"));
  try {
    mkdirSync(join(root, "memory"), { recursive: true });
    const file = join(root, "memory", "watchers.jsonl");
    const { journal, ids } = sampleJournal();
    writeFileSync(file, journal);
    const run = (args) => spawnSync(process.execPath, [CLI, ...args, "--file", file], { encoding: "utf8" });
    const allIds = Object.values(ids);

    const plain = run(["--list", "--now", NOW_TEXT]);
    assert.equal(plain.status, 0, plain.stderr);
    const plainLines = plain.stdout.trim().split("\n");
    assert.equal(plainLines.length, 7, "plain --list prints only the seven watcher lines");
    for (const id of allIds) assert.ok(plain.stdout.includes(id), `plain list includes ${id}`);
    assert.ok(!plain.stdout.includes("watcher(s) match"), "plain list has no filter summary");
    assert.equal(readFileSync(file, "utf8"), journal, "plain list does not write the journal");

    const active = run(["--list", "--status", "active", "--now", NOW_TEXT]);
    assert.equal(active.status, 0, active.stderr);
    for (const id of [ids.activeSchedule, ids.onceCommand, ids.order, ids.app]) assert.ok(active.stdout.includes(id), `active includes ${id}`);
    for (const id of [ids.pausedSchedule, ids.snoozedSchedule, ids.stoppedCommand]) assert.ok(!active.stdout.includes(id), `active excludes ${id}`);
    assert.equal(active.stdout.trimEnd().split("\n").at(-1), "4 of 7 watcher(s) match status active.");

    const snoozed = run(["--list", "--status", "snoozed", "--now", NOW_TEXT]);
    assert.equal(snoozed.status, 0, snoozed.stderr);
    assert.ok(snoozed.stdout.includes(ids.snoozedSchedule));
    assert.ok(!snoozed.stdout.includes(ids.activeSchedule));
    assert.match(snoozed.stdout, /snoozed until 2026-12-26 12:00 Manila/);
    assert.match(snoozed.stdout, /next 2026-12-26 12:00 Manila/);
    assert.equal(snoozed.stdout.trimEnd().split("\n").at(-1), "1 of 7 watcher(s) match status snoozed.");

    const combined = run(["--list", "--kind", "schedule", "--status", "paused", "--now", NOW_TEXT]);
    assert.equal(combined.status, 0, combined.stderr);
    assert.ok(combined.stdout.includes(ids.pausedSchedule));
    assert.ok(!combined.stdout.includes(ids.snoozedSchedule));
    assert.ok(!combined.stdout.includes(ids.activeSchedule));
    assert.equal(combined.stdout.trimEnd().split("\n").at(-1), "1 of 7 watcher(s) match kind schedule and status paused.");

    const none = run(["--list", "--kind", "app", "--status", "stopped", "--now", NOW_TEXT]);
    assert.equal(none.status, 0, none.stderr);
    assert.equal(none.stdout.trim(), "0 of 7 watcher(s) match kind app and status stopped.");

    const snapshot = readFileSync(file, "utf8");
    const badStatus = run(["--list", "--status", "sleeping", "--now", NOW_TEXT]);
    assert.equal(badStatus.status, 2);
    assert.match(badStatus.stderr, /status must be active, paused, snoozed or stopped/);
    assert.equal(readFileSync(file, "utf8"), snapshot);
    const badKind = run(["--list", "--kind", "cron", "--now", NOW_TEXT]);
    assert.equal(badKind.status, 2);
    assert.match(badKind.stderr, /kind must be order, schedule, command, app or job/);
    assert.equal(readFileSync(file, "utf8"), snapshot);

    writeFileSync(file, "");
    const empty = run(["--list", "--status", "active"]);
    assert.equal(empty.status, 0, empty.stderr);
    assert.equal(empty.stdout.trim(), "no watchers yet");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
