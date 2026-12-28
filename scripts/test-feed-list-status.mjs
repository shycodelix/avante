#!/usr/bin/env node
/* R-587 (pass 98): `ava-feed list --status` validates the value and matches
   without letter case. An unknown or missing value exits 2 with one error line
   and no stdout; the journal is never written. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as feedLib from "../packages/avante-engine-sdk/src/feeds.js";
import { feedCli } from "./ava-feed.mjs";

const { FEED_STATUSES, addFeed, feedState, reviewFeed } = feedLib;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-feed.mjs");
const MESSAGE = /status must be new, reviewed or rejected/;

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function sampleJournal() {
  let journal = "";
  const reviewed = addFeed(journal, { text: "the STAGING site uses the word Quokka", kind: "note", licence: "MIT" }, { day: "2026-12-16", surface: "telegram" });
  journal = reviewed.text;
  journal = reviewFeed(journal, reviewed.id, { decision: "reviewed", by: "andy", day: "2026-12-16" }).text;
  const fresh = addFeed(journal, { text: "https://example.com/zebra-report", kind: "link", licence: "CC-BY-4.0" }, { day: "2026-12-17", surface: "desktop" });
  journal = fresh.text;
  const rejected = addFeed(journal, { text: "a deploy note about lanterns", kind: "note", licence: "Apache-2.0" }, { day: "2026-12-18", surface: "cli" });
  journal = rejected.text;
  journal = reviewFeed(journal, rejected.id, { decision: "rejected", by: "andy", day: "2026-12-18" }).text;
  return { journal, reviewed, fresh, rejected };
}

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "ava-feed-list-status-"));
  mkdirSync(join(root, "memory"), { recursive: true });
  mkdirSync(join(root, "docs"), { recursive: true });
  writeFileSync(join(root, "docs", "andrew-rules.md"), "# Rules\n\n## Rules\n\n- keep secrets out\n");
  const sample = sampleJournal();
  writeFileSync(join(root, "memory", "feeds.jsonl"), sample.journal);
  return { root, ...sample };
}

function run(root, argv) {
  const out = [];
  const err = [];
  const code = feedCli(argv, { root, stdout: (line) => out.push(line), stderr: (line) => err.push(line) });
  return { code, out, err };
}

test("R-587 list --status rejects an unknown or missing value with exit 2 and no stdout", () => {
  const { root, journal } = fixture();
  try {
    for (const argv of [["list", "--status", "archived"], ["list", "--status"], ["list", "--status", "--root", root], ["list", "--status", " "], ["list", "--status", "new,reviewed"]]) {
      const result = run(root, argv);
      assert.equal(result.code, 2, `${argv.join(" ")} exits 2`);
      assert.deepEqual(result.out, [], `${argv.join(" ")} writes no stdout`);
      assert.ok(result.err.some((line) => MESSAGE.test(line)), `${argv.join(" ")} names the allowed statuses`);
      assert.equal(readFileSync(join(root, "memory", "feeds.jsonl"), "utf8"), journal, "the journal stays byte-identical");
    }
    const unknown = run(root, ["list", "--status", "archived"]);
    assert.equal(unknown.err.length, 1, "one error line");
    assert.equal(unknown.err[0], "ava-feed: status must be new, reviewed or rejected");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-587 list --status matches a valid value without letter case and keeps the output format", () => {
  const { root, journal, reviewed, fresh, rejected } = fixture();
  try {
    const all = run(root, ["list"]);
    assert.equal(all.code, 0);
    assert.equal(all.err.length, 0);
    const allLines = all.out;
    assert.ok(allLines.at(-1).startsWith("3 feed(s); rules read: yes"), "no flag lists all feeds with the count line");
    assert.ok(allLines.some((line) => line.includes(reviewed.id)));
    assert.ok(allLines.some((line) => line.includes(fresh.id)));
    assert.ok(allLines.some((line) => line.includes(rejected.id)));

    for (const spelling of ["reviewed", "Reviewed", "REVIEWED", " reviewed ", "\tReViEwEd\n"]) {
      const result = run(root, ["list", "--status", spelling]);
      assert.equal(result.code, 0, `status ${JSON.stringify(spelling)} is valid`);
      assert.equal(result.err.length, 0);
      assert.equal(result.out.length, allLines.length - 2, "one feed line plus the count");
      assert.ok(result.out[0].includes(reviewed.id), "only the reviewed feed is listed");
      assert.ok(result.out[0].includes("reviewed"));
      assert.equal(result.out.at(-1), allLines.at(-1).replace("3 feed(s)", "1 feed(s)"), "count line keeps its format");
    }
    for (const spelling of ["new", "New", " NEW "]) {
      const result = run(root, ["list", "--status", spelling]);
      assert.equal(result.code, 0);
      assert.equal(result.out.length, 2);
      assert.ok(result.out[0].includes(fresh.id));
      assert.equal(result.out.at(-1), allLines.at(-1).replace("3 feed(s)", "1 feed(s)"));
    }
    for (const spelling of ["rejected", "Rejected", "REJECTED"]) {
      const result = run(root, ["list", "--status", spelling]);
      assert.equal(result.code, 0);
      assert.equal(result.out.length, 2);
      assert.ok(result.out[0].includes(rejected.id));
    }
    assert.equal(readFileSync(join(root, "memory", "feeds.jsonl"), "utf8"), journal, "listing never writes the journal");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-587 real CLI subprocess exits 2 for a bad status and 0 for a mixed-case status", () => {
  const { root, journal, reviewed } = fixture();
  try {
    const bad = spawnSync(process.execPath, [CLI, "list", "--status", "archived", "--root", root], { encoding: "utf8" });
    assert.equal(bad.status, 2);
    assert.equal(bad.stdout, "");
    assert.match(bad.stderr, MESSAGE);

    const missing = spawnSync(process.execPath, [CLI, "list", "--status", "--root", root], { encoding: "utf8" });
    assert.equal(missing.status, 2);
    assert.equal(missing.stdout, "");
    assert.match(missing.stderr, MESSAGE);

    const ok = spawnSync(process.execPath, [CLI, "list", "--status", "Reviewed", "--root", root], { encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stderr);
    assert.ok(ok.stdout.includes(reviewed.id));
    assert.ok(!ok.stdout.includes("zebra-report"));
    assert.equal(readFileSync(join(root, "memory", "feeds.jsonl"), "utf8"), journal);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-587 property: every case and space variant of a valid status filters the same, every other value is refused", () => {
  const { root, journal } = fixture();
  try {
    const feeds = feedState(journal).feeds;
    const rng = seeded(587);
    const snapshots = new Map();
    for (const status of FEED_STATUSES) {
      const expected = feeds.filter((feed) => feed.status === status);
      for (let i = 0; i < 12; i += 1) {
        const letters = [...status].map((ch) => (rng() < 0.5 ? ch.toUpperCase() : ch));
        const value = `${" ".repeat(Math.floor(rng() * 3))}${letters.join("")}${" ".repeat(Math.floor(rng() * 3))}`;
        const result = run(root, ["list", "--status", value]);
        assert.equal(result.code, 0, `value ${JSON.stringify(value)} is accepted`);
        assert.equal(result.err.length, 0);
        const lines = result.out.slice(0, -1);
        assert.equal(lines.length, expected.length);
        for (const feed of expected) assert.ok(lines.some((line) => line.includes(feed.id)), `${feed.id} is listed`);
        for (const feed of feeds.filter((entry) => entry.status !== status)) {
          assert.ok(!lines.some((line) => line.includes(feed.id)), `${feed.id} is not listed under ${status}`);
        }
        snapshots.set(value, result.out.slice(0, -1));
      }
    }
    assert.ok(snapshots.size >= 12);
    for (const value of ["archived", "done", "new,reviewed", "review", "reviewed!", "0", "true", "å"]) {
      const result = run(root, ["list", "--status", value]);
      assert.equal(result.code, 2, `value ${JSON.stringify(value)} is refused`);
      assert.deepEqual(result.out, []);
      assert.ok(result.err.some((line) => MESSAGE.test(line)));
    }
    assert.equal(readFileSync(join(root, "memory", "feeds.jsonl"), "utf8"), journal, "journal byte-identical after every call");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
