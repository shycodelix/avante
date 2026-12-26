#!/usr/bin/env node
/* R-515 (pass 84): saved-feed export. Markdown is a readable listing; JSON is
   a complete backup of the live feed records. Export is read-only and never
   leaks a secret. The CLI is run as a real subprocess. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as feedLib from "../packages/avante-engine-sdk/src/feeds.js";

const { addFeed, feedState, reviewFeed, exportFeeds } = feedLib;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-feed.mjs");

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

test("R-515 exportFeeds writes Markdown and JSON with status filtering", () => {
  assert.equal(typeof exportFeeds, "function", "exportFeeds is exported");
  const { journal, reviewed, fresh, rejected } = sampleJournal();
  const feeds = feedState(journal).feeds;
  assert.equal(feeds.length, 3);
  const snapshot = JSON.stringify(feeds);

  const markdown = exportFeeds(feeds);
  assert.ok(markdown.startsWith("# Ava feeds\n"));
  for (const id of [reviewed.id, fresh.id, rejected.id]) assert.ok(markdown.includes(id), `markdown lists ${id}`);
  assert.ok(markdown.indexOf(reviewed.id) < markdown.indexOf(fresh.id) && markdown.indexOf(fresh.id) < markdown.indexOf(rejected.id), "markdown keeps saved order");
  for (const needle of ["reviewed", "new", "rejected", "note", "link", "MIT", "CC-BY-4.0", "Apache-2.0", "telegram:message", "2026-12-16", "Quokka"]) {
    assert.ok(markdown.includes(needle), `markdown includes ${needle}`);
  }

  const reviewedMd = exportFeeds(feeds, { format: "markdown", status: "reviewed" });
  assert.ok(reviewedMd.includes(reviewed.id));
  assert.ok(!reviewedMd.includes(fresh.id));
  assert.ok(!reviewedMd.includes(rejected.id));

  const jsonText = exportFeeds(feeds, { format: "JSON" });
  const parsed = JSON.parse(jsonText);
  assert.equal(parsed.version, 1);
  assert.equal(parsed.exported, 3);
  assert.deepEqual(parsed.feeds, JSON.parse(snapshot));
  assert.ok(parsed.feeds.every((feed) => feed.data === true && feed.instruction === false));

  const freshJson = JSON.parse(exportFeeds(feeds, { format: "json", status: "new" }));
  assert.equal(freshJson.exported, 1);
  assert.deepEqual(freshJson.feeds.map((feed) => feed.id), [fresh.id]);
  assert.equal(exportFeeds([], { format: "json" }), JSON.stringify({ version: 1, exported: 0, feeds: [] }, null, 2) + "\n");
  assert.equal(exportFeeds([], { format: "markdown" }), "# Ava feeds\n\nno feeds\n");
  assert.throws(() => exportFeeds(feeds, { format: "xml" }), /format must be markdown or json/);
  assert.throws(() => exportFeeds(feeds, { status: "archived" }), /status must be new, reviewed or rejected/);
  assert.equal(JSON.stringify(feeds), snapshot, "export does not mutate saved feeds");
});

test("R-515 property: export matches the status filter and never leaks a secret or changes feeds", () => {
  assert.equal(typeof exportFeeds, "function", "exportFeeds is exported");
  const rng = seeded(515);
  const statuses = ["new", "reviewed", "rejected"];
  const kinds = ["message", "note", "link", "repo", "document", "screenshot"];
  const licences = ["MIT", "Apache-2.0", "CC-BY-4.0", "unknown"];
  let journal = "";
  const secret = "sk-abcdefghijklmnop";
  for (let i = 0; i < 60; i += 1) {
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
  assert.equal(feeds.length, 60);
  const snapshot = JSON.stringify(feeds);
  for (const status of ["", ...statuses]) {
    const expected = feeds.filter((feed) => !status || feed.status === status);
    const json = JSON.parse(exportFeeds(feeds, { format: "json", status }));
    assert.equal(json.exported, expected.length, `json count for ${status || "all"}`);
    assert.deepEqual(json.feeds.map((feed) => feed.id), expected.map((feed) => feed.id));
    const markdown = exportFeeds(feeds, { format: "markdown", status });
    assert.ok(markdown.startsWith("# Ava feeds\n"));
    const ids = expected.map((feed) => feed.id);
    let last = -1;
    for (const id of ids) {
      const at = markdown.indexOf(id);
      assert.ok(at > last, `markdown lists ${id} once in saved order`);
      last = at;
    }
    for (let i = 0; i < 60; i += 1) {
      const feed = feeds.find((entry) => entry.text.includes(`token-${i}-`));
      const shouldShow = !status || feed.status === status;
      assert.equal(markdown.includes(`token-${i}-`), shouldShow, `markdown token-${i}- for ${status || "all"}`);
    }
    assert.ok(!markdown.includes(secret), "stored secret never reaches markdown");
    assert.ok(!JSON.stringify(json).includes(secret), "stored secret never reaches JSON");
  }
  assert.equal(JSON.stringify(feeds), snapshot, "export never mutates feeds");
});

test("R-515 real CLI export prints Markdown and JSON, refuses bad flags and writes nothing", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-feed-export-"));
  try {
    mkdirSync(join(root, "memory"), { recursive: true });
    mkdirSync(join(root, "docs"), { recursive: true });
    writeFileSync(join(root, "docs", "andrew-rules.md"), "# Rules\n\n## Rules\n\n- keep secrets out\n");
    const { journal, reviewed, fresh, rejected } = sampleJournal();
    writeFileSync(join(root, "memory", "feeds.jsonl"), journal);

    const jsonRun = spawnSync(process.execPath, [CLI, "export", "--format", "json", "--status", "reviewed", "--root", root], { encoding: "utf8" });
    assert.equal(jsonRun.status, 0, jsonRun.stderr);
    const parsed = JSON.parse(jsonRun.stdout);
    assert.equal(parsed.exported, 1);
    assert.deepEqual(parsed.feeds.map((feed) => feed.id), [reviewed.id]);
    assert.equal(readFileSync(join(root, "memory", "feeds.jsonl"), "utf8"), journal, "JSON export leaves the journal unchanged");

    const mdRun = spawnSync(process.execPath, [CLI, "export", "--root", root], { encoding: "utf8" });
    assert.equal(mdRun.status, 0, mdRun.stderr);
    assert.ok(mdRun.stdout.startsWith("# Ava feeds\n"));
    for (const id of [reviewed.id, fresh.id, rejected.id]) assert.ok(mdRun.stdout.includes(id));
    assert.equal(readFileSync(join(root, "memory", "feeds.jsonl"), "utf8"), journal, "Markdown export leaves the journal unchanged");

    const badFormat = spawnSync(process.execPath, [CLI, "export", "--format", "xml", "--root", root], { encoding: "utf8" });
    assert.equal(badFormat.status, 2);
    assert.match(badFormat.stderr, /format must be markdown or json/);
    assert.equal(readFileSync(join(root, "memory", "feeds.jsonl"), "utf8"), journal);

    const badStatus = spawnSync(process.execPath, [CLI, "export", "--status", "archived", "--root", root], { encoding: "utf8" });
    assert.equal(badStatus.status, 2);
    assert.match(badStatus.stderr, /status must be new, reviewed or rejected/);
    assert.equal(readFileSync(join(root, "memory", "feeds.jsonl"), "utf8"), journal);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
