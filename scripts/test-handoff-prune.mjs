#!/usr/bin/env node
/* R-589 (pass 98): ava-handoff --prune prunes full handoffs and plans
   separately per chat, keeping the newest `keep` of each kind so plans never
   reduce full handoff retention. The journal folder is a temporary directory. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as handoffCli from "./ava-handoff.mjs";

const { pruneHandoffs } = handoffCli;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-handoff.mjs");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function stamp(minute) {
  return `20261210T${String(Math.floor(minute / 60) % 24).padStart(2, "0")}${String(minute % 60).padStart(2, "0")}00`;
}

/** A store with full handoffs and plans for several chats, plus one non-markdown file. */
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "ava-handoff-prune-"));
  const dir = join(root, "memory", "handoffs");
  mkdirSync(dir, { recursive: true });
  const names = [
    "main-20261210T100000.md",
    "main-20261210T100001.md",
    "main-20261210T100002.md",
    "main-20261210T100000.plan.md",
    "main-20261210T100001.plan.md",
    "main-20261210T100002.plan.md",
    "other-20261210T100000.md",
    "other-20261210T100001.md",
    "other-20261210T100001.plan.md",
    "spare-20261210T100000.md",
    "spare-20261210T100000.plan.md",
    "notes.txt",
  ];
  for (const name of names) writeFileSync(join(dir, name), `# ${name}\n`);
  return { root, dir, names };
}

const list = (dir) => readdirSync(dir).sort();

test("R-589 pruneHandoffs keeps the newest handoff and newest plan per chat and reports deletions", () => {
  assert.equal(typeof pruneHandoffs, "function", "pruneHandoffs is exported");
  const { root, dir } = fixture();
  try {
    const lines = [];
    const result = pruneHandoffs(root, 1, { log: (line) => lines.push(line) });
    assert.equal(result.removed, 5);
    assert.equal(result.keep, 1);
    assert.deepEqual([...result.deleted].sort(), [
      "memory/handoffs/main-20261210T100000.md",
      "memory/handoffs/main-20261210T100000.plan.md",
      "memory/handoffs/main-20261210T100001.md",
      "memory/handoffs/main-20261210T100001.plan.md",
      "memory/handoffs/other-20261210T100000.md",
    ]);
    assert.deepEqual(list(dir), [
      "main-20261210T100002.md",
      "main-20261210T100002.plan.md",
      "notes.txt",
      "other-20261210T100001.md",
      "other-20261210T100001.plan.md",
      "spare-20261210T100000.md",
      "spare-20261210T100000.plan.md",
    ]);
    for (const path of result.deleted) {
      assert.ok(lines.includes(`deleted ${path}`), `prints deleted ${path}`);
      assert.equal(existsSync(join(root, path)), false);
    }
    assert.equal(lines.filter((line) => line.startsWith("deleted ")).length, result.removed);
    assert.ok(lines.at(-1).includes("5 deleted"), "summary names the removed count");
    assert.ok(lines.at(-1).includes("1 kept per chat"), "summary names the kept rule");
    assert.equal(lines.at(-1), "ava-handoff: 5 deleted, 1 kept per chat for handoffs and plans");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-589 plans never reduce full handoff retention and --keep 5 keeps all entries", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-handoff-prune-kinds-"));
  const dir = join(root, "memory", "handoffs");
  try {
    mkdirSync(dir, { recursive: true });
    const names = [
      "alpha-20261210T100000.md",
      "alpha-20261210T100001.md",
      "alpha-20261210T100000.plan.md",
      "alpha-20261210T100001.plan.md",
      "alpha-20261210T100002.plan.md",
      "alpha-20261210T100003.plan.md",
      "alpha-20261210T100004.plan.md",
    ];
    for (const name of names) writeFileSync(join(dir, name), `# ${name}\n`);
    const lines = [];
    const result = pruneHandoffs(root, 2, { log: (line) => lines.push(line) });
    assert.equal(result.removed, 3);
    assert.deepEqual(list(dir), [
      "alpha-20261210T100000.md",
      "alpha-20261210T100001.md",
      "alpha-20261210T100003.plan.md",
      "alpha-20261210T100004.plan.md",
    ], "both full handoffs stay; only the newest 2 plans stay");

    const all = [];
    const kept = pruneHandoffs(root, 5, { log: (line) => all.push(line) });
    assert.equal(kept.removed, 0);
    assert.deepEqual(kept.deleted, []);
    assert.deepEqual(list(dir), [
      "alpha-20261210T100000.md",
      "alpha-20261210T100001.md",
      "alpha-20261210T100003.plan.md",
      "alpha-20261210T100004.plan.md",
    ], "--keep 5 deletes nothing here");
    assert.equal(all.length, 1);
    assert.match(all[0], /0 deleted, 5 kept per chat for handoffs and plans/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-589 real CLI --prune --keep delegates and accepts --root for a temporary store", () => {
  assert.equal(typeof pruneHandoffs, "function", "pruneHandoffs must exist before the CLI is run against a temporary root");
  const { root, dir } = fixture();
  try {
    const run = spawnSync(process.execPath, [CLI, "--prune", "--keep", "1", "--root", root], { encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stderr, "");
    const out = run.stdout.trimEnd().split("\n");
    assert.equal(out.filter((line) => line.startsWith("deleted ")).length, 5);
    for (const name of [
      "memory/handoffs/main-20261210T100001.md",
      "memory/handoffs/main-20261210T100000.md",
      "memory/handoffs/main-20261210T100001.plan.md",
      "memory/handoffs/main-20261210T100000.plan.md",
      "memory/handoffs/other-20261210T100000.md",
    ]) assert.ok(out.includes(`deleted ${name}`), `output lists ${name}`);
    assert.equal(out.at(-1), "ava-handoff: 5 deleted, 1 kept per chat for handoffs and plans");
    assert.deepEqual(list(dir), [
      "main-20261210T100002.md",
      "main-20261210T100002.plan.md",
      "notes.txt",
      "other-20261210T100001.md",
      "other-20261210T100001.plan.md",
      "spare-20261210T100000.md",
      "spare-20261210T100000.plan.md",
    ]);

    const second = spawnSync(process.execPath, [CLI, "--prune", "--keep", "1", "--root", root], { encoding: "utf8" });
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /^ava-handoff: 0 deleted, 1 kept per chat for handoffs and plans\n$/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-589 property: for any chat counts and keep, survivors are the newest keep of each kind and plans do not change full retention", () => {
  const rng = seeded(589);
  for (let round = 0; round < 25; round += 1) {
    const root = mkdtempSync(join(tmpdir(), "ava-handoff-prune-prop-"));
    const dir = join(root, "memory", "handoffs");
    try {
      mkdirSync(dir, { recursive: true });
      const keep = 1 + Math.floor(rng() * 4);
      const chats = ["alpha", "beta", "gamma"];
      const expected = [];
      for (const chat of chats) {
        const fullCount = Math.floor(rng() * 6);
        const planCount = Math.floor(rng() * 6);
        const full = [];
        const plans = [];
        for (let i = 0; i < fullCount; i += 1) {
          const name = `${chat}-${stamp(600 + i)}.md`;
          full.push(name);
          writeFileSync(join(dir, name), "# full\n");
        }
        for (let i = 0; i < planCount; i += 1) {
          const name = `${chat}-${stamp(600 + i)}.plan.md`;
          plans.push(name);
          writeFileSync(join(dir, name), "# plan\n");
        }
        expected.push(...full.slice(-keep), ...plans.slice(-keep));
      }
      writeFileSync(join(dir, "keep.txt"), "not a handoff\n");
      const before = list(dir);
      const expectedRemoved = before.length - expected.length - 1;
      const result = pruneHandoffs(root, keep, { log: () => {} });
      assert.equal(result.keep, keep);
      assert.equal(result.removed, expectedRemoved, `round ${round} removed count`);
      assert.equal(result.deleted.length, expectedRemoved);
      assert.deepEqual(list(dir), [...expected, "keep.txt"].sort(), `round ${round} survivors`);
      for (const name of before) {
        if (!result.deleted.includes(`memory/handoffs/${name}`)) assert.ok(existsSync(join(dir, name)), `${name} stays`);
      }
      assert.ok(!result.deleted.includes("memory/handoffs/keep.txt"));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }
});
