#!/usr/bin/env node
/* R-521 (pass 89): real --help output for ava-watch and ava-remind. Help
   exits 0, reads and writes no journal, and documents every flag each script
   handles. The scripts and help text are cross-checked both ways. The CLI is
   run as a real subprocess. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { AVA_CLI_HELP, cliHelpText, isHelpRequest } from "./lib/ava-cli-help.mjs";
import { addWatcher } from "../packages/avante-engine-sdk/src/watchers.js";
import { addReminder } from "../packages/avante-engine-sdk/src/reminders.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = {
  watch: join(ROOT, "scripts", "ava-watch.mjs"),
  remind: join(ROOT, "scripts", "ava-remind.mjs"),
};
const NOW_TEXT = "2026-12-26T10:30:00+08:00";
const NOW = Date.parse(NOW_TEXT);

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function flagsInScript(name) {
  const source = readFileSync(CLI[name], "utf8");
  const found = new Set();
  for (const match of source.matchAll(/\b(?:has|arg)\(\s*["']([a-z][a-z0-9-]*)["']/g)) found.add(match[1]);
  const valueFlags = /const VALUE_FLAGS = new Set\(\[([\s\S]*?)\]\)/.exec(source);
  if (valueFlags) for (const match of valueFlags[1].matchAll(/["']([a-z][a-z0-9-]*)["']/g)) found.add(match[1]);
  return [...found].map((flag) => `--${flag}`);
}

function helpFlags(text) {
  return [...new Set(text.match(/--[a-z][a-z0-9-]*/g) || [])].sort();
}

function seedJournals(root) {
  mkdirSync(join(root, "memory"), { recursive: true });
  const watchFile = join(root, "memory", "watchers.jsonl");
  const remindFile = join(root, "memory", "reminders.jsonl");
  writeFileSync(watchFile, addWatcher("", { kind: "schedule", spec: "0 * * * *", prompt: "hourly look", now: NOW }).text);
  writeFileSync(remindFile, addReminder("", { text: "call mum", when: "2026-12-26 15:00", now: NOW }).text);
  return { watchFile, remindFile };
}

test("R-521 help text is complete, deterministic, and matches every handled script flag both ways", () => {
  assert.equal(isHelpRequest(["--help"]), true);
  assert.equal(isHelpRequest(["-h"]), true);
  assert.equal(isHelpRequest(["--list", "--help"]), true);
  assert.equal(isHelpRequest(["--list"]), false);
  assert.equal(isHelpRequest([]), false);
  assert.deepEqual(Object.keys(AVA_CLI_HELP).sort(), ["remind", "watch"]);
  assert.equal(cliHelpText("watch"), cliHelpText("watch"), "help is deterministic");
  assert.equal(cliHelpText("remind"), cliHelpText("remind"), "help is deterministic");
  assert.throws(() => cliHelpText("unknown"), /unknown CLI help/);

  for (const name of ["watch", "remind"]) {
    const help = cliHelpText(name);
    assert.match(help, new RegExp(`^ava-${name} — `), "help names the CLI");
    assert.match(help, /^Usage:/m, "help has a Usage section");
    assert.match(help, /^Commands:/m, "help has a Commands section");
    assert.match(help, /^Examples:/m, "help has an Examples section");
    assert.match(help, /-h, --help/, "help names both help spellings");
    const handled = flagsInScript(name);
    assert.ok(handled.length >= 8, `${name} has handled flags`);
    for (const flag of handled) assert.ok(help.includes(flag), `${name} help documents handled flag ${flag}`);
    const documented = helpFlags(help);
    const source = readFileSync(CLI[name], "utf8");
    for (const flag of documented) {
      const bare = flag.slice(2);
      const used = source.includes(flag) || new RegExp(`["']${bare}["']`).test(source);
      assert.ok(used, `${name} script handles documented flag ${flag}`);
    }
  }
  assert.match(cliHelpText("watch"), /--status active\|paused\|snoozed\|stopped/);
  assert.match(cliHelpText("watch"), /--kind order\|schedule\|command\|app\|job/);
  assert.match(cliHelpText("watch"), /--snooze <id> --until/);
  assert.match(cliHelpText("remind"), /--snooze <id> --until/);
  assert.match(cliHelpText("remind"), /--repeat/);
});

test("R-521 property: seeded help flag placements always exit 0 with pure help text and leave both journals untouched", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-cli-help-prop-"));
  try {
    const { watchFile, remindFile } = seedJournals(root);
    const rng = seeded(521);
    const flags = ["--help", "-h"];
    const noise = [
      ["--list"],
      ["--list", "--status", "active"],
      ["--add-schedule", "0 * * * *", "--prompt", "should not add"],
      ["--add", "in 2 hours", "should not add"],
      ["--stop", "w-000001"],
      ["--cancel", "r-000001"],
      ["--now", NOW_TEXT],
    ];
    for (let i = 0; i < 24; i += 1) {
      const name = i % 2 ? "remind" : "watch";
      const file = name === "watch" ? watchFile : remindFile;
      const before = readFileSync(file, "utf8");
      const helpFlag = flags[Math.floor(rng() * flags.length)];
      const extra = noise[Math.floor(rng() * noise.length)];
      const args = rng() < 0.5 ? [helpFlag, ...extra, "--file", file] : [...extra, helpFlag, "--file", file];
      const run = spawnSync(process.execPath, [CLI[name], ...args], { encoding: "utf8" });
      assert.equal(run.status, 0, `${name} ${args.join(" ")}: ${run.stderr}`);
      assert.equal(run.stdout.trimEnd(), cliHelpText(name), "stdout is exactly the shared help text");
      assert.equal(run.stderr, "", "help writes no stderr");
      assert.equal(readFileSync(file, "utf8"), before, "help never changes the journal");
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-521 real CLI --help and -h exit 0, print commands and examples, create no journal and keep no-arg usage exit 2", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-cli-help-cli-"));
  try {
    const { watchFile, remindFile } = seedJournals(root);
    for (const name of ["watch", "remind"]) {
      const file = name === "watch" ? watchFile : remindFile;
      const before = readFileSync(file, "utf8");
      for (const flag of ["--help", "-h"]) {
        const run = spawnSync(process.execPath, [CLI[name], flag, "--file", file], { encoding: "utf8" });
        assert.equal(run.status, 0, `${name} ${flag}: ${run.stderr}`);
        assert.equal(run.stdout, `${cliHelpText(name)}\n`);
        assert.equal(run.stderr, "");
        assert.equal(readFileSync(file, "utf8"), before, `${name} ${flag} leaves journal bytes unchanged`);
      }
      const noArgs = spawnSync(process.execPath, [CLI[name], "--file", file], { encoding: "utf8" });
      assert.equal(noArgs.status, 2);
      assert.match(noArgs.stderr, new RegExp(`usage: ava-${name}`));
      assert.equal(readFileSync(file, "utf8"), before, "no-arg usage writes nothing");
      const missing = join(root, `missing-${name}.jsonl`);
      const cold = spawnSync(process.execPath, [CLI[name], "--help", "--file", missing], { encoding: "utf8" });
      assert.equal(cold.status, 0, cold.stderr);
      assert.equal(cold.stdout, `${cliHelpText(name)}\n`);
      assert.ok(!existsSync(missing), "help on a missing journal creates no file");
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
