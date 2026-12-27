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
import { addWatcher, tuneWatcher, watcherState } from "../packages/avante-engine-sdk/src/watchers.js";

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
