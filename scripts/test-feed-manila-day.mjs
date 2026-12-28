#!/usr/bin/env node
/* R-591 (pass 98): the default ava-feed day is the Manila calendar date, not
   the UTC date. The clock is stubbed at 2026-12-28T16:30:00Z (Manila
   2026-12-29 00:30); explicit day values stay unchanged. */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { FEEDS_PATH, feedState, feedTurn } from "../packages/avante-engine-sdk/src/feeds.js";
import { feedCli, runFeedEntry } from "./ava-feed.mjs";

const FIXED = Date.parse("2026-12-28T16:30:00Z");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function tempRoot() {
  const root = mkdtempSync(join(tmpdir(), "ava-feed-manila-"));
  mkdirSync(join(root, "docs"), { recursive: true });
  mkdirSync(join(root, "memory"), { recursive: true });
  writeFileSync(join(root, "docs", "andrew-rules.md"), "# Rules\n\n## Rules\n\n- keep secrets out\n");
  return root;
}

function withClock(ms, fn) {
  const realNow = Date.now;
  Date.now = () => ms;
  try {
    return fn();
  } finally {
    Date.now = realNow;
  }
}

function cli(root, argv, options = {}) {
  const out = [];
  const err = [];
  const code = feedCli(argv, { root, stdout: (line) => out.push(line), stderr: (line) => err.push(line), ...options });
  return { code, out, err };
}

const readFeeds = (root) => feedState(readFileSync(join(root, FEEDS_PATH), "utf8")).feeds;

test("R-591 default day is the Manila date at 2026-12-28T16:30:00Z for every feed path", () => {
  const root = tempRoot();
  try {
    withClock(FIXED, () => {
      const entry = runFeedEntry({ root, surface: "cli", text: "remember this: entry note" });
      assert.equal(entry.feed.day, "2026-12-29", "runFeedEntry defaults to Manila day");
      assert.equal(entry.ok, true);

      const added = cli(root, ["add", "cli add note"]);
      assert.equal(added.code, 0, added.err.join("\n"));
      const noted = cli(root, ["note", "cli note body"]);
      assert.equal(noted.code, 0, noted.err.join("\n"));
      const plain = cli(root, ["remember this: plain turn"]);
      assert.equal(plain.code, 0, plain.err.join("\n"));
      const api = cli(root, ["api"], { stdin: JSON.stringify({ method: "POST", path: "/api/feed", body: { text: "api note" } }) });
      assert.equal(api.code, 0, api.err.join("\n"));
    });
    const feeds = readFeeds(root);
    assert.equal(feeds.length, 5, "five feed records were written");
    assert.deepEqual(feeds.map((feed) => feed.day), ["2026-12-29", "2026-12-29", "2026-12-29", "2026-12-29", "2026-12-29"]);
    for (const feed of feeds) assert.match(feed.day, /^\d{4}-\d{2}-\d{2}$/, "stored day keeps YYYY-MM-DD");
    for (const feed of feeds) assert.equal(feed.date, feed.day, "date mirrors the Manila day");
    const listed = withClock(FIXED, () => cli(root, ["list"]));
    assert.equal(listed.code, 0);
    assert.match(listed.out.at(-1), /5 feed\(s\)/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-591 explicit --day and explicit day stay unchanged", () => {
  const root = tempRoot();
  try {
    withClock(FIXED, () => {
      const explicitEntry = runFeedEntry({ root, surface: "cli", text: "remember this: explicit entry", day: "2026-12-01" });
      assert.equal(explicitEntry.feed.day, "2026-12-01");

      const explicitFlag = cli(root, ["add", "explicit flag note", "--day", "2026-12-02"]);
      assert.equal(explicitFlag.code, 0, explicitFlag.err.join("\n"));

      const explicitApi = cli(root, ["api", "--day", "2026-12-03"], { stdin: JSON.stringify({ method: "POST", path: "/api/feed", body: { text: "explicit api note" } }) });
      assert.equal(explicitApi.code, 0, explicitApi.err.join("\n"));

      const supplied = feedTurn({ surface: "telegram", text: "remember this: supplied day", journal: "", day: "2026-12-04" });
      assert.equal(supplied.feed.day, "2026-12-04", "feedTurn with a supplied day is unchanged");
    });
    assert.deepEqual(readFeeds(root).map((feed) => feed.day), ["2026-12-01", "2026-12-02", "2026-12-03"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-591 property: the default day is the UTC+8 calendar date for every instant and keeps the format", () => {
  const rng = seeded(591);
  const instants = [
    Date.parse("2026-12-28T15:59:59Z"),
    Date.parse("2026-12-28T16:00:00Z"),
    Date.parse("2026-12-31T15:59:59Z"),
    Date.parse("2026-12-31T16:00:00Z"),
    Date.parse("2026-02-28T16:00:00Z"),
    Date.parse("2026-02-28T15:59:59Z"),
  ];
  for (let i = 0; i < 14; i += 1) instants.push(Date.parse("2026-01-01T00:00:00Z") + Math.floor(rng() * 365 * 24 * 3600 * 1000));
  const expected = instants.map((ms) => new Date(ms + 8 * 3600 * 1000).toISOString().slice(0, 10));
  const root = tempRoot();
  try {
    for (let i = 0; i < instants.length; i += 1) {
      const out = withClock(instants[i], () => cli(root, ["add", `property note ${i}`]));
      assert.equal(out.code, 0, out.err.join("\n"));
      const feeds = readFeeds(root);
      assert.equal(feeds.at(-1).day, expected[i], `instant ${new Date(instants[i]).toISOString()} gets Manila day ${expected[i]}`);
      assert.match(feeds.at(-1).day, /^\d{4}-\d{2}-\d{2}$/);
    }
    assert.equal(readFeeds(root).length, instants.length);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-591 a default-day feed and an explicit-day feed have the same fields except day", () => {
  const autoRoot = tempRoot();
  const manualRoot = tempRoot();
  try {
    const auto = withClock(FIXED, () => runFeedEntry({ root: autoRoot, surface: "cli", text: "remember this: same words", day: "" }));
    const manual = runFeedEntry({ root: manualRoot, surface: "cli", text: "remember this: same words", day: "2026-12-28" });
    assert.equal(auto.feed.day, "2026-12-29");
    assert.equal(auto.feed.date, "2026-12-29");
    assert.equal(manual.feed.day, "2026-12-28");
    const keys = Object.keys(auto.feed).sort();
    assert.deepEqual(Object.keys(manual.feed).sort(), keys, "the feed field set is identical");
    for (const key of keys) {
      if (key === "day" || key === "date") continue;
      assert.deepEqual(auto.feed[key], manual.feed[key], `field ${key} is identical`);
    }
    const autoLine = JSON.parse(readFileSync(join(autoRoot, FEEDS_PATH), "utf8").trim().split("\n")[0]);
    assert.equal(autoLine.day, "2026-12-29");
  } finally {
    rmSync(autoRoot, { recursive: true, force: true });
    rmSync(manualRoot, { recursive: true, force: true });
  }
});
