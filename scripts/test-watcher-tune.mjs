#!/usr/bin/env node
/* R-553 (pass 76): ava-watch --tune accepts --label and --once true|false.
   tuneWatcher() and the docs already support label and once; the CLI ignored a
   label and forced once only to true. Fails before the CLI change and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { AVA_CLI_HELP, cliHelpText } from "./lib/ava-cli-help.mjs";
import {
  addWatcher, appEventWatches, checkWatches, dueScheduleWatches, finishedWatches, isLiveWatch,
  markWatched, pauseWatcher, resumeWatcher, snoozeWatcher, stopWatcher, tuneWatcher, wakeText, watcherState,
} from "../packages/avante-engine-sdk/src/watchers.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-watch.mjs");
const NOW_TEXT = "2026-12-26T10:30:00+08:00";
const NOW = Date.parse(NOW_TEXT);

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

function runCli(args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
}

function watcherOf(text, id) {
  return watcherState(text).find((entry) => entry.id === id);
}

test("R-553 fail-before / pass-after: --tune sets and clears a label without rewriting the watcher", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-watch-tune-label-"));
  try {
    const file = join(root, "watchers.jsonl");
    const added = addWatcher("", { kind: "schedule", spec: "0 8 * * *", prompt: "morning look", label: "old label", now: NOW });
    const base = added.text;
    const id = added.id;
    writeFileSync(file, base, "utf8");

    const set = runCli(["--tune", id, "--label", "new label", "--file", file, "--now", NOW_TEXT]);
    assert.equal(set.status, 0, set.stderr);
    assert.equal(set.stderr, "");
    assert.equal(set.stdout, `${id} is retuned.\n`);
    const afterSet = readFileSync(file, "utf8");
    assert.ok(afterSet.startsWith(base), "the original watcher line is kept byte for byte");
    assert.equal(watcherOf(afterSet, id).label, "new label");
    assert.equal(watcherOf(afterSet, id).prompt, "morning look");
    assert.equal(watcherOf(afterSet, id).once, false);
    const tuneLine = JSON.parse(afterSet.trimEnd().split("\n").at(-1));
    assert.equal(tuneLine.kind, "tune");
    assert.equal(tuneLine.id, id);
    assert.deepEqual(tuneLine.patch, { label: "new label" });

    const clear = runCli(["--tune", id, "--label", "", "--file", file, "--now", NOW_TEXT]);
    assert.equal(clear.status, 0, clear.stderr);
    assert.equal(clear.stdout, `${id} is retuned.\n`);
    const afterClear = readFileSync(file, "utf8");
    assert.ok(afterClear.startsWith(afterSet), "the tune is appended, never a rewrite");
    assert.equal(watcherOf(afterClear, id).label, "");
    assert.deepEqual(JSON.parse(afterClear.trimEnd().split("\n").at(-1)).patch, { label: "" });

    const missing = runCli(["--tune", "w-999999", "--label", "x", "--file", file, "--now", NOW_TEXT]);
    assert.equal(missing.status, 0, missing.stderr);
    assert.equal(missing.stdout, "No change: no such watcher.\n");
    assert.equal(readFileSync(file, "utf8"), afterClear, "a missing watcher leaves the journal unchanged");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-553 fail-before / pass-after: --tune toggles once to false, true and bare true", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-watch-tune-once-"));
  try {
    const file = join(root, "watchers.jsonl");
    const added = addWatcher("", { kind: "order", spec: "101", prompt: "order done", once: true, now: NOW });
    const base = added.text;
    const id = added.id;
    writeFileSync(file, base, "utf8");

    const off = runCli(["--tune", id, "--once", "false", "--file", file, "--now", NOW_TEXT]);
    assert.equal(off.status, 0, off.stderr);
    assert.equal(off.stdout, `${id} is retuned.\n`);
    const afterOff = readFileSync(file, "utf8");
    assert.ok(afterOff.startsWith(base), "the original watcher line is kept byte for byte");
    assert.equal(watcherOf(afterOff, id).once, false, "--once false turns the once flag off");
    assert.deepEqual(JSON.parse(afterOff.trimEnd().split("\n").at(-1)).patch, { once: false });

    const on = runCli(["--tune", id, "--once", "true", "--file", file, "--now", NOW_TEXT]);
    assert.equal(on.status, 0, on.stderr);
    const afterOn = readFileSync(file, "utf8");
    assert.equal(watcherOf(afterOn, id).once, true, "--once true turns the once flag on");
    assert.deepEqual(JSON.parse(afterOn.trimEnd().split("\n").at(-1)).patch, { once: true });

    const offAgain = runCli(["--tune", id, "--once", "false", "--file", file, "--now", NOW_TEXT]);
    assert.equal(offAgain.status, 0, offAgain.stderr);
    const beforeBare = readFileSync(file, "utf8");
    assert.equal(watcherOf(beforeBare, id).once, false);
    const bare = runCli(["--tune", id, "--once", "--file", file, "--now", NOW_TEXT]);
    assert.equal(bare.status, 0, bare.stderr);
    const afterBare = readFileSync(file, "utf8");
    assert.ok(afterBare.startsWith(beforeBare), "bare --once appends one tune line");
    assert.equal(watcherOf(afterBare, id).once, true, "bare --once keeps meaning true");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-553 property: CLI label and once patches match tuneWatcher on 24 seeded combinations and preserve every earlier byte", () => {
  const rng = seeded(553);
  const root = mkdtempSync(join(tmpdir(), "ava-watch-tune-prop-"));
  try {
    const file = join(root, "watchers.jsonl");
    const added = addWatcher("", { kind: "command", spec: "node -e 0", prompt: "watch the command", label: "base", once: true, now: NOW });
    const base = added.text;
    const id = added.id;
    const labels = ["", "  spaced label  ", "tests", "deploy 101", "x".repeat(64), "with 'quotes' and - dashes"];
    for (let i = 0; i < 24; i += 1) {
      writeFileSync(file, base, "utf8");
      const rawLabel = labels[Math.floor(rng() * labels.length)] + (i % 4 === 0 ? ` ${i}` : "");
      const once = rng() < 0.5;
      const args = ["--tune", id, "--label", rawLabel, "--once", String(once), "--file", file, "--now", NOW_TEXT];
      const expected = tuneWatcher(base, id, { label: rawLabel, once }, NOW).text;
      const run = runCli(args);
      assert.equal(run.status, 0, `case ${i}: ${run.stderr}`);
      assert.equal(run.stderr, "", `case ${i} writes no stderr`);
      assert.equal(run.stdout, `${id} is retuned.\n`, `case ${i} reports one retune`);
      const wrote = readFileSync(file, "utf8");
      assert.equal(wrote, expected, `case ${i} equals tuneWatcher with the same patch`);
      assert.ok(wrote.startsWith(base), `case ${i} preserves the original line bytes`);
      const watcher = watcherOf(wrote, id);
      assert.equal(watcher.label, rawLabel.trim(), `case ${i} label`);
      assert.equal(watcher.once, once, `case ${i} once`);
      assert.equal(watcher.prompt, "watch the command", `case ${i} prompt is untouched`);
      assert.equal(watcher.spec, "node -e 0", `case ${i} command spec is untouched`);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-553 help and docs: --tune names --label and --once true|false and both directions match", () => {
  const help = cliHelpText("watch");
  assert.equal(help, AVA_CLI_HELP.watch.body.trimEnd());
  assert.match(help, /--tune <id> \[--prompt "<text>"\] \[--filters '<json>'\] \[--label "<text>"\] \[--once \[true\|false\]\]/);
  const source = readFileSync(CLI, "utf8");
  assert.match(source, /if \(has\("label"\)\) patch\.label = arg\("label"\)/);
  assert.match(source, /if \(has\("once"\)\) patch\.once =/);
  const docs = readFileSync(join(ROOT, "docs", "ava-watchers.md"), "utf8");
  assert.match(docs, /--tune <id> \[--filters/);
  assert.match(docs, /--tune <id>[\s\S]{0,180}--label "<text>"[\s\S]{0,100}--once \[true\|false\]/);
  assert.match(docs, /tune` may change `prompt`, `filters`, `label` or `once`/);
});

const CREATED = Date.parse("2026-12-26T08:10:00+08:00");
const TUNED_AT = Date.parse("2026-12-26T08:20:00+08:00");
const HOLD = Date.parse("2026-12-26T09:30:00+08:00");
const DUE_NOW = Date.parse("2026-12-26T10:30:00+08:00");

function kindLines(text, kind) {
  return String(text).split("\n").filter((line) => line.startsWith(`{"kind":"${kind}"`));
}

function escapeRe(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

test("R-557 fail-before / pass-after: schedule due applies tuned prompt, label and once in both directions (SDK and CLI)", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-watch-r557-schedule-"));
  try {
    const id = "w-000001";
    // Repeating tuned to once=true: one catch-up slot, current prompt and label, one fire and one stop.
    let onceJournal = addWatcher("", { kind: "schedule", spec: "0 * * * *", prompt: "old prompt", label: "old label", once: false, now: CREATED }).text;
    onceJournal = tuneWatcher(onceJournal, id, { prompt: "first prompt", label: "first label" }, TUNED_AT).text;
    onceJournal = tuneWatcher(onceJournal, id, { prompt: "new prompt", label: "new label", once: true }, TUNED_AT + 1000).text;
    const dueOnce = dueScheduleWatches(onceJournal, DUE_NOW);
    assert.equal(dueOnce.length, 1, "effective once catches up at most one slot");
    assert.equal(dueOnce[0].slot, "2026-12-26T09:00+08:00");
    assert.equal(dueOnce[0].watcher.prompt, "new prompt");
    assert.equal(dueOnce[0].watcher.label, "new label");
    assert.equal(dueOnce[0].watcher.once, true);
    assert.match(wakeText(dueOnce[0].watcher, dueOnce[0]), /new prompt/);
    assert.doesNotMatch(wakeText(dueOnce[0].watcher, dueOnce[0]), /old prompt|first prompt/);

    const onceFile = join(root, "once.jsonl");
    writeFileSync(onceFile, onceJournal, "utf8");
    const runOnce = runCli(["--due", "--file", onceFile, "--now", "2026-12-26T10:30:00+08:00"]);
    assert.equal(runOnce.status, 0, runOnce.stderr);
    assert.match(runOnce.stderr, /1 schedule wake/);
    const outOnce = runOnce.stdout.trim().split("\n").filter(Boolean);
    assert.equal(outOnce.length, 1);
    const firstWake = JSON.parse(outOnce[0]);
    assert.equal(firstWake.id, id);
    assert.equal(firstWake.prompt, "new prompt");
    assert.match(firstWake.wake, /new prompt/);
    assert.doesNotMatch(firstWake.wake, /old prompt/);
    const onceAfter = readFileSync(onceFile, "utf8");
    assert.ok(onceAfter.startsWith(onceJournal), "old journal prefix stays byte for byte");
    assert.equal(kindLines(onceAfter, "fire").length, 1, "one fire");
    assert.equal(kindLines(onceAfter, "stop").length, 1, "one stop when once is effective");
    assert.deepEqual(checkWatches(onceAfter), []);
    const quiet = runCli(["--due", "--file", onceFile, "--now", "2026-12-26T11:30:00+08:00"]);
    assert.equal(quiet.status, 0, quiet.stderr);
    assert.equal(quiet.stdout, "");
    assert.equal(readFileSync(onceFile, "utf8"), onceAfter, "a stopped once watcher never wakes again");

    // Once tuned to once=false: old prompt is gone, no stop is written, and the watcher keeps repeating.
    let liveJournal = addWatcher("", { kind: "schedule", spec: "0 * * * *", prompt: "old prompt", label: "old label", once: true, now: CREATED }).text;
    liveJournal = tuneWatcher(liveJournal, id, { prompt: "disarmed prompt", label: "disarmed label", once: false }, TUNED_AT).text;
    const dueLive = dueScheduleWatches(liveJournal, DUE_NOW);
    assert.deepEqual(dueLive.map((wake) => wake.slot), ["2026-12-26T09:00+08:00", "2026-12-26T10:00+08:00"]);
    for (const wake of dueLive) {
      assert.equal(wake.watcher.prompt, "disarmed prompt");
      assert.equal(wake.watcher.label, "disarmed label");
      assert.equal(wake.watcher.once, false);
    }
    const liveFile = join(root, "live.jsonl");
    writeFileSync(liveFile, liveJournal, "utf8");
    const runLive = runCli(["--due", "--file", liveFile, "--now", "2026-12-26T10:30:00+08:00"]);
    assert.equal(runLive.status, 0, runLive.stderr);
    assert.match(runLive.stderr, /2 schedule wake/);
    assert.equal(runLive.stdout.trim().split("\n").filter(Boolean).length, 2);
    assert.ok(runLive.stdout.includes("disarmed prompt") && !runLive.stdout.includes("old prompt"));
    const liveAfter = readFileSync(liveFile, "utf8");
    assert.ok(liveAfter.startsWith(liveJournal), "old journal prefix stays byte for byte");
    assert.equal(kindLines(liveAfter, "fire").length, 2);
    assert.equal(kindLines(liveAfter, "stop").length, 0, "disarmed watcher writes no stop");
    assert.deepEqual(checkWatches(liveAfter), []);
    const liveState = watcherState(liveAfter).find((watcher) => watcher.id === id);
    assert.equal(liveState.once, false);
    assert.equal(liveState.cancelled, false);
    assert.equal(isLiveWatch(liveState, DUE_NOW), true, "repeating watcher remains live when disarmed");
    const nextHour = runCli(["--due", "--file", liveFile, "--now", "2026-12-26T11:30:00+08:00"]);
    assert.equal(nextHour.status, 0, nextHour.stderr);
    assert.match(nextHour.stderr, /1 schedule wake/);
    assert.match(nextHour.stdout, /disarmed prompt/);
    assert.equal(kindLines(readFileSync(liveFile, "utf8"), "stop").length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-557 fail-before / pass-after: order, job and command wakes apply effective tune state and stop only when once is effective", () => {
  // Order: repeating tuned to once=true stops after one wake.
  const orderOn = tuneWatcher(
    addWatcher("", { kind: "order", spec: "101", prompt: "old order", label: "old order label", once: false, now: CREATED }).text,
    "w-000001", { prompt: "order tuned", label: "order label", once: true }, TUNED_AT,
  ).text;
  const ow = finishedWatches(orderOn, { orderId: "101", exitCode: 0, tail: "ok", now: DUE_NOW });
  assert.equal(ow.length, 1);
  assert.equal(ow[0].watcher.prompt, "order tuned");
  assert.equal(ow[0].watcher.label, "order label");
  assert.equal(ow[0].watcher.once, true);
  assert.match(wakeText(ow[0].watcher, ow[0]), /order tuned/);
  assert.doesNotMatch(wakeText(ow[0].watcher, ow[0]), /old order/);
  const orderMarked = markWatched(orderOn, { ...ow[0], detail: "exit 0" }, DUE_NOW);
  assert.equal(orderMarked.stopped, true);
  assert.ok(orderMarked.text.startsWith(orderOn));
  assert.equal(kindLines(orderMarked.text, "fire").length, 1);
  assert.equal(kindLines(orderMarked.text, "stop").length, 1);
  assert.deepEqual(checkWatches(orderMarked.text), []);
  assert.equal(finishedWatches(orderMarked.text, { orderId: "101", now: DUE_NOW + 1000 }).length, 0);

  // Order: once tuned to once=false stays live and writes no stop.
  const orderOff = tuneWatcher(
    addWatcher("", { kind: "order", spec: "102", prompt: "old order", label: "old order label", once: true, now: CREATED }).text,
    "w-000001", { prompt: "order live", label: "order live label", once: false }, TUNED_AT,
  ).text;
  const owOff = finishedWatches(orderOff, { orderId: "102", exitCode: 0, tail: "ok", now: DUE_NOW });
  assert.equal(owOff.length, 1);
  assert.equal(owOff[0].watcher.prompt, "order live");
  assert.equal(owOff[0].watcher.label, "order live label");
  assert.equal(owOff[0].watcher.once, false);
  const orderOffMarked = markWatched(orderOff, { ...owOff[0], detail: "exit 0" }, DUE_NOW);
  assert.equal(orderOffMarked.stopped, false);
  assert.equal(kindLines(orderOffMarked.text, "fire").length, 1);
  assert.equal(kindLines(orderOffMarked.text, "stop").length, 0);
  assert.equal(finishedWatches(orderOffMarked.text, { orderId: "102", now: DUE_NOW + 1000 }).length, 0, "same slot is deduped");
  assert.equal(watcherState(orderOffMarked.text).find((w) => w.id === "w-000001").cancelled, false);
  assert.equal(isLiveWatch(watcherState(orderOffMarked.text).find((w) => w.id === "w-000001"), DUE_NOW), true);
  assert.deepEqual(checkWatches(orderOffMarked.text), []);

  // Job: once tuned to once=false wakes again on a new outcome, no stop.
  const jobOff = tuneWatcher(
    addWatcher("", { kind: "job", spec: "job-7", prompt: "old job", label: "old job label", once: true, now: CREATED }).text,
    "w-000001", { prompt: "job live", label: "job live label", once: false }, TUNED_AT,
  ).text;
  const jw = finishedWatches(jobOff, { jobId: "job-7", status: "failed", question: "why?", exitCode: 2, tail: "boom", now: DUE_NOW });
  assert.equal(jw.length, 1);
  assert.equal(jw[0].watcher.prompt, "job live");
  assert.equal(jw[0].watcher.label, "job live label");
  assert.equal(jw[0].watcher.once, false);
  const jobOffMarked = markWatched(jobOff, { ...jw[0], detail: "failed" }, DUE_NOW);
  assert.equal(jobOffMarked.stopped, false);
  assert.equal(kindLines(jobOffMarked.text, "stop").length, 0);
  const jw2 = finishedWatches(jobOffMarked.text, { jobId: "job-7", status: "finished", exitCode: 0, tail: "ok", now: DUE_NOW + 1000 });
  assert.equal(jw2.length, 1, "a repeating job watcher wakes on the next outcome");
  assert.equal(jw2[0].watcher.prompt, "job live");
  assert.equal(jw2[0].watcher.once, false);
  assert.deepEqual(checkWatches(jobOffMarked.text), []);

  // Job: repeating tuned to once=true writes one fire and one stop.
  const jobOn = tuneWatcher(
    addWatcher("", { kind: "job", spec: "job-8", prompt: "old job", label: "old job label", once: false, now: CREATED }).text,
    "w-000001", { prompt: "job tuned", label: "job tuned label", once: true }, TUNED_AT,
  ).text;
  const jwOn = finishedWatches(jobOn, { jobId: "job-8", status: "asking", question: "need input", tail: "Question: need input", now: DUE_NOW });
  assert.equal(jwOn.length, 1);
  assert.equal(jwOn[0].watcher.prompt, "job tuned");
  assert.equal(jwOn[0].watcher.label, "job tuned label");
  assert.equal(jwOn[0].watcher.once, true);
  const jobOnMarked = markWatched(jobOn, { ...jwOn[0], detail: "asking" }, DUE_NOW);
  assert.equal(jobOnMarked.stopped, true);
  assert.equal(kindLines(jobOnMarked.text, "fire").length, 1);
  assert.equal(kindLines(jobOnMarked.text, "stop").length, 1);
  assert.equal(finishedWatches(jobOnMarked.text, { jobId: "job-8", status: "finished", now: DUE_NOW + 1000 }).length, 0);
  assert.deepEqual(checkWatches(jobOnMarked.text), []);

  // Command: repeating tuned to once=true stops after one wake.
  const cmdOn = tuneWatcher(
    addWatcher("", { kind: "command", spec: "echo no", prompt: "old command", label: "old command label", once: false, now: CREATED }).text,
    "w-000001", { prompt: "command tuned", label: "command label", once: true }, TUNED_AT,
  ).text;
  const cw = finishedWatches(cmdOn, { exitCode: 1, tail: "red", now: DUE_NOW });
  assert.equal(cw.length, 1);
  assert.equal(cw[0].watcher.prompt, "command tuned");
  assert.equal(cw[0].watcher.label, "command label");
  assert.equal(cw[0].watcher.once, true);
  assert.match(wakeText(cw[0].watcher, cw[0]), /command tuned/);
  const cmdOnMarked = markWatched(cmdOn, { ...cw[0], detail: "exit 1" }, DUE_NOW);
  assert.equal(cmdOnMarked.stopped, true);
  assert.equal(kindLines(cmdOnMarked.text, "fire").length, 1);
  assert.equal(kindLines(cmdOnMarked.text, "stop").length, 1);
  assert.equal(finishedWatches(cmdOnMarked.text, { exitCode: 2, tail: "different", now: DUE_NOW + 1000 }).length, 0);
  assert.deepEqual(checkWatches(cmdOnMarked.text), []);

  // Command: once tuned to once=false dedupes the same result, writes no stop, and wakes on a new result.
  const cmdOff = tuneWatcher(
    addWatcher("", { kind: "command", spec: "echo no", prompt: "old command", label: "old command label", once: true, now: CREATED }).text,
    "w-000001", { prompt: "command live", label: "command live label", once: false }, TUNED_AT,
  ).text;
  const cwOff = finishedWatches(cmdOff, { exitCode: 1, tail: "red", now: DUE_NOW });
  assert.equal(cwOff.length, 1);
  assert.equal(cwOff[0].watcher.prompt, "command live");
  assert.equal(cwOff[0].watcher.label, "command live label");
  assert.equal(cwOff[0].watcher.once, false);
  const cmdOffMarked = markWatched(cmdOff, { ...cwOff[0], detail: "exit 1" }, DUE_NOW);
  assert.equal(cmdOffMarked.stopped, false);
  assert.equal(kindLines(cmdOffMarked.text, "stop").length, 0);
  assert.equal(finishedWatches(cmdOffMarked.text, { exitCode: 1, tail: "red", now: DUE_NOW + 1000 }).length, 0, "same result is one wake");
  const cwNext = finishedWatches(cmdOffMarked.text, { exitCode: 0, tail: "green", now: DUE_NOW + 2000 });
  assert.equal(cwNext.length, 1, "a repeating command watcher wakes on a new result");
  assert.equal(cwNext[0].watcher.prompt, "command live");
  assert.equal(cwNext[0].watcher.once, false);
  assert.deepEqual(checkWatches(cmdOffMarked.text), []);
});

test("R-557 fail-before / pass-after: app filters, successive tunes and both once directions are preserved", () => {
  let appOn = addWatcher("", { kind: "app", spec: "gmail:new-email", prompt: "old app", label: "old app label", filters: { from: "billing@example.com" }, once: false, now: CREATED }).text;
  appOn = tuneWatcher(appOn, "w-000001", { prompt: "app first", filters: { from: "billing@example.com" } }, TUNED_AT).text;
  appOn = tuneWatcher(appOn, "w-000001", { prompt: "app tuned", label: "app label", filters: { from: ["boss@example.com", "ceo@example.com"], label: "urgent" }, once: true }, TUNED_AT + 1000).text;
  const nonmatch = appEventWatches(appOn, { app: "gmail", event: "new-email", id: "a-0", detail: "x", fields: { from: "billing@example.com", label: "urgent" } }, DUE_NOW);
  assert.equal(nonmatch.length, 0, "latest filters replace the old sender");
  const missing = appEventWatches(appOn, { app: "gmail", event: "new-email", id: "a-0b", detail: "x", fields: { from: "boss@example.com" } }, DUE_NOW);
  assert.equal(missing.length, 0, "a missing filtered field never matches");
  const match = appEventWatches(appOn, { app: "gmail", event: "new-email", id: "a-1", detail: "urgent mail", fields: { from: "CEO@example.com", label: " URGENT " } }, DUE_NOW);
  assert.equal(match.length, 1);
  assert.equal(match[0].watcher.prompt, "app tuned");
  assert.equal(match[0].watcher.label, "app label");
  assert.equal(match[0].watcher.once, true);
  assert.match(wakeText(match[0].watcher, match[0]), /app tuned/);
  assert.doesNotMatch(wakeText(match[0].watcher, match[0]), /old app|app first/);
  const appMarked = markWatched(appOn, { ...match[0], detail: "gmail:new-email" }, DUE_NOW);
  assert.equal(appMarked.stopped, true);
  assert.ok(appMarked.text.startsWith(appOn));
  assert.equal(kindLines(appMarked.text, "fire").length, 1);
  assert.equal(kindLines(appMarked.text, "stop").length, 1);
  assert.equal(appEventWatches(appMarked.text, { app: "gmail", event: "new-email", id: "a-2", fields: { from: "boss@example.com", label: "urgent" } }, DUE_NOW + 1000).length, 0);
  assert.deepEqual(checkWatches(appMarked.text), []);

  let appLive = addWatcher("", { kind: "app", spec: "gmail:new-email", prompt: "old app", label: "old app label", filters: { from: "billing@example.com" }, once: true, now: CREATED }).text;
  appLive = tuneWatcher(appLive, "w-000001", { prompt: "app live", label: "app live label", filters: { source: "web" }, once: false }, TUNED_AT).text;
  assert.equal(appEventWatches(appLive, { app: "gmail", event: "new-email", id: "a-3", fields: { from: "billing@example.com" } }, DUE_NOW).length, 0, "new filters do not match old fields");
  const liveMatch = appEventWatches(appLive, { app: "gmail", event: "new-email", id: "a-4", detail: "web mail", fields: { source: "WEB" } }, DUE_NOW);
  assert.equal(liveMatch.length, 1);
  assert.equal(liveMatch[0].watcher.prompt, "app live");
  assert.equal(liveMatch[0].watcher.label, "app live label");
  assert.equal(liveMatch[0].watcher.once, false);
  const appLiveMarked = markWatched(appLive, { ...liveMatch[0], detail: "gmail:new-email" }, DUE_NOW);
  assert.equal(appLiveMarked.stopped, false);
  assert.equal(kindLines(appLiveMarked.text, "fire").length, 1);
  assert.equal(kindLines(appLiveMarked.text, "stop").length, 0);
  assert.equal(appEventWatches(appLiveMarked.text, { app: "gmail", event: "new-email", id: "a-5", fields: { source: "web" } }, DUE_NOW + 1000).length, 1);
  assert.equal(watcherState(appLiveMarked.text).find((w) => w.id === "w-000001").cancelled, false);
  assert.deepEqual(checkWatches(appLiveMarked.text), []);
});

test("R-557 fail-before / pass-after: pause, resume, snooze and terminal stop hold tuned state on every selector", () => {
  const id = "w-000001";
  let sched = addWatcher("", { kind: "schedule", spec: "0 * * * *", prompt: "old prompt", label: "old label", once: false, now: CREATED }).text;
  sched = tuneWatcher(sched, id, { prompt: "held prompt", label: "held label", once: true }, TUNED_AT).text;
  sched = pauseWatcher(sched, id, Date.parse("2026-12-26T08:30:00+08:00")).text;
  assert.equal(dueScheduleWatches(sched, DUE_NOW).length, 0, "paused tuned schedule does not wake");
  sched = resumeWatcher(sched, id, Date.parse("2026-12-26T08:40:00+08:00")).text;
  let sd = dueScheduleWatches(sched, DUE_NOW);
  assert.equal(sd.length, 1);
  assert.equal(sd[0].slot, "2026-12-26T09:00+08:00");
  assert.equal(sd[0].watcher.prompt, "held prompt");
  assert.equal(sd[0].watcher.label, "held label");
  assert.equal(sd[0].watcher.once, true);
  sched = snoozeWatcher(sched, id, HOLD, Date.parse("2026-12-26T08:50:00+08:00")).text;
  assert.equal(dueScheduleWatches(sched, HOLD - 1).length, 0, "snoozed tuned schedule does not wake");
  sd = dueScheduleWatches(sched, DUE_NOW);
  assert.equal(sd.length, 1);
  assert.equal(sd[0].slot, "2026-12-26T10:00+08:00", "slot before snooze hold is skipped, not caught up");
  assert.equal(sd[0].watcher.prompt, "held prompt");
  sched = markWatched(sched, { ...sd[0], detail: "due" }, DUE_NOW).text;
  assert.equal(kindLines(sched, "fire").length, 1);
  assert.equal(kindLines(sched, "stop").length, 1);
  assert.equal(dueScheduleWatches(sched, Date.parse("2026-12-26T11:30:00+08:00")).length, 0);

  let order = addWatcher("", { kind: "order", spec: "404", prompt: "old order", label: "old order label", once: false, now: CREATED }).text;
  order = tuneWatcher(order, id, { prompt: "held order", label: "held order label", once: true }, TUNED_AT).text;
  order = pauseWatcher(order, id, Date.parse("2026-12-26T08:30:00+08:00")).text;
  assert.equal(finishedWatches(order, { orderId: "404", now: DUE_NOW }).length, 0, "paused tuned order does not wake");
  order = resumeWatcher(order, id, Date.parse("2026-12-26T08:40:00+08:00")).text;
  const ow = finishedWatches(order, { orderId: "404", now: DUE_NOW });
  assert.equal(ow.length, 1);
  assert.equal(ow[0].watcher.prompt, "held order");
  assert.equal(ow[0].watcher.label, "held order label");
  assert.equal(ow[0].watcher.once, true);
  order = snoozeWatcher(order, id, HOLD, Date.parse("2026-12-26T08:50:00+08:00")).text;
  assert.equal(finishedWatches(order, { orderId: "404", now: HOLD - 1 }).length, 0, "snoozed tuned order does not wake");
  const owHold = finishedWatches(order, { orderId: "404", now: HOLD });
  assert.equal(owHold.length, 1);
  assert.equal(owHold[0].watcher.prompt, "held order");
  assert.equal(owHold[0].watcher.once, true);
  order = markWatched(order, { ...owHold[0], detail: "exit 0" }, HOLD).text;
  assert.equal(kindLines(order, "stop").length, 1);
  assert.equal(finishedWatches(order, { orderId: "404", now: HOLD + 1000 }).length, 0, "terminal stop ends all wakes");

  // Terminal stop after a tune wins on all five kinds.
  const stoppedCases = [
    { kind: "schedule", spec: "0 * * * *", run: (text) => dueScheduleWatches(text, DUE_NOW) },
    { kind: "order", spec: "505", run: (text) => finishedWatches(text, { orderId: "505", now: DUE_NOW }) },
    { kind: "job", spec: "job-stop", run: (text) => finishedWatches(text, { jobId: "job-stop", status: "failed", exitCode: 1, tail: "x", now: DUE_NOW }) },
    { kind: "command", spec: "echo no", run: (text) => finishedWatches(text, { exitCode: 1, tail: "x", now: DUE_NOW }) },
    { kind: "app", spec: "gmail:new-email", run: (text) => appEventWatches(text, { app: "gmail", event: "new-email", id: "s-1", fields: {} }, DUE_NOW) },
  ];
  for (const item of stoppedCases) {
    let journal = addWatcher("", { kind: item.kind, spec: item.spec, prompt: "old", label: "old", once: false, now: CREATED }).text;
    journal = tuneWatcher(journal, id, { prompt: "tuned before stop", label: "label before stop", once: false }, TUNED_AT).text;
    journal = stopWatcher(journal, id, Date.parse("2026-12-26T08:30:00+08:00")).text;
    assert.equal(item.run(journal).length, 0, `${item.kind}: no wake after terminal stop`);
    assert.deepEqual(checkWatches(journal), [], `${item.kind}: stopped journal stays valid`);
  }
});

test("R-557 fail-before / pass-after: chronological catch-up, caps, fired-slot dedup and once bound", () => {
  const id = "w-000001";
  const lateNow = Date.parse("2026-12-26T12:30:00+08:00");
  let journal = addWatcher("", { kind: "schedule", spec: "0 * * * *", prompt: "old prompt", label: "old label", once: false, now: CREATED }).text;
  journal = tuneWatcher(journal, id, { prompt: "catch up", label: "catch label", once: false }, TUNED_AT).text;
  const all = dueScheduleWatches(journal, lateNow);
  assert.deepEqual(all.map((wake) => wake.slot), ["2026-12-26T09:00+08:00", "2026-12-26T10:00+08:00", "2026-12-26T11:00+08:00", "2026-12-26T12:00+08:00"]);
  for (const wake of all) {
    assert.equal(wake.watcher.prompt, "catch up");
    assert.equal(wake.watcher.label, "catch label");
    assert.equal(wake.watcher.once, false);
  }
  assert.deepEqual(dueScheduleWatches(journal, lateNow, { cap: 2 }).map((wake) => wake.slot), ["2026-12-26T09:00+08:00", "2026-12-26T10:00+08:00"]);
  assert.equal(dueScheduleWatches(journal, lateNow, { cap: 0 }).length, 0);
  journal = markWatched(journal, { ...all[0], detail: "slot" }, Date.parse("2026-12-26T09:00:00+08:00")).text;
  assert.deepEqual(dueScheduleWatches(journal, lateNow, { cap: 2 }).map((wake) => wake.slot), ["2026-12-26T10:00+08:00", "2026-12-26T11:00+08:00"], "fired slot is skipped and cap still applies");
  journal = tuneWatcher(journal, id, { once: true }, TUNED_AT + 1000).text;
  const one = dueScheduleWatches(journal, lateNow);
  assert.equal(one.length, 1, "effective once catches up at most one eligible slot");
  assert.equal(one[0].slot, "2026-12-26T10:00+08:00");
  assert.equal(one[0].watcher.prompt, "catch up");
  assert.equal(one[0].watcher.once, true);
  journal = markWatched(journal, { ...one[0], detail: "slot" }, lateNow).text;
  assert.equal(kindLines(journal, "fire").length, 2);
  assert.equal(kindLines(journal, "stop").length, 1);
  assert.equal(dueScheduleWatches(journal, Date.parse("2026-12-26T13:30:00+08:00")).length, 0);
  assert.deepEqual(checkWatches(journal), []);
});

test("R-557 property: 32 seeded tune sequences yield latest prompt, label and once and one stop only iff once", () => {
  const rng = seeded(557);
  const kinds = ["schedule", "order", "job", "command"];
  for (let i = 0; i < 32; i += 1) {
    const kind = kinds[Math.floor(rng() * kinds.length)];
    const initialOnce = rng() < 0.5;
    const finalOnce = rng() < 0.5;
    const spec = kind === "schedule" ? "0 * * * *" : kind === "order" ? String(100 + i) : kind === "job" ? `job-${i}` : "echo no";
    const added = addWatcher("", { kind, spec, prompt: "old prompt", label: "old label", once: initialOnce, now: CREATED });
    let journal = added.text;
    const id = added.id;
    const tunes = 1 + Math.floor(rng() * 3);
    let expectedPrompt = "old prompt";
    let expectedLabel = "old label";
    let expectedOnce = initialOnce;
    for (let t = 0; t < tunes; t += 1) {
      const patch = { prompt: `prompt ${i}-${t}`, label: rng() < 0.25 ? "" : `label ${i}-${t}` };
      if (t === tunes - 1) patch.once = finalOnce;
      else if (rng() < 0.5) patch.once = rng() < 0.5;
      journal = tuneWatcher(journal, id, patch, TUNED_AT + t * 1000).text;
      expectedPrompt = patch.prompt;
      if (patch.label !== undefined) expectedLabel = patch.label.trim();
      if (patch.once !== undefined) expectedOnce = patch.once;
    }
    const state = watcherState(journal).find((watcher) => watcher.id === id);
    assert.equal(state.prompt, expectedPrompt, `case ${i}: state prompt`);
    assert.equal(state.label, expectedLabel, `case ${i}: state label`);
    assert.equal(state.once, expectedOnce, `case ${i}: state once`);
    let wakes;
    if (kind === "schedule") wakes = dueScheduleWatches(journal, DUE_NOW);
    else if (kind === "order") wakes = finishedWatches(journal, { orderId: spec, now: DUE_NOW });
    else if (kind === "job") wakes = finishedWatches(journal, { jobId: spec, status: "failed", exitCode: 1, tail: "tail", now: DUE_NOW });
    else wakes = finishedWatches(journal, { exitCode: 1, tail: "prop tail", now: DUE_NOW });
    assert.equal(wakes.length, kind === "schedule" ? (expectedOnce ? 1 : 2) : 1, `case ${i} ${kind}: wake count`);
    for (const wake of wakes) {
      assert.equal(wake.watcher.prompt, expectedPrompt, `case ${i}: wake prompt`);
      assert.equal(wake.watcher.label, expectedLabel, `case ${i}: wake label`);
      assert.equal(wake.watcher.once, expectedOnce, `case ${i}: wake once`);
      assert.match(wakeText(wake.watcher, wake), new RegExp(escapeRe(expectedPrompt)), `case ${i}: wake text prompt`);
    }
    let marked = journal;
    for (const wake of wakes) marked = markWatched(marked, { ...wake, detail: "prop" }, DUE_NOW).text;
    assert.ok(marked.startsWith(journal), `case ${i}: old journal prefix stays byte for byte`);
    assert.equal(kindLines(marked, "fire").length, wakes.length, `case ${i}: fire count`);
    assert.equal(kindLines(marked, "stop").length, expectedOnce ? 1 : 0, `case ${i}: stop count iff once`);
    assert.deepEqual(checkWatches(marked), [], `case ${i}: journal stays valid`);
    const after = watcherState(marked).find((watcher) => watcher.id === id);
    assert.equal(after.cancelled, expectedOnce, `case ${i}: terminal iff once`);
    if (!expectedOnce) assert.equal(isLiveWatch(after, DUE_NOW), true, `case ${i}: repeating watcher stays live`);
    if (kind === "schedule" && !expectedOnce) {
      const later = dueScheduleWatches(marked, Date.parse("2026-12-26T13:30:00+08:00"));
      assert.ok(later.length >= 1, `case ${i}: next repeating slot wakes`);
      assert.equal(later[0].slot, "2026-12-26T11:00+08:00", `case ${i}: first new slot`);
      for (const wake of later) {
        assert.equal(wake.watcher.prompt, expectedPrompt);
        assert.equal(wake.watcher.once, false);
      }
    }
  }
});

test("R-557 hot path, docs and embedded mirror keep unrelated watcher records unparsed", () => {
  let journal = addWatcher("", { kind: "schedule", spec: "0 * * * *", prompt: "old sched", label: "old", once: false, now: CREATED }).text;
  const schedId = "w-000001";
  journal = addWatcher(journal, { kind: "order", spec: "303", prompt: "order", now: CREATED }).text;
  journal = addWatcher(journal, { kind: "command", spec: "echo no", prompt: "cmd", now: CREATED }).text;
  journal = addWatcher(journal, { kind: "job", spec: "job-1", prompt: "job", now: CREATED }).text;
  journal = addWatcher(journal, { kind: "app", spec: "gmail:new-email", prompt: "app", now: CREATED }).text;
  journal = tuneWatcher(journal, schedId, { prompt: "new sched", label: "new label", once: true }, TUNED_AT).text;
  const originalParse = JSON.parse;
  let seen = [];
  JSON.parse = function wrapped(text, ...rest) {
    seen.push(String(text));
    return originalParse.call(JSON, text, ...rest);
  };
  try {
    const due = dueScheduleWatches(journal, DUE_NOW);
    assert.equal(due.length, 1);
    assert.equal(due[0].watcher.prompt, "new sched");
  } finally {
    JSON.parse = originalParse;
  }
  assert.ok(seen.some((line) => line.startsWith('{"kind":"schedule"')), "schedule path parses the eligible record");
  assert.ok(seen.some((line) => line.startsWith('{"kind":"tune"')), "schedule path parses tune events");
  for (const kind of ["order", "command", "job", "app"]) {
    assert.equal(seen.some((line) => line.startsWith(`{"kind":"${kind}"`)), false, `schedule path does not parse ${kind} watcher records`);
  }
  seen = [];
  JSON.parse = function wrapped(text, ...rest) {
    seen.push(String(text));
    return originalParse.call(JSON, text, ...rest);
  };
  try {
    const wakes = finishedWatches(journal, { orderId: "303", now: DUE_NOW });
    assert.equal(wakes.find((wake) => wake.id === "w-000002").watcher.prompt, "order");
    assert.ok(wakes.some((wake) => wake.id === "w-000003"), "command watcher still sees an order finish as before");
  } finally {
    JSON.parse = originalParse;
  }
  for (const kind of ["schedule", "app"]) {
    assert.equal(seen.some((line) => line.startsWith(`{"kind":"${kind}"`)), false, `finished path does not parse ${kind} watcher records`);
  }
  const docs = readFileSync(join(ROOT, "docs", "ava-watchers.md"), "utf8");
  assert.match(docs, /latest tune/);
  const sdk = readFileSync(join(ROOT, "packages", "avante-engine-sdk", "src", "watchers.js"), "utf8");
  const embedded = readFileSync(join(ROOT, "packages", "avante-embedded", "src", "watchers.js"), "utf8");
  assert.equal(embedded, sdk, "embedded watcher mirror matches the SDK source");
  const manifest = JSON.parse(readFileSync(join(ROOT, "packages", "avante-embedded", "embedded.manifest.json"), "utf8"));
  assert.ok(manifest.files["src/watchers.js"], "manifest includes the watcher mirror");
});
