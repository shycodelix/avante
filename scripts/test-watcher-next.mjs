#!/usr/bin/env node
/* R-551 (pass 75): ava-watch --next <id> reports when one watcher fires next.
   The reminder CLI has --next; the watcher CLI did not. This test fails before
   the flag exists and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { AVA_CLI_HELP, cliHelpText } from "./lib/ava-cli-help.mjs";
import { manilaStamp, parseManila } from "../packages/avante-engine-sdk/src/reminders.js";
import { addWatcher, nextWatchFire, pauseWatcher, snoozeWatcher, stopWatcher, watcherState } from "../packages/avante-engine-sdk/src/watchers.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-watch.mjs");
const NOW_TEXT = "2026-12-26T10:30:00+08:00";
const NOW = Date.parse(NOW_TEXT);

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

function runCli(args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
}

test("R-551 fail-before / pass-after: --next prints the schedule's next Manila fire and none for non-schedule or stopped watchers", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-watch-next-"));
  try {
    const file = join(root, "watchers.jsonl");
    let journal = addWatcher("", { kind: "schedule", spec: "0 8 * * *", prompt: "morning look", now: NOW }).text;
    journal = addWatcher(journal, { kind: "order", spec: "101", prompt: "order done", now: NOW }).text;
    writeFileSync(file, journal, "utf8");

    const schedule = watcherState(journal).find((entry) => entry.spec === "0 8 * * *");
    const expected = manilaStamp(nextWatchFire(schedule, NOW));
    const one = runCli(["--next", schedule.id, "--file", file, "--now", NOW_TEXT]);
    assert.equal(one.status, 0, one.stderr);
    assert.equal(one.stderr, "");
    assert.equal(one.stdout, `${expected}\n`);
    assert.equal(readFileSync(file, "utf8"), journal, "--next never writes the journal");

    const order = watcherState(journal).find((entry) => entry.watch === "order");
    const two = runCli(["--next", order.id, "--file", file, "--now", NOW_TEXT]);
    assert.equal(two.status, 0, two.stderr);
    assert.equal(two.stdout, "none\n");
    assert.equal(readFileSync(file, "utf8"), journal, "event watcher --next never writes the journal");

    const stopped = stopWatcher(journal, schedule.id, NOW).text;
    writeFileSync(file, stopped, "utf8");
    const three = runCli(["--next", schedule.id, "--file", file, "--now", NOW_TEXT]);
    assert.equal(three.status, 0, three.stderr);
    assert.equal(three.stdout, "none\n");
    assert.equal(readFileSync(file, "utf8"), stopped, "stopped --next never writes the journal");

    const missing = runCli(["--next", "--file", file]);
    assert.equal(missing.status, 2);
    assert.match(missing.stderr, /--next <id>/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-551 property: --next matches nextWatchFire on 32 seeded watcher states and never mutates the journal", () => {
  const rng = seeded(551);
  const crons = ["0 8 * * *", "*/15 * * * *", "30 6 * * 1-5", "0 0 1 * *", "45 23 * * 0"];
  const root = mkdtempSync(join(tmpdir(), "ava-watch-next-prop-"));
  try {
    const file = join(root, "watchers.jsonl");
    for (let i = 0; i < 32; i += 1) {
      const kind = i % 5 === 0 ? "order" : i % 7 === 0 ? "command" : "schedule";
      const spec = kind === "schedule" ? crons[Math.floor(rng() * crons.length)] : kind === "order" ? String(100 + i) : `node -e "process.exit(${i % 2})"`;
      let journal = addWatcher("", { kind, spec, prompt: `watcher ${i}`, now: NOW }).text;
      const id = watcherState(journal)[0].id;
      const action = i % 9;
      if (kind === "schedule" && action === 1) journal = pauseWatcher(journal, id, NOW).text;
      if (kind === "schedule" && action === 2) journal = stopWatcher(journal, id, NOW).text;
      if (kind === "schedule" && action === 3) journal = snoozeWatcher(journal, id, "in 2 hours", NOW).text;
      const watcher = watcherState(journal).find((entry) => entry.id === id);
      const at = nextWatchFire(watcher, NOW);
      const expected = at ? `${manilaStamp(at)}\n` : "none\n";
      writeFileSync(file, journal, "utf8");
      const run = runCli(["--next", id, "--file", file, "--now", NOW_TEXT]);
      assert.equal(run.status, 0, `state ${i}: ${run.stderr}`);
      assert.equal(run.stderr, "", `state ${i} writes no stderr`);
      assert.equal(run.stdout, expected, `state ${i} ${kind} ${spec}`);
      assert.equal(readFileSync(file, "utf8"), journal, `state ${i} leaves journal bytes unchanged`);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-551 help and docs: --next is documented and handled in both directions", () => {
  const help = cliHelpText("watch");
  assert.equal(help, AVA_CLI_HELP.watch.body.trimEnd());
  assert.match(help, /--next <id> \[--now <ISO time>\]/);
  assert.match(help, /--next <id>\s+print the next fire for one watcher, or none/);
  assert.ok(readFileSync(CLI, "utf8").includes('"next"'), "CLI names the next flag");
  assert.match(readFileSync(join(ROOT, "docs", "ava-watchers.md"), "utf8"), /--next <id>/);
  const missing = runCli(["--next", "w-999999", "--now", NOW_TEXT]);
  assert.equal(missing.status, 0, missing.stderr);
  assert.equal(missing.stdout, "none\n");
  assert.equal(parseManila(NOW_TEXT), NOW);
});
