import test from "node:test";
import assert from "node:assert/strict";

import {
  addWatcher,
  describeWatcher,
  markWatched,
  watcherState,
} from "../packages/avante-engine-sdk/src/watchers.js";

const NOW = Date.parse("2026-12-26T12:00:00+08:00");

function addCommand(prompt, now = NOW) {
  return addWatcher("", { kind: "command", spec: "echo ok", prompt, now }).text;
}

function fire(journal, detail, now = NOW) {
  const watcher = watcherState(journal)[0];
  return markWatched(journal, { watcher, slot: `exit:0:${journal.length}`, detail, now }).text;
}

test("R-523 watcherState keeps the last fire day, slot and detail and describeWatcher shows it", () => {
  let journal = addCommand("report the command tail");
  journal = fire(journal, "exit 0", NOW);
  journal = fire(journal, "exit 0 — run 2", NOW + 60000);
  const state = watcherState(journal)[0];
  assert.deepEqual(state.lastFire, {
    slot: state.fired[1],
    detail: "exit 0 — run 2",
    day: "2026-12-26",
  });
  assert.equal(state.fired.length, 2, "the slot list still has every fire in order");
  const line = describeWatcher(state, NOW + 60000);
  assert.match(line, /2 fire\(s\) · last 2026-12-26 — exit 0 — run 2 · report the command tail$/);
  assert.equal(line.includes("\n"), false);
});

test("R-523 a watcher with no fire has lastFire null and no last segment in its list line", () => {
  const journal = addCommand("never fired yet");
  const state = watcherState(journal)[0];
  assert.equal(state.lastFire, null);
  assert.deepEqual(state.fired, []);
  assert.equal(describeWatcher(state, NOW).includes(" · last "), false);
  const oldShape = { ...state, lastFire: undefined };
  assert.equal(describeWatcher(oldShape, NOW).includes(" · last "), false, "a caller without lastFire still works");
  assert.match(describeWatcher(oldShape, NOW), /never fired yet$/);
});

test("R-523 every watcher shows its own latest fire and long details stay one short line", () => {
  let journal = addCommand("first watcher");
  const second = addWatcher(journal, { kind: "schedule", spec: "0 8 * * *", prompt: "second watcher", now: NOW }).text;
  journal = second;
  const third = addWatcher(journal, { kind: "order", spec: "101", prompt: "third watcher", now: NOW }).text;
  journal = third;
  const [first, secondState, thirdState] = watcherState(journal);
  const longDetail = `line one\nline two ${"x".repeat(120)}`;
  journal = markWatched(journal, { watcher: first, slot: "exit:0:a", detail: "old", now: NOW }).text;
  journal = markWatched(journal, { watcher: first, slot: "exit:0:b", detail: longDetail, now: NOW + 60000 }).text;
  journal = markWatched(journal, { watcher: secondState, slot: "2026-12-26T08:00+08:00", detail: "schedule", now: NOW }).text;
  const states = watcherState(journal);
  assert.equal(states[0].lastFire.slot, "exit:0:b");
  assert.equal(states[0].lastFire.detail, longDetail, "state keeps the full detail");
  assert.equal(states[1].lastFire.slot, "2026-12-26T08:00+08:00");
  assert.equal(states[1].lastFire.detail, "schedule");
  assert.equal(states[2].lastFire, null, "a watcher with no fire never borrows another watcher's");
  const listed = describeWatcher(states[0], NOW + 60000);
  const tail = listed.split(" · last ")[1];
  assert.ok(tail, "the last fire is visible in the list line");
  assert.equal(tail.includes("\n"), false, "the list row stays one line");
  assert.ok(tail.split(" · ")[0].length <= 120, "the detail is cut short for the list");
  assert.match(listed, /first watcher$/);
  assert.match(describeWatcher(states[2], NOW), /0 fire\(s\) · third watcher$/);
});
