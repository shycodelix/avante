#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-watch — a wake that comes from nothing at all.

     node scripts/ava-watch.mjs --add-order 101 --prompt "say what the order did"
     node scripts/ava-watch.mjs --add-schedule "every 30 minutes, 5 fields" --prompt "say what moved"
     node scripts/ava-watch.mjs --add-command "npm test" --prompt "report a red test"
     node scripts/ava-watch.mjs --list [--status active|paused|snoozed|stopped] [--kind order|schedule|command|app|job]
     node scripts/ava-watch.mjs --stop w-000001
     node scripts/ava-watch.mjs --snooze w-000001 --until "in 2 hours"
     node scripts/ava-watch.mjs --next w-000001 [--now 2026-12-14T09:00:30+08:00]
     node scripts/ava-watch.mjs --due --now 2026-12-14T09:00:30+08:00
     node scripts/ava-watch.mjs --finished 101 0 "the tail of the run"
     node scripts/ava-watch.mjs --run        run the command watchers once
     node scripts/ava-watch.mjs --check
     node scripts/ava-watch.mjs --help

   `--due` prints one JSON line per schedule wake and writes its slot. `--finished`
   prints one JSON line per order or command wake. Both write the fire, so a
   second call is quiet.

   memory/watchers.jsonl is append-only: a watcher line, a fire line, a stop line.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  APP_WATCH_EVENTS, WATCHERS_PATH, addWatcher, appEventWatches, checkWatches, cutTail, describeWatcher, dueScheduleWatches,
  filterWatchers, finishedWatches, isLiveWatch, markWatched, nextWatchFire, pauseWatcher, resumeWatcher, runCommand, snoozeWatcher, stopWatcher, tuneWatcher, wakeText, watcherState,
} from "../packages/avante-engine-sdk/src/watchers.js";
import { manilaStamp, parseManila } from "../packages/avante-engine-sdk/src/reminders.js";
import { cliHelpText, isHelpRequest } from "./lib/ava-cli-help.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const WATCHERS_FILE = join(ROOT, WATCHERS_PATH);

/** The journal as text, or empty when there is none yet. */
export function readWatchers(file = WATCHERS_FILE) {
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

function save(text, file = WATCHERS_FILE) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text, "utf8");
}

const VALUE_FLAGS = new Set(["file", "now", "prompt", "label", "filters", "add-order", "add-schedule", "add-command", "add-app", "add-job", "stop", "pause", "resume", "tune", "snooze", "until", "next", "finished", "job", "status", "kind", "question", "app-event", "id", "detail", "fields"]);
const has = (name) => process.argv.includes(`--${name}`);
function arg(name, fallback = "") {
  const at = process.argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = process.argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}
function freeArgs() {
  const out = [];
  for (let i = 2; i < process.argv.length; i += 1) {
    const part = process.argv[i];
    if (part.startsWith("--")) {
      if (VALUE_FLAGS.has(part.slice(2))) i += 1;
      continue;
    }
    out.push(part);
  }
  return out;
}

if (isHelpRequest(process.argv.slice(2))) {
  console.log(cliHelpText("watch"));
  process.exit(0);
}

const file = arg("file", "") || WATCHERS_FILE;
const journal = readWatchers(file);
const now = arg("now") ? parseManila(arg("now")) || Date.now() : Date.now();

/** Print the wake as JSON, and write its fire. */
function emit(text, wake) {
  const detail = wake.event?.app
    ? `${wake.event.app}:${wake.event.event}`
    : wake.event && (wake.event.jobId || wake.event.orderId)
      ? wake.event.jobId ? `${wake.event.status || "finished"}` : `exit ${wake.event.exitCode}`
      : `slot ${wake.slot}`;
  const out = markWatched(text, { ...wake, detail });
  console.log(JSON.stringify({ id: wake.id, kind: wake.watcher.kind, prompt: wake.watcher.prompt, slot: wake.slot, wake: wakeText(wake.watcher, wake) }));
  return out.text;
}

function jsonArg(name, fallback = {}) {
  const raw = arg(name);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`--${name} must be JSON`);
  }
}

if (has("add-order") || has("add-schedule") || has("add-command") || has("add-app") || has("add-job")) {
  const kind = has("add-order") ? "order" : has("add-schedule") ? "schedule" : has("add-command") ? "command" : has("add-app") ? "app" : "job";
  const flagName = kind === "order" ? "add-order" : kind === "schedule" ? "add-schedule" : kind === "command" ? "add-command" : kind === "app" ? "add-app" : "add-job";
  const spec = arg(flagName);
  const prompt = arg("prompt");
  const filters = has("filters") ? jsonArg("filters") : null;
  let out;
  try {
    out = addWatcher(journal, { kind, spec, prompt, filters, label: arg("label"), once: has("once"), now });
  } catch (error) {
    console.error(`ava-watch: ${error.message}`);
    process.exit(1);
  }
  save(out.text, file);
  const next = out.next ? `; next ${manilaStamp(out.next).slice(0, 16).replace("T", " ")} Manila` : "";
  console.log(`${out.id} watching ${kind} ${spec}: ${prompt || "(no prompt)"}${has("once") ? ", once" : ""}${next}`);
} else if (has("list")) {
  const status = arg("status").trim().toLowerCase();
  const kind = arg("kind").trim().toLowerCase();
  const usage = "usage: ava-watch --list [--status active|paused|snoozed|stopped] [--kind order|schedule|command|app|job]";
  if (has("status") && !status) {
    console.error(usage);
    process.exit(2);
  }
  if (has("kind") && !kind) {
    console.error(usage);
    process.exit(2);
  }
  const state = watcherState(journal);
  let shown = state;
  try {
    shown = filterWatchers(state, { status, kind, now });
  } catch (error) {
    console.error(`ava-watch: ${error.message}`);
    process.exit(2);
  }
  if (!state.length) console.log("no watchers yet");
  for (const watcher of shown) {
    const next = nextWatchFire(watcher, now);
    console.log(`${describeWatcher(watcher, now)}${next ? ` · next ${manilaStamp(next).slice(0, 16).replace("T", " ")} Manila` : ""}`);
  }
  if (state.length && (status || kind)) {
    const parts = [];
    if (kind) parts.push(`kind ${kind}`);
    if (status) parts.push(`status ${status}`);
    console.log(`${shown.length} of ${state.length} watcher(s) match ${parts.join(" and ")}.`);
  }
} else if (has("next")) {
  const id = arg("next");
  if (!id) {
    console.error("usage: ava-watch --next <id> [--now <ISO time>]");
    process.exit(2);
  }
  const watcher = watcherState(journal).find((entry) => entry.id === id);
  const at = watcher ? nextWatchFire(watcher, now) : 0;
  console.log(at ? manilaStamp(at) : "none");
} else if (has("stop")) {
  const id = arg("stop");
  const out = stopWatcher(journal, id, now);
  if (out.created) save(out.text, file);
  console.log(out.created ? `${id} is stopped. It will not fire again.` : `No change: ${out.reason}.`);
} else if (has("pause")) {
  const id = arg("pause");
  const out = pauseWatcher(journal, id, now);
  if (out.created) save(out.text, file);
  console.log(out.created ? `${id} is paused. Resume it any time.` : `No change: ${out.reason}.`);
} else if (has("resume")) {
  const id = arg("resume");
  const out = resumeWatcher(journal, id, now);
  if (out.created) save(out.text, file);
  console.log(out.created ? `${id} is resumed.` : `No change: ${out.reason}.`);
} else if (has("snooze")) {
  const id = arg("snooze");
  if (!id) {
    console.error("usage: ava-watch --snooze <id> --until \"<Manila time or in 2 hours>\"");
    process.exit(2);
  }
  const when = arg("until") || "in 1 hour";
  try {
    const out = snoozeWatcher(journal, id, when, now);
    if (out.created) save(out.text, file);
    console.log(out.created ? `${id} is snoozed until ${manilaStamp(out.until).slice(0, 16).replace("T", " ")} Manila.` : `No change: ${out.reason}.`);
  } catch (error) {
    console.error(`ava-watch: ${error.message}`);
    process.exit(1);
  }
} else if (has("tune")) {
  const id = arg("tune");
  const patch = {};
  if (has("prompt")) patch.prompt = arg("prompt");
  if (has("filters")) patch.filters = jsonArg("filters");
  if (has("label")) patch.label = arg("label");
  if (has("once")) patch.once = !["false", "0", "no", "off"].includes(arg("once", "").trim().toLowerCase());
  const out = tuneWatcher(journal, id, patch, now);
  if (out.created) save(out.text, file);
  console.log(out.created ? `${id} is retuned.` : `No change: ${out.reason}.`);
} else if (has("due")) {
  const due = dueScheduleWatches(journal, now);
  let text = journal;
  for (const wake of due) text = emit(text, wake);
  if (text !== journal) save(text, file);
  console.error(`ava-watch: ${due.length} schedule wake(s) at ${manilaStamp(now)}`);
} else if (has("app-event")) {
  const [app, event] = String(arg("app-event")).split(":");
  const fields = jsonArg("fields", {});
  const wakes = appEventWatches(journal, { app, event, id: arg("id"), detail: arg("detail"), fields }, now);
  let text = journal;
  for (const wake of wakes) text = emit(text, wake);
  if (text !== journal) save(text, file);
  console.error(`ava-watch: ${wakes.length} app wake(s) for ${app}:${event}`);
} else if (has("finished")) {
  const at = process.argv.indexOf("--finished");
  const orderId = arg("job") || process.argv[at + 1] || "";
  const exitCode = Number(process.argv[at + 2] || 0);
  const tail = process.argv[at + 3] || "";
  const wakes = finishedWatches(journal, { orderId: arg("job") ? "" : orderId, jobId: arg("job"), status: arg("status"), question: arg("question"), exitCode, tail, now });
  let text = journal;
  for (const wake of wakes) text = emit(text, wake);
  if (text !== journal) save(text, file);
  console.error(`ava-watch: ${wakes.length} wake(s) for order ${orderId || "(any)"} exit ${exitCode}`);
} else if (has("run")) {
  const commands = watcherState(journal).filter((watcher) => watcher.watch === "command" && isLiveWatch(watcher, now));
  let text = journal;
  for (const watcher of commands) {
    const result = runCommand(watcher.spec);
    for (const wake of finishedWatches(text, { orderId: "", exitCode: result.exitCode, tail: result.tail, now })) {
      if (wake.id === watcher.id) text = emit(text, wake);
    }
    console.error(`ava-watch: ${watcher.id} exited ${result.exitCode} in ${result.ms} ms${result.timedOut ? " (capped)" : ""}`);
  }
  if (text !== journal) save(text, file);
} else if (has("check")) {
  const problems = checkWatches(journal);
  if (problems.length) {
    for (const problem of problems) console.error(`ava-watch: ${problem}`);
    process.exit(1);
  }
  const state = watcherState(journal);
  const live = state.filter((watcher) => !watcher.cancelled);
  console.log(`ava-watch: ${WATCHERS_PATH} is well-formed — ${live.length} live of ${state.length}, every fire names a watcher`);
} else {
  const tail = freeArgs().join(" ");
  if (!tail) {
    console.error('usage: ava-watch --add-order <id> --add-schedule "<5-field cron>" --add-command "<shell>" --prompt "..." | --list | --stop <id> | --snooze <id> --until "<time>" | --due | --finished <order> <exit> "<tail>" | --run | --check');
    process.exit(2);
  }
  console.log(cutTail(tail));
}
