#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-watch — a wake that comes from nothing at all.

     node scripts/ava-watch.mjs --add-order 101 --prompt "say what the order did"
     node scripts/ava-watch.mjs --add-schedule "every 30 minutes, 5 fields" --prompt "say what moved"
     node scripts/ava-watch.mjs --add-command "npm test" --prompt "report a red test"
     node scripts/ava-watch.mjs --list
     node scripts/ava-watch.mjs --stop w-000001
     node scripts/ava-watch.mjs --due --now 2026-12-14T09:00:30+08:00
     node scripts/ava-watch.mjs --finished 101 0 "the tail of the run"
     node scripts/ava-watch.mjs --run        run the command watchers once
     node scripts/ava-watch.mjs --check

   `--due` prints one JSON line per schedule wake and writes its slot. `--finished`
   prints one JSON line per order or command wake. Both write the fire, so a
   second call is quiet.

   memory/watchers.jsonl is append-only: a watcher line, a fire line, a stop line.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  WATCHERS_PATH, addWatcher, checkWatches, cutTail, describeWatcher, dueScheduleWatches, finishedWatches, markWatched,
  runCommand, stopWatcher, wakeText, watcherState,
} from "../packages/avante-engine-sdk/src/watchers.js";
import { manilaStamp, parseManila } from "../packages/avante-engine-sdk/src/reminders.js";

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

const VALUE_FLAGS = new Set(["file", "now", "prompt", "label", "add-order", "add-schedule", "add-command", "stop", "finished"]);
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

const file = arg("file", "") || WATCHERS_FILE;
const journal = readWatchers(file);
const now = arg("now") ? parseManila(arg("now")) || Date.now() : Date.now();

/** Print the wake as JSON, and write its fire. */
function emit(text, wake) {
  const detail = wake.event ? `exit ${wake.event.exitCode}` : `slot ${wake.slot}`;
  const out = markWatched(text, { ...wake, detail });
  console.log(JSON.stringify({ id: wake.id, kind: wake.watcher.kind, prompt: wake.watcher.prompt, slot: wake.slot, wake: wakeText(wake.watcher, wake) }));
  return out.text;
}

if (has("add-order") || has("add-schedule") || has("add-command")) {
  const kind = has("add-order") ? "order" : has("add-schedule") ? "schedule" : "command";
  const spec = arg(kind === "order" ? "add-order" : kind === "schedule" ? "add-schedule" : "add-command");
  const prompt = arg("prompt");
  const out = addWatcher(journal, { kind, spec, prompt, label: arg("label"), once: has("once"), now });
  save(out.text, file);
  console.log(`${out.id} watching ${kind} ${spec}: ${prompt || "(no prompt)"}${has("once") ? ", once" : ""}`);
} else if (has("list")) {
  const state = watcherState(journal);
  if (!state.length) console.log("no watchers yet");
  for (const watcher of state) console.log(describeWatcher(watcher));
} else if (has("stop")) {
  const id = arg("stop");
  const out = stopWatcher(journal, id, now);
  if (out.created) save(out.text, file);
  console.log(out.created ? `${id} is stopped. It will not fire again.` : `No change: ${out.reason}.`);
} else if (has("due")) {
  const due = dueScheduleWatches(journal, now);
  let text = journal;
  for (const wake of due) text = emit(text, wake);
  if (text !== journal) save(text, file);
  console.error(`ava-watch: ${due.length} schedule wake(s) at ${manilaStamp(now)}`);
} else if (has("finished")) {
  const at = process.argv.indexOf("--finished");
  const orderId = process.argv[at + 1] || "";
  const exitCode = Number(process.argv[at + 2] || 0);
  const tail = process.argv[at + 3] || "";
  const wakes = finishedWatches(journal, { orderId, exitCode, tail, now });
  let text = journal;
  for (const wake of wakes) text = emit(text, wake);
  if (text !== journal) save(text, file);
  console.error(`ava-watch: ${wakes.length} wake(s) for order ${orderId || "(any)"} exit ${exitCode}`);
} else if (has("run")) {
  const commands = watcherState(journal).filter((watcher) => watcher.watch === "command" && !watcher.cancelled);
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
    console.error('usage: ava-watch --add-order <id> --add-schedule "<5-field cron>" --add-command "<shell>" --prompt "..." | --list | --stop <id> | --due | --finished <order> <exit> "<tail>" | --run | --check');
    process.exit(2);
  }
  console.log(cutTail(tail));
}
