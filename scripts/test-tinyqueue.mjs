#!/usr/bin/env node
/* R-340/R-342: whole ISC tinyqueue component, provenance, and a small
   deterministic priority queue adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { TINYQUEUE, createPriorityQueue } from "../packages/avante-engine-sdk/src/tinyqueue.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "6f4349d466d79c6ccd3d243f26356efd65ac5b05";
const LICENSE_SHA = "780453e05abdc22307ee01c706a2e73f508d3e484fc4c804485ebf6fe0964694";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored tinyqueue keeps its ISC LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/tinyqueue/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  const licence = readFileSync(`${root}LICENSE`, "utf8");
  assert.match(licence, /Permission to use, copy, modify, and\/or distribute/);
  const entry = readRegistry().repos.find((repo) => repo.name === "tinyqueue");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test.js"], "whole upstream test file is in the manifest");
  assert.ok(entry.files["package-lock.json"], "whole upstream lockfile is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("tinyqueue imports cleanly alone and has zero runtime dependencies or peers", async () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/tinyqueue/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "tinyqueue");
  assert.equal(pkg.version, "3.0.0");
  assert.equal(pkg.license, "ISC");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.equal(TINYQUEUE.pin, PIN);
  assert.equal(TINYQUEUE.version, "3.0.0");
  assert.equal(TINYQUEUE.licence, "ISC");
  const upstream = await import("../vendor/tinyqueue/index.js");
  assert.equal(typeof upstream.default, "function");
});

test("adapter pops lower priority first and keeps equal priorities FIFO", () => {
  const queue = createPriorityQueue();
  queue.push("later", 2).push("first", 1).push("tie-a", 1).push("tie-b", 1).push("negative", -1);
  assert.equal(queue.length, 5);
  assert.equal(queue.peek(), "negative");
  assert.deepEqual(
    [queue.pop(), queue.pop(), queue.pop(), queue.pop(), queue.pop(), queue.pop()],
    ["negative", "first", "tie-a", "tie-b", "later", undefined],
  );
  assert.equal(queue.length, 0);
  assert.equal(queue.peek(), undefined);
});

test("adapter rejects non-finite priorities and clears without changing order rules", () => {
  const queue = createPriorityQueue();
  for (const bad of [NaN, Infinity, -Infinity, "2", null]) {
    assert.throws(() => queue.push("bad", bad), /priority must be a finite number/);
  }
  queue.push("a", 3).push("b", 1).push("c", 2);
  queue.clear();
  assert.equal(queue.size, 0);
  queue.push("after-clear", 0);
  assert.equal(queue.pop(), "after-clear");
});
