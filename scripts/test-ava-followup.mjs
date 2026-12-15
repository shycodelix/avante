#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-followup — follow-ups for work left unfinished.

   The named properties:
   - open work is followed up exactly once after the threshold, in Manila days;
   - work closed before the threshold never fires, and a reopened key starts a
     new cycle with one new follow-up;
   - running twice changes nothing (idempotent), and a failed send is retried;
   - a logged title never keeps a token-shaped secret.

   Invariants touched: the journal is append-only; one fire per cycle; a close
   prevents later fires until a fresh seen.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  DEFAULT_DAYS, FOLLOWUPS_PATH, checkFollowups, daysBetween, dueFollowups, followupState, followupText,
  manilaDay, markFollowupFired, openWorkFromStatus,
} from "../packages/avante-engine-sdk/src/followups.js";
import { parseManila } from "../packages/avante-engine-sdk/src/reminders.js";
import { fireFollowups } from "./heartbeat.mjs";

const DAY0 = parseManila("2026-12-14 09:00");
const DAY1 = parseManila("2026-12-15 09:00");
const DAY2 = parseManila("2026-12-16 09:00");
const DAY3 = parseManila("2026-12-17 09:00");
const WORK = [
  { key: "task:t1-worker", title: "give the order worker a real coding step", next: "dispatch one order" },
  { key: "order:101", title: "ship the router", next: "run the gate" },
];

test("open work is followed up once after the threshold, in Manila days", () => {
  const first = dueFollowups("", { work: WORK, now: DAY0, days: 2 });
  assert.equal(first.due.length, 0);
  assert.match(first.text, /"kind":"seen"/);
  assert.equal(first.changed, true);
  const early = dueFollowups(first.text, { work: WORK, now: DAY1, days: 2 });
  assert.equal(early.due.length, 0, "one day is not two");
  assert.equal(early.changed, false, "nothing new is written before the threshold");
  const due = dueFollowups(early.text, { work: WORK, now: DAY2, days: 2 });
  assert.equal(due.due.length, 2);
  const task = due.due.find((item) => item.key === "task:t1-worker");
  assert.equal(task.days, 2);
  assert.match(task.text, /^Follow-up on work left unfinished: give the order worker a real coding step \(open since 2026-12-14, 2 days\)\. Next: dispatch one order\.$/);
  const again = dueFollowups(due.text, { work: WORK, now: DAY2, days: 2 });
  assert.equal(again.due.length, 0, "one follow-up per cycle, even if the pass runs twice");
  assert.equal(again.changed, false);
  const later = dueFollowups(again.text, { work: WORK, now: DAY3, days: 2 });
  assert.equal(later.due.length, 0, "still the same cycle");
  assert.equal(checkFollowups(later.text).length, 0);
  // Manila day boundaries: 23:30Z on the 15th is already the 16th in Manila.
  assert.equal(manilaDay(Date.parse("2026-12-15T23:30:00Z")), "2026-12-16");
  assert.equal(daysBetween("2026-12-14", "2026-12-16"), 2);
});

test("closed work never fires, and a reopened key gets one new follow-up in its new cycle", () => {
  const seed = dueFollowups("", { work: WORK, now: DAY0, days: DEFAULT_DAYS });
  const closed = dueFollowups(seed.text, { work: [WORK[0]], now: DAY1, days: 2 });
  const state = followupState(closed.text);
  assert.equal(state.get("order:101").live, false, "the missing order is closed");
  assert.match(closed.text, /"kind":"close","key":"order:101"/);
  const early = dueFollowups(closed.text, { work: [WORK[0]], now: DAY2, days: 2 });
  assert.equal(early.due.length, 1, "the closed order never fires");
  assert.equal(early.due[0].key, "task:t1-worker");
  const allClosed = dueFollowups(early.text, { work: [], now: DAY3, days: 2 });
  assert.equal(allClosed.due.length, 0);
  const reopened = dueFollowups(allClosed.text, { work: [WORK[1]], now: DAY3, days: 2 });
  assert.equal(reopened.due.length, 0, "a reopened key starts a new cycle today");
  const dueAgain = dueFollowups(reopened.text, { work: [WORK[1]], now: parseManila("2026-12-17 09:00") + 2 * 86400000, days: 2 });
  assert.equal(dueAgain.due.length, 1);
  assert.equal(dueAgain.due[0].key, "order:101");
  assert.equal(dueAgain.due[0].firstDay, "2026-12-17");
  assert.equal(checkFollowups(dueAgain.text).length, 0);
});

test("a failed send is not marked and is retried; a successful send marks exactly one fire", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-followup-"));
  try {
    writeFileSync(join(dir, "status.json"), JSON.stringify({
      tasks: [{ id: "t1", title: "finish the brief", state: "open", next: "send it" }, { id: "t2", title: "done already", state: "done" }],
      orders: [],
    }));
    // Seed a seen line on DAY0 so DAY2 is due.
    mkdirSync(join(dir, "memory"), { recursive: true });
    const seed = dueFollowups("", { work: openWorkFromStatus(JSON.parse(readFileSync(join(dir, "status.json"), "utf8"))), now: DAY0, days: 2 });
    writeFileSync(join(dir, FOLLOWUPS_PATH), seed.text);
    const seenBefore = readFileSync(join(dir, FOLLOWUPS_PATH), "utf8");
    const failed = await fireFollowups({ root: dir, now: DAY2, token: "t", chat: "c", send: async () => ({ sent: false }) });
    assert.equal(failed.due, 1);
    assert.equal(failed.sent, 0);
    assert.equal(failed.marked, 0);
    const afterFail = readFileSync(join(dir, FOLLOWUPS_PATH), "utf8");
    assert.ok(afterFail.startsWith(seenBefore), "append-only: the old lines stay");
    assert.equal(afterFail.includes('"kind":"fire"'), false, "a failed send writes no fire");
    const sent = await fireFollowups({ root: dir, now: DAY2, token: "t", chat: "c", send: async () => ({ sent: true }) });
    assert.equal(sent.due, 1);
    assert.equal(sent.sent, 1);
    assert.equal(sent.marked, 1);
    const afterSend = readFileSync(join(dir, FOLLOWUPS_PATH), "utf8");
    assert.equal((afterSend.match(/"kind":"fire"/g) || []).length, 1);
    const again = await fireFollowups({ root: dir, now: DAY2, token: "t", chat: "c", send: async () => ({ sent: true }) });
    assert.equal(again.due, 0, "one follow-up per cycle");
    // The appended fire matches markFollowupFired's slot and check is clean.
    assert.equal(checkFollowups(afterSend).length, 0);
    const state = followupState(afterSend);
    assert.equal(state.get("task:t1").fired, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a secret-shaped title is scrubbed before it is written and check catches a broken journal", () => {
  const work = [{ key: "task:t1", title: "rotate the key ghp_abcdefghijklmnopqrstuvwxyz0123 today", next: "" }];
  const out = dueFollowups("", { work, now: DAY0, days: 2 });
  assert.equal(out.text.includes("ghp_abcdefghijklmnopqrstuvwxyz0123"), false, "a token-shaped title is redacted");
  assert.equal(checkFollowups(out.text).length, 0);
  assert.match(followupText({ key: "task:x", title: "t", firstDay: "2026-12-14", days: 3, next: "" }), /3 days/);
  const bad = [
    '{"kind":"fire","key":"task:t1","slot":"followup:task:t1:2026-12-14","title":"x","day":"2026-12-16"}',
    "{not json",
    '{"kind":"wobble","key":"k"}',
  ].join("\n");
  const problems = checkFollowups(bad);
  assert.ok(problems.some((problem) => /never seen/.test(problem)));
  assert.ok(problems.some((problem) => /not JSON/.test(problem)));
  assert.ok(problems.some((problem) => /no known kind/.test(problem)));
  const outOfOrder = '{"kind":"close","key":"task:t9","day":"2026-12-16"}';
  assert.ok(checkFollowups(outOfOrder).some((problem) => /never seen/.test(problem)));
  const fired = markFollowupFired(out.text, { key: "task:t1", slot: "followup:task:t1:2026-12-14", title: "t" }, DAY2);
  assert.equal(fired.created, true);
  assert.equal(markFollowupFired(fired.text, { key: "task:t1", slot: "followup:task:t1:2026-12-14" }, DAY2).created, false);
});
