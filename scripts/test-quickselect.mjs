#!/usr/bin/env node
/* R-349/R-351: whole ISC quickselect component, provenance, and a small
   deterministic order-statistic adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { QUICKSELECT, selectKth } from "../packages/avante-engine-sdk/src/quickselect.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "c26429fd0a6f7b63b48a269e04748c34e8c0c5f4";
const LICENSE_SHA = "238ddb00e12a420a54e060afa19bdab4f70bf49e0e2a8ebb1a5e851f9ef447df";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored quickselect keeps its ISC LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/quickselect/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  const licence = readFileSync(`${root}LICENSE`, "utf8");
  assert.match(licence, /Permission to use, copy, modify, and\/or distribute/);
  const entry = readRegistry().repos.find((repo) => repo.name === "quickselect");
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

test("quickselect imports cleanly alone and has zero runtime dependencies or peers", async () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/quickselect/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "quickselect");
  assert.equal(pkg.version, "3.0.0");
  assert.equal(pkg.license, "ISC");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.equal(QUICKSELECT.pin, PIN);
  assert.equal(QUICKSELECT.version, "3.0.0");
  assert.equal(QUICKSELECT.licence, "ISC");
  const upstream = await import("../vendor/quickselect/index.js");
  assert.equal(typeof upstream.default, "function");
});

test("adapter selects the k-th smallest item for every k without changing the input order", () => {
  const items = [65, 28, 59, 33, 21, 56, 22, 95, 50, 12, 90, 53, 28, 77, 39];
  const original = items.slice();
  const sorted = items.slice().sort((a, b) => a - b);
  for (let k = 0; k < items.length; k += 1) {
    assert.equal(selectKth(items, k), sorted[k], `k=${k} matches the full sort`);
  }
  assert.deepEqual(items, original, "the caller's array order is untouched");
});

test("adapter supports a compare function for supplied records and rejects bad bounds", () => {
  const rows = [
    { name: "a", score: 10 },
    { name: "b", score: 4 },
    { name: "c", score: 7 },
    { name: "d", score: 4 },
  ];
  const byScore = (left, right) => left.score - right.score;
  assert.equal(selectKth(rows, 0, byScore).score, 4);
  assert.equal(selectKth(rows, 2, byScore).score, 7);
  assert.equal(selectKth(rows, 3, byScore).score, 10);
  assert.throws(() => selectKth(rows, -1), /k must be an integer index/);
  assert.throws(() => selectKth(rows, 4), /k must be an integer index/);
  assert.throws(() => selectKth(rows, 1.5), /k must be an integer index/);
  assert.throws(() => selectKth("not-an-array", 0), /items must be an array/);
  assert.throws(() => selectKth(rows, 0, "not-a-function"), /compare must be a function/);
});
