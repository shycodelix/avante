#!/usr/bin/env node
/* R-519 (pass 87): feed export file output. The CLI can write the exact
   Markdown or JSON export to a file, reports the row count and path, refuses
   an existing target without --force, validates format/status before touching
   the target, and never changes the feed journal. Real CLI subprocesses. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as feedLib from "../packages/avante-engine-sdk/src/feeds.js";

const { addFeed, feedState, reviewFeed } = feedLib;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-feed.mjs");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function makeRoot() {
  const root = mkdtempSync(join(tmpdir(), "ava-feed-export-file-"));
  mkdirSync(join(root, "memory"), { recursive: true });
  mkdirSync(join(root, "docs"), { recursive: true });
  writeFileSync(join(root, "docs", "andrew-rules.md"), "# Rules\n\n## Rules\n\n- keep secrets out\n");
  return root;
}

function sampleJournal() {
  let journal = "";
  const first = addFeed(journal, { text: "reviewed note about quokkas", kind: "note", licence: "MIT" }, { day: "2026-12-20", surface: "telegram" });
  journal = reviewFeed(first.text, first.id, { decision: "reviewed", by: "andy", day: "2026-12-20" }).text;
  const second = addFeed(journal, { text: "fresh link https://example.test/zebra", kind: "link", licence: "CC-BY-4.0" }, { day: "2026-12-21", surface: "desktop" });
  journal = second.text;
  const third = addFeed(journal, { text: "rejected note about lanterns", kind: "note", licence: "Apache-2.0" }, { day: "2026-12-22", surface: "cli" });
  journal = reviewFeed(third.text, third.id, { decision: "rejected", by: "andy", day: "2026-12-22" }).text;
  return { journal, ids: [first.id, second.id, third.id] };
}

function runCli(args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
}

test("R-519 real CLI --output writes exact Markdown and JSON, reports the count and path, and keeps the journal", () => {
  const root = makeRoot();
  try {
    const { journal, ids } = sampleJournal();
    const journalPath = join(root, "memory", "feeds.jsonl");
    writeFileSync(journalPath, journal);
    const cases = [
      { format: "markdown", status: "", count: ids.length, ext: "md" },
      { format: "markdown", status: "reviewed", count: 1, ext: "md" },
      { format: "json", status: "new", count: 1, ext: "json" },
      { format: "json", status: "", count: ids.length, ext: "json" },
    ];
    for (const entry of cases) {
      const baseArgs = ["export", "--format", entry.format, "--root", root];
      if (entry.status) baseArgs.push("--status", entry.status);
      const baseline = runCli(baseArgs);
      assert.equal(baseline.status, 0, baseline.stderr);
      const expected = feedLib.exportFeeds(feedState(journal).feeds, { format: entry.format, status: entry.status });
      assert.equal(baseline.stdout, expected + "\n", "stdout export is unchanged");
      const target = join(root, `backup-${entry.format}-${entry.status || "all"}.${entry.ext}`);
      const run = runCli([...baseArgs, "--output", target]);
      assert.equal(run.status, 0, run.stderr);
      assert.ok(existsSync(target), "export file exists");
      assert.equal(readFileSync(target, "utf8"), expected, "file bytes are the exact export");
      assert.equal(run.stdout, `wrote ${entry.count} feed(s) to ${target}\n`);
      assert.equal(readFileSync(journalPath, "utf8"), journal, "journal bytes unchanged");
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-519 overwrite guard, flag validation and write errors leave target and journal unchanged", () => {
  const root = makeRoot();
  try {
    const { journal } = sampleJournal();
    const journalPath = join(root, "memory", "feeds.jsonl");
    writeFileSync(journalPath, journal);
    const target = join(root, "existing.md");
    writeFileSync(target, "KEEP\n");
    const baseline = runCli(["export", "--format", "markdown", "--root", root]);
    assert.equal(baseline.status, 0, baseline.stderr);

    const refused = runCli(["export", "--format", "markdown", "--root", root, "--output", target]);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /already exists; use --force to overwrite/);
    assert.equal(readFileSync(target, "utf8"), "KEEP\n");
    assert.equal(readFileSync(journalPath, "utf8"), journal);

    for (const bad of [
      ["export", "--format", "xml", "--root", root, "--output", target, "--force"],
      ["export", "--status", "archived", "--root", root, "--output", target, "--force"],
    ]) {
      const run = runCli(bad);
      assert.equal(run.status, 2, run.stderr);
      assert.match(run.stderr, /format must be markdown or json|status must be new, reviewed or rejected/);
      assert.equal(readFileSync(target, "utf8"), "KEEP\n", "bad export flags do not touch the target");
      assert.equal(readFileSync(journalPath, "utf8"), journal);
    }

    for (const bad of [
      ["export", "--root", root, "--output"],
      ["export", "--root", root, "--output", "--force"],
      ["export", "--root", root, "--force"],
    ]) {
      const run = runCli(bad);
      assert.equal(run.status, 2, run.stderr);
      assert.match(run.stderr, /--output needs a file path|--force needs --output/);
      assert.equal(readFileSync(target, "utf8"), "KEEP\n");
      assert.equal(readFileSync(journalPath, "utf8"), journal);
    }

    const forced = runCli(["export", "--format", "markdown", "--root", root, "--output", target, "--force"]);
    assert.equal(forced.status, 0, forced.stderr);
    const expected = feedLib.exportFeeds(feedState(journal).feeds, { format: "markdown", status: "" });
    assert.equal(baseline.stdout, expected + "\n");
    assert.equal(readFileSync(target, "utf8"), expected, "--force writes the exact export bytes");
    assert.equal(forced.stdout, `wrote 3 feed(s) to ${target}\n`);
    assert.equal(readFileSync(journalPath, "utf8"), journal);

    writeFileSync(target, "KEEP\n");
    const directory = runCli(["export", "--root", root, "--output", root, "--force"]);
    assert.equal(directory.status, 1);
    assert.match(directory.stderr, /cannot write/);
    assert.equal(readFileSync(target, "utf8"), "KEEP\n");
    const missingParent = join(root, "missing-dir", "out.md");
    const missing = runCli(["export", "--root", root, "--output", missingParent]);
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /cannot write/);
    assert.ok(!existsSync(missingParent));
    assert.equal(readFileSync(journalPath, "utf8"), journal);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-519 property: random feeds and every status/format give the exact export bytes in the file, count correct, no secret leak, no journal change", () => {
  const root = makeRoot();
  try {
    const rng = seeded(519);
    const statuses = ["new", "reviewed", "rejected"];
    const kinds = ["message", "note", "link", "repo", "document", "screenshot"];
    const licences = ["MIT", "Apache-2.0", "CC-BY-4.0", "unknown"];
    const secret = "sk-abcdefghijklmnop";
    let journal = "";
    for (let i = 0; i < 30; i += 1) {
      const added = addFeed(journal, {
        text: `token-${i}- ${i === 0 ? secret : "saved feed words"}`,
        kind: kinds[Math.floor(rng() * kinds.length)],
        licence: licences[Math.floor(rng() * licences.length)],
        url: `https://example.test/p${i}`,
      }, { day: `2026-12-${String((i % 28) + 1).padStart(2, "0")}`, surface: i % 2 ? "cli" : "telegram" });
      journal = added.text;
      const status = statuses[Math.floor(rng() * statuses.length)];
      if (status === "reviewed") journal = reviewFeed(journal, added.id, { decision: "reviewed", by: "andy" }).text;
      if (status === "rejected") journal = reviewFeed(journal, added.id, { decision: "rejected", by: "andy" }).text;
    }
    const feeds = feedState(journal).feeds;
    const journalPath = join(root, "memory", "feeds.jsonl");
    writeFileSync(journalPath, journal);
    let index = 0;
    for (const format of ["markdown", "json"]) {
      for (const status of ["", ...statuses]) {
        const expected = feeds.filter((feed) => !status || feed.status === status).length;
        const baseArgs = ["export", "--format", format, "--root", root];
        if (status) baseArgs.push("--status", status);
        const baseline = runCli(baseArgs);
        assert.equal(baseline.status, 0, baseline.stderr);
        const target = join(root, `property-${index}.out`);
        index += 1;
        const write = runCli([...baseArgs, "--output", target]);
        assert.equal(write.status, 0, write.stderr);
        const bytes = readFileSync(target, "utf8");
        const expectedBytes = feedLib.exportFeeds(feeds, { format, status });
        assert.equal(bytes, expectedBytes, `file equals export bytes for ${format}/${status || "all"}`);
        assert.equal(baseline.stdout, expectedBytes + "\n", `stdout export unchanged for ${format}/${status || "all"}`);
        assert.ok(!bytes.includes(secret), "export file never leaks the stored secret");
        assert.equal(write.stdout, `wrote ${expected} feed(s) to ${target}\n`);
        assert.equal(readFileSync(journalPath, "utf8"), journal, "journal unchanged by file export");
        writeFileSync(target, "KEEP\n");
        const refuse = runCli([...baseArgs, "--output", target]);
        assert.equal(refuse.status, 1, `existing target refused for ${format}/${status || "all"}`);
        assert.equal(readFileSync(target, "utf8"), "KEEP\n");
        assert.equal(readFileSync(journalPath, "utf8"), journal);
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
