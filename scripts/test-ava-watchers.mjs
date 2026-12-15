#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-watchers — the two wakes that were missing: an app event and days
   of silence.

   The named properties:
   - an app watcher wakes once per event id, matches app:event (and wildcards),
     and a stopped watcher never wakes;
   - a silence watcher wakes once per silent stretch after its days, in Manila,
     and wakes again only after new activity and another silence;
   - both wakes carry the prompt written in advance and a plain "what fired"
     line, and both journals stay well-formed;
   - the heartbeat reads memory/app-events.jsonl and the newest thread journal
     so the beat wakes with no hand on it.

   Invariants touched: one fire per event slot; an event never wakes twice; a
   stopped watcher never fires; the fire is written whether or not the run speaks.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  addWatcher, appEventWatches, checkWatches, lastTurnAt, markWatched, silenceWatches, stopWatcher, wakeText, watcherState,
} from "../packages/avante-engine-sdk/src/watchers.js";
import { parseManila } from "../packages/avante-engine-sdk/src/reminders.js";
import { fireWatches } from "./heartbeat.mjs";

const NOON = parseManila("2026-12-14 12:00");

test("property: an app event wakes its watcher once per event id, with the prompt written in advance", () => {
  const added = addWatcher("", { kind: "app", spec: "gmail:new-mail", prompt: "say who wrote and what it is about", label: "mail", now: NOON });
  assert.equal(added.id, "w-000001");
  let journal = added.text;
  assert.equal(watcherState(journal)[0].watch, "app");
  const first = appEventWatches(journal, { app: "gmail", event: "new-mail", eventId: "m-1", detail: "From: Ana\nSubject: lunch", now: NOON });
  assert.equal(first.length, 1);
  assert.match(wakeText(first[0].watcher, first[0]), /say who wrote and what it is about/);
  assert.match(wakeText(first[0].watcher, first[0]), /app event gmail:new-mail \(m-1\)/);
  assert.match(wakeText(first[0].watcher, first[0]), /From: Ana/);
  journal = markWatched(journal, first[0], NOON).text;
  assert.deepEqual(appEventWatches(journal, { app: "gmail", event: "new-mail", eventId: "m-1", now: NOON }), [], "the same event id is one wake");
  const second = appEventWatches(journal, { app: "gmail", event: "new-mail", eventId: "m-2", detail: "second", now: NOON });
  assert.equal(second.length, 1, "a new event id wakes again");
  assert.deepEqual(appEventWatches(journal, { app: "github", event: "push", eventId: "p-1", now: NOON }), [], "another app does not match");
  assert.deepEqual(appEventWatches(journal, { app: "gmail", event: "new-mail", now: NOON, eventId: "m-1" }), [], "already fired");
  assert.deepEqual(checkWatches(journal), []);

  const wildcard = addWatcher("", { kind: "app", spec: "*:new-mail", prompt: "triage the mail", now: NOON }).text;
  assert.equal(appEventWatches(wildcard, { app: "outlook", event: "new-mail", eventId: "x1", now: NOON }).length, 1, "a wildcard app matches");
  const stopped = stopWatcher(journal, added.id, NOON).text;
  assert.deepEqual(appEventWatches(stopped, { app: "gmail", event: "new-mail", eventId: "m-3", now: NOON }), [], "a stopped watcher never wakes");
  assert.throws(() => addWatcher("", { kind: "app", spec: "gmail", prompt: "x", now: NOON }), /app:event/);
});

test("property: silence wakes once per silent stretch after its days, in Manila", () => {
  const added = addWatcher("", { kind: "silence", spec: "3", prompt: "check in on Andy", now: NOON });
  let journal = added.text;
  const lastActivityAt = parseManila("2026-12-14 09:00");
  const before = parseManila("2026-12-16 09:00");
  assert.deepEqual(silenceWatches(journal, { lastActivityAt, now: before }), [], "two days is not three");
  const now = parseManila("2026-12-18 09:00");
  const wakes = silenceWatches(journal, { lastActivityAt, now });
  assert.equal(wakes.length, 1);
  assert.match(wakeText(wakes[0].watcher, wakes[0]), /check in on Andy/);
  assert.match(wakeText(wakes[0].watcher, wakes[0]), /no message for 3 days.*since 2026-12-14 Manila/);
  journal = markWatched(journal, wakes[0], now).text;
  assert.deepEqual(silenceWatches(journal, { lastActivityAt, now: parseManila("2026-12-20 09:00") }), [], "one wake per silent stretch");
  assert.deepEqual(silenceWatches(journal, { lastActivityAt: parseManila("2026-12-19 09:00"), now: parseManila("2026-12-23 09:00") }).length, 1, "new activity starts a new stretch");
  assert.deepEqual(silenceWatches(journal, { lastActivityAt: 0, now }), [], "no activity instant means no silence wake");
  assert.throws(() => addWatcher("", { kind: "silence", spec: "three", prompt: "x", now: NOON }), /whole days/);
  assert.deepEqual(checkWatches(journal), []);

  const thread = [
    '{"kind":"turn","id":"t-000001","day":"2026-12-14","who":"andy","role":"user","text":"hi"}',
    '{"kind":"fold","id":"d-1","day":"2026-12-14"}',
    '{"kind":"turn","id":"t-000002","day":"2026-12-15","who":"ava","role":"assistant","text":"hello"}',
  ].join("\n");
  assert.equal(lastTurnAt(thread), parseManila("2026-12-15 23:59:59"));
  assert.equal(lastTurnAt(""), 0);
});

test("the heartbeat wakes on a queued app event and on silence from the newest thread", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-watch-app-"));
  try {
    mkdirSync(join(dir, "memory", "threads"), { recursive: true });
    let journal = addWatcher("", { kind: "app", spec: "gmail:new-mail", prompt: "say what arrived", now: NOON }).text;
    journal = addWatcher(journal, { kind: "silence", spec: "3", prompt: "check in", now: NOON }).text;
    writeFileSync(join(dir, "memory", "watchers.jsonl"), journal);
    writeFileSync(join(dir, "memory", "app-events.jsonl"), `${JSON.stringify({ app: "gmail", event: "new-mail", id: "m-9", detail: "hello from Ana" })}\n`);
    writeFileSync(join(dir, "memory", "threads", "main.jsonl"), '{"kind":"turn","id":"t-000001","day":"2026-12-14","who":"andy","role":"user","text":"hi"}\n');
    const asked = [];
    const decide = async (turn) => { asked.push(turn); return "One thing."; };
    const send = async () => ({ sent: true });
    const first = await fireWatches({ root: dir, now: parseManila("2026-12-18 09:00"), token: "t", chat: "1", send, decide });
    assert.equal(first.wakes, 2, "one app event and one silence wake");
    assert.equal(first.sent, 2);
    assert.ok(asked.some((turn) => /app event gmail:new-mail \(m-9\)/.test(turn)));
    assert.ok(asked.some((turn) => /no message for 3 days/.test(turn)));
    const second = await fireWatches({ root: dir, now: parseManila("2026-12-18 09:01"), token: "t", chat: "1", send, decide });
    assert.equal(second.wakes, 0, "a second beat does not repeat either wake");
    assert.deepEqual(checkWatches(readFileSync(join(dir, "memory", "watchers.jsonl"), "utf8")), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the watch CLI adds, fires and lists the two new kinds", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-watch-cli-"));
  try {
    const file = join(dir, "watchers.jsonl");
    const run = (args) => execFileSync(process.execPath, ["scripts/ava-watch.mjs", "--file", file, ...args], { encoding: "utf8" });
    assert.match(run(["--add-app", "gmail:new-mail", "--prompt", "say what arrived", "--now", "2026-12-14 12:00"]), /w-000001 watching app gmail:new-mail/);
    assert.match(run(["--add-silence", "3", "--prompt", "check in", "--now", "2026-12-14 12:00"]), /w-000002 watching silence 3/);
    const fired = run(["--app-event", "gmail", "new-mail", "m-7", "a detail", "--now", "2026-12-14 12:05"]);
    assert.match(fired, /"kind":"app"/);
    assert.match(fired, /app event gmail:new-mail/);
    const due = run(["--due", "--last-activity", "2026-12-14T09:00:00+08:00", "--now", "2026-12-18 09:00"]);
    assert.match(due, /"kind":"silence"/);
    assert.match(due, /no message for 3 days/);
    const twice = run(["--due", "--last-activity", "2026-12-14T09:00:00+08:00", "--now", "2026-12-18 09:01"]);
    assert.equal(twice.trim(), "", "a second due call is quiet");
    const checked = run(["--check"]);
    assert.match(checked, /well-formed/);
    const list = run(["--list"]);
    assert.match(list, /w-000001 · app · gmail:new-mail/);
    assert.match(list, /w-000002 · silence · 3/);
    const listed = JSON.parse(readFileSync(file, "utf8").trim().split("\n")[0]);
    assert.equal(listed.kind, "app");
    void spawnSync;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
