#!/usr/bin/env node
/* R-578: one documented reminder operation per invocation, before journal I/O. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { addReminder, reminderState } from "../packages/avante-engine-sdk/src/reminders.js";
import { cliHelpText } from "./lib/ava-cli-help.mjs";

const CLI = fileURLToPath(new URL("./ava-remind.mjs", import.meta.url));
const NOW_TEXT = "2026-12-31T10:00:00+08:00";
const NOW = Date.parse(NOW_TEXT);
const CREATED = NOW - 24 * 60 * 60 * 1000;
const ID = "r-000002";

function seedJournal() {
  const due = addReminder("", { text: "synthetic due", when: NOW, now: CREATED });
  return addReminder(due.text, {
    text: "synthetic future", prompt: "synthetic prompt", when: NOW + 60 * 60 * 1000, now: CREATED,
  }).text;
}

const NEGATED_ALIASES = [
  ["--list", "-no-list", "/remind in 2 hours synthetic only"],
  ["--list", "---no-list", "/remind cancel r-000002"],
  ["--check", "---no-check", "/remind cancel r-000002"],
  ["-no-list", "--cancel", ID],
  ["---no-list", "--cancel", ID],
  ["----no-due", "--list"],
  ["-no-list"],
];

const INVALID = [
  ["--list", "false", "--cancel", ID],
  ["--list", "--no-list", "--cancel", ID],
  ["--list", "--due"],
  ["--check", "--next", ID],
  ["--list", "--list=false"],
  ["--list", "--list"],
  ["--list", "--cancel", ID],
  ["--list", "true"],
  ["--list=false"],
  ["--list=unknown"],
  ["--due", "false"],
  ["--check=true"],
  ["--no-list"],
  ["--no-cancel", ID],
  ["--cancel=" + ID, "--list"],
  ["--cancel", ID, "--cancel", "r-000001"],
  ["--edit", ID, "--text", "fixture edit", "--snooze", ID],
  ["--add", "in 2 hours", "fixture addition", "--due"],
  ...NEGATED_ALIASES,
];

// This preload observes the actual CLI's named fs imports, including an
// existence check. It throws before any access to the disposable journal.
function forbidJournalAccess(file) {
  const code = [
    'import fs from "node:fs";',
    'import { syncBuiltinESMExports } from "node:module";',
    'import { fileURLToPath } from "node:url";',
    'import { dirname } from "node:path";',
    'const journal = ' + JSON.stringify(file) + ';',
    'const journalAccess = ["existsSync", "statSync", "lstatSync", "accessSync", "readFileSync", "writeFileSync", "appendFileSync", "openSync", "mkdirSync"];',
    'for (const name of journalAccess) {',
    '  const original = fs[name];',
    '  fs[name] = function (target, ...args) {',
    '    const path = target instanceof URL ? fileURLToPath(target) : String(target);',
    '    if (path === journal || (name === "mkdirSync" && path === dirname(journal))) {',
    '      throw new Error("R578-JOURNAL-ACCESS:" + name);',
    '    }',
    '    return original.call(this, target, ...args);',
    '  };',
    '}',
    'syncBuiltinESMExports();',
  ].join("\n");
  return "data:text/javascript;base64," + Buffer.from(code).toString("base64");
}

function run(file, args, { guard = false } = {}) {
  return spawnSync(process.execPath, [
    ...(guard ? ["--import", forbidJournalAccess(file)] : []),
    CLI, "--file", file, "--now", NOW_TEXT, ...args,
  ], { encoding: "utf8" });
}

function assertDenied(result, args) {
  const label = JSON.stringify(args);
  assert.equal(result.status, 2, label + ": " + result.stderr);
  assert.match(result.stderr, /^usage: ava-remind: choose one primary operation\b/m, label);
  assert.doesNotMatch(result.stderr, /R578-JOURNAL-ACCESS:/, label);
  assert.equal(result.stdout, "", label + ": no action receipt");
}

test("R-578 actual CLI rejects conflicting, duplicate, negated or boolean-valued operations before journal access", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-remind-operations-"));
  try {
    const existing = join(root, "existing.jsonl");
    const missing = join(root, "missing.jsonl");
    const seed = Buffer.from(seedJournal());
    writeFileSync(existing, seed);

    // Control: the sentinel really intercepts the actual CLI's existence read.
    const ordinary = run(existing, ["--list"], { guard: true });
    assert.notEqual(ordinary.status, 0);
    assert.match(ordinary.stderr, /R578-JOURNAL-ACCESS:existsSync/);

    for (const args of INVALID) {
      assertDenied(run(existing, args, { guard: true }), args);
      assertDenied(run(missing, args, { guard: true }), args);
      assert.deepEqual(readFileSync(existing), seed, JSON.stringify(args));
      assert.equal(existsSync(missing), false, JSON.stringify(args));
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-578 actual CLI leaves disposable journal bytes unchanged and emits no receipt on invalid operations", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-remind-operations-bytes-"));
  try {
    const file = join(root, "existing.jsonl");
    const missing = join(root, "missing.jsonl");
    const seed = Buffer.from(seedJournal());
    // The original cancellation and inherited fire regressions must also fail
    // closed without a preload, with the real file and an absent file.
    for (const args of [...INVALID.slice(0, 7), ...NEGATED_ALIASES]) {
      writeFileSync(file, seed);
      assertDenied(run(file, args), args);
      assert.deepEqual(readFileSync(file), seed, JSON.stringify(args));
      assertDenied(run(missing, args), args);
      assert.equal(existsSync(missing), false, JSON.stringify(args));
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-578 documented single read operations, help and terminator preserve read-only journal behavior", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-remind-operations-read-"));
  try {
    const file = join(root, "existing.jsonl");
    const missing = join(root, "missing.jsonl");
    const seed = Buffer.from(seedJournal());
    writeFileSync(file, seed);
    for (const [args, expected] of [
      [["--list"], /r-000001[\s\S]*r-000002/],
      [["--list", "--status", "active"], /r-000002[\s\S]*1 of 2 reminder\(s\)/],
      [["--list", "--", "--due"], /r-000001[\s\S]*r-000002/],
      [["--list", "--", "--help"], /r-000001[\s\S]*r-000002/],
      [["--list", "--", "-no-list"], /r-000001[\s\S]*r-000002/],
      [["--check"], /well-formed/],
      [["--next", ID], /2026-12-31T11:00:00\+08:00/],
    ]) {
      const result = run(file, args);
      assert.equal(result.status, 0, JSON.stringify(args) + ": " + result.stderr);
      assert.match(result.stdout, expected);
      assert.deepEqual(readFileSync(file), seed, JSON.stringify(args));
    }
    for (const args of [["--help"], ["-h"], ["--list", "--help", "--due"]]) {
      for (const target of [file, missing]) {
        const help = run(target, args, { guard: true });
        assert.equal(help.status, 0, help.stderr);
        assert.equal(help.stdout, cliHelpText("remind") + "\n");
        assert.equal(help.stderr, "");
      }
    }
    assert.deepEqual(readFileSync(file), seed);
    assert.equal(existsSync(missing), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-578 documented single write operations, value arguments and positional text retain append-only behavior", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-remind-operations-write-"));
  try {
    const file = join(root, "existing.jsonl");
    const seed = seedJournal();
    function action(args, kind, inspect) {
      writeFileSync(file, seed);
      const result = run(file, args);
      assert.equal(result.status, 0, JSON.stringify(args) + ": " + result.stderr);
      const after = readFileSync(file, "utf8");
      assert.ok(after.startsWith(seed), JSON.stringify(args) + ": append only");
      const appended = after.slice(seed.length).trim().split("\n").map(JSON.parse);
      assert.equal(appended.length, 1);
      assert.equal(appended[0].kind, kind);
      inspect(appended[0], reminderState(after), result);
      return after;
    }

    const fired = action(["--due"], "fire", (record, state, result) => {
      assert.equal(record.id, "r-000001");
      assert.equal(record.slot, "2026-12-31T10:00+08:00");
      assert.equal(JSON.parse(result.stdout).id, record.id);
      assert.deepEqual(state[0].fired, [record.slot]);
    });
    const again = run(file, ["--due"]);
    assert.equal(again.status, 0, again.stderr);
    assert.equal(again.stdout, "");
    assert.equal(readFileSync(file, "utf8"), fired);
    action(["--cancel", ID], "cancel", (record, state) => {
      assert.equal(record.id, ID);
      assert.equal(state[1].cancelled, true);
    });
    action(["--cancel=" + ID], "cancel", record => assert.equal(record.id, ID));
    action(["--snooze", ID, "--until", "in 2 hours"], "snooze", (record, state) => {
      assert.equal(record.id, ID);
      assert.equal(state[1].snoozedUntil, NOW + 2 * 60 * 60 * 1000);
    });
    action(["--edit", ID, "--text=--list"], "edit", record => assert.equal(record.text, "--list"));
    action(["--edit", ID, "--text=-no-list"], "edit", record => assert.equal(record.text, "-no-list"));
    action(["--edit", ID, "--text", "first --due", "--text", "second --cancel", "--prompt", "", "--at", "in 3 hours", "--repeat", "none", "--chat", "fixture"], "edit", (record, state) => {
      assert.equal(record.text, "first --due");
      assert.equal(record.prompt, "");
      assert.equal(state[1].chat, "fixture");
      assert.match(record.when, /2026-12-31T13:00:00\+08:00/);
    });
    action(["--add", "in 2 hours", "fixture text with --due", "--prompt", "false"], "remind", record => {
      assert.equal(record.text, "fixture text with --due");
      assert.equal(record.prompt, "false", "ordinary string value is not a boolean operation");
    });
    action(["--add", "every 0 9 * * *", "fixture packed cron"], "remind", record => {
      assert.equal(record.repeat, "0 9 * * *");
      assert.equal(record.text, "fixture packed cron");
    });
    action(["--add", "every", "0", "9", "*", "*", "*", "fixture sparse cron"], "remind", record => {
      assert.equal(record.repeat, "0 9 * * *");
      assert.equal(record.text, "fixture sparse cron");
    });
    action(["--add", "in 2 hours", "fixture before terminator", "--", "--list"], "remind", record => {
      assert.equal(record.text, "fixture before terminator");
    });
    action(["/remind in 2 hours fixture quoted --due"], "remind", record => {
      assert.equal(record.text, "fixture quoted --due");
    });
    action(["--", "/remind in 2 hours fixture terminated", "--due", "--help"], "remind", record => {
      assert.equal(record.text, "fixture terminated --due --help");
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
