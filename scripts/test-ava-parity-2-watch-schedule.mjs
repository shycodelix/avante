#!/usr/bin/env node
/* Part 2 properties: a reminder wakes with the prompt written when it was set
   and says when it fires next; a schedule says its next Manila slot; a job
   watcher wakes on finished/failed/stopped/asking; an app watcher honours its
   narrow settings, fires once per event and can be paused or retuned. */

import { test } from "node:test";
import assert from "node:assert/strict";

import { addReminder, dueReminders, markFired, nextFire, reminderWakeText } from "../packages/avante-engine-sdk/src/reminders.js";
import {
  addWatcher, appEventWatches, checkWatches, dueScheduleWatches, finishedWatches, markWatched, nextWatchFire,
  pauseWatcher, resumeWatcher, tuneWatcher, wakeText, watcherState,
} from "../packages/avante-engine-sdk/src/watchers.js";
import { manilaStamp } from "../packages/avante-engine-sdk/src/reminders.js";

const NOON = Date.parse("2026-12-16T12:00:00+08:00");

test("a one-off reminder keeps its prompt, says its next fire, and fires once", () => {
  const added = addReminder("", { text: "call mum", prompt: "remind me warmly to call mum", when: "2026-12-16 15:00", now: NOON });
  assert.equal(added.next, Date.parse("2026-12-16T15:00:00+08:00"));
  assert.match(manilaStamp(added.next), /2026-12-16T15:00/);
  const first = dueReminders(added.text, Date.parse("2026-12-16T15:00:30+08:00"));
  assert.equal(first.length, 1);
  assert.equal(first[0].prompt, "remind me warmly to call mum");
  assert.match(reminderWakeText(first[0]), /remind me warmly to call mum/);
  assert.match(reminderWakeText(first[0]), /call mum/);
  const marked = markFired(added.text, first[0].id, first[0].slot, Date.parse("2026-12-16T15:00:30+08:00"));
  assert.equal(dueReminders(marked.text, Date.parse("2026-12-16T15:00:45+08:00")).length, 0);
});

test("a repeating schedule reports the next Manila slot and never fires twice in one minute", () => {
  const added = addReminder("", { text: "check repos", prompt: "look at what moved", when: NOON, repeat: "0 15 * * *", now: NOON });
  assert.equal(added.next, Date.parse("2026-12-16T15:00:00+08:00"));
  const next = nextFire({ ...JSON.parse(added.text.trim()), fired: [], cancelled: false }, NOON);
  assert.equal(next, Date.parse("2026-12-16T15:00:00+08:00"));
  const due = dueReminders(added.text, Date.parse("2026-12-16T15:00:10+08:00"));
  assert.equal(due.length, 1);
  const marked = markFired(added.text, due[0].id, due[0].slot, Date.parse("2026-12-16T15:00:10+08:00"));
  assert.equal(dueReminders(marked.text, Date.parse("2026-12-16T15:00:55+08:00")).length, 0);
});

test("a job watcher wakes on finished, failed, stopped and asking, and names the state", () => {
  let journal = "";
  for (const job of ["j1", "j2", "j3", "j4"]) {
    journal = addWatcher(journal, { kind: "job", spec: job, prompt: `report ${job}`, now: NOON }).text;
  }
  const cases = [
    ["j1", { status: "finished", exitCode: 0, tail: "all green" }],
    ["j2", { status: "failed", exitCode: 2, tail: "boom" }],
    ["j3", { status: "stopped", exitCode: 124, tail: "capped" }],
    ["j4", { status: "asking", exitCode: 0, tail: "Question: which branch?", question: "which branch?" }],
  ];
  let text = journal;
  for (const [jobId, event] of cases) {
    const wakes = finishedWatches(text, { jobId, ...event, now: NOON });
    assert.equal(wakes.length, 1, jobId);
    const wake = wakes[0];
    assert.match(wake.slot, new RegExp(`^job:${jobId}:${event.status}$`));
    const words = wakeText(wake.watcher, wake);
    assert.match(words, new RegExp(`job ${jobId} woke as ${event.status}`));
    if (event.question) assert.match(words, /which branch\?/);
    text = markWatched(text, { ...wake, detail: event.status }, NOON).text;
    assert.equal(finishedWatches(text, { jobId, ...event, now: NOON }).length, 0, "one wake per result");
  }
  assert.deepEqual(checkWatches(text), []);
  journal = addWatcher("", { kind: "schedule", spec: "0 8 * * *", prompt: "say what moved", now: NOON }).text;
  const due = dueScheduleWatches(journal, Date.parse("2026-12-17T08:00:20+08:00"));
  assert.equal(due.length, 1);
  assert.match(wakeText(due[0].watcher, due[0]), /What fired: the schedule's slot/);
  assert.equal(nextWatchFire(watcherState(journal)[0], NOON), Date.parse("2026-12-17T08:00:00+08:00"));
  const onceJournal = addWatcher("", { kind: "command", spec: "echo hi", prompt: "say what ran", now: NOON }).text;
  assert.equal(nextWatchFire(watcherState(onceJournal)[0], NOON), 0);
});

test("an app watcher narrows by settings, fires once per event id, pauses, resumes and retunes", () => {
  const noon = Date.parse("2026-12-16T12:00:00+08:00");
  let journal = addWatcher("", { kind: "app", spec: "gmail:new-email", prompt: "tell me if it matters", filters: { from: "billing@example.com", label: "inbox" }, now: noon }).text;
  assert.match(journal, /"filters":\{"from":"billing@example.com","label":"inbox"\}/);
  const event = { app: "gmail", event: "new-email", id: "m-1", detail: "Invoice ready", fields: { from: "billing@example.com", label: "inbox" } };
  const wrong = { ...event, id: "m-0", fields: { from: "someone@example.com", label: "inbox" } };
  assert.equal(appEventWatches(journal, wrong, noon).length, 0, "a different sender does not wake it");
  const wakes = appEventWatches(journal, event, noon);
  assert.equal(wakes.length, 1);
  assert.match(wakeText(wakes[0].watcher, wakes[0]), /gmail new-email \(m-1\)/);
  journal = markWatched(journal, { ...wakes[0], detail: "gmail:new-email" }, noon).text;
  assert.equal(appEventWatches(journal, event, noon).length, 0, "the same event id is one wake");
  const other = appEventWatches(journal, { ...event, id: "m-2" }, noon);
  assert.equal(other.length, 1, "a new event id wakes again");
  // Pause: no wake, the watcher line is untouched and the pause is a line of its own.
  const beforePause = journal;
  journal = pauseWatcher(journal, "w-000001", noon).text;
  assert.ok(journal.startsWith(beforePause), "append-only");
  assert.equal(watcherState(journal)[0].paused, true);
  assert.equal(appEventWatches(journal, { ...event, id: "m-3" }, noon).length, 0);
  journal = resumeWatcher(journal, "w-000001", noon).text;
  assert.equal(watcherState(journal)[0].paused, false);
  assert.equal(appEventWatches(journal, { ...event, id: "m-3" }, noon).length, 1);
  // Retune: a new sender list applies from the tune line on.
  journal = tuneWatcher(journal, "w-000001", { filters: { from: "boss@example.com" } }, noon).text;
  assert.equal(appEventWatches(journal, { ...event, id: "m-4" }, noon).length, 0);
  assert.equal(appEventWatches(journal, { app: "gmail", event: "new-email", id: "m-5", fields: { from: "boss@example.com" } }, noon).length, 1);
  assert.deepEqual(checkWatches(journal), []);
});
