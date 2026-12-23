#!/usr/bin/env node
/* R-365/R-367: whole ISC kdbush part, provenance, and a small static point
   index adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { KDBUSH, createPointIndex } from "../packages/avante-engine-sdk/src/kdbush.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "a54aba994dd208665e71875e083407959c5d4617";
const LICENSE_SHA = "0aba693a2c2e5b1b1465f9e06d29c21769450add9dbb7dc915b41a60e900196f";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored kdbush keeps its ISC LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/kdbush/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  const licence = readFileSync(`${root}LICENSE`, "utf8");
  assert.match(licence, /Permission to use, copy, modify, and\/or distribute/);
  const entry = readRegistry().repos.find((repo) => repo.name === "kdbush");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "4.1.0");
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

test("kdbush imports cleanly alone and has zero runtime dependencies or peers", async () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/kdbush/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "kdbush");
  assert.equal(pkg.version, "4.1.0");
  assert.equal(pkg.license, "ISC");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.equal(KDBUSH.pin, PIN);
  assert.equal(KDBUSH.version, "4.1.0");
  assert.equal(KDBUSH.licence, "ISC");
  const upstream = await import("../vendor/kdbush/index.js");
  assert.equal(typeof upstream.default, "function");
  const direct = new upstream.default(3);
  direct.add(0, 0);
  direct.add(2, 3);
  direct.add(-1, 1);
  direct.finish();
  assert.deepEqual(direct.range(-2, 0, 1, 2), [0, 2]);
  assert.deepEqual(direct.within(0, 0, 1.5), [0, 2]);
  const revived = upstream.default.from(direct.data);
  assert.deepEqual(revived.range(-2, 0, 1, 2), [0, 2], "buffer round trip keeps the index");
});

test("kdbush adapter matches brute force, is sorted, and leaves input untouched", () => {
  let state = 0x4b444255;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  const points = Array.from({ length: 200 }, () => ({
    x: Math.round((next() * 40 - 20) * 100) / 100,
    y: Math.round((next() * 40 - 20) * 100) / 100,
  }));
  const snapshot = JSON.stringify(points);
  for (const nodeSize of [2, 8, 64]) {
    const index = createPointIndex(points, nodeSize);
    assert.equal(index.size, points.length);
    assert.equal(index.nodeSize, nodeSize);
    for (let trial = 0; trial < 20; trial += 1) {
      const minX = Math.round((next() * 40 - 20) * 100) / 100;
      const minY = Math.round((next() * 40 - 20) * 100) / 100;
      const maxX = minX + Math.round(next() * 12 * 100) / 100;
      const maxY = minY + Math.round(next() * 12 * 100) / 100;
      const expectedRange = points
        .map((point, slot) => ({ point, slot }))
        .filter(({ point }) => point.x >= minX && point.x <= maxX && point.y >= minY && point.y <= maxY)
        .map(({ slot }) => slot);
      assert.deepEqual(index.range(minX, minY, maxX, maxY), expectedRange, `range trial ${trial} nodeSize ${nodeSize}`);
      const cx = Math.round((next() * 40 - 20) * 100) / 100;
      const cy = Math.round((next() * 40 - 20) * 100) / 100;
      const radius = Math.round(next() * 8 * 100) / 100;
      const expectedWithin = points
        .map((point, slot) => ({ point, slot }))
        .filter(({ point }) => Math.hypot(point.x - cx, point.y - cy) <= radius)
        .map(({ slot }) => slot);
      assert.deepEqual(index.within(cx, cy, radius), expectedWithin, `within trial ${trial} nodeSize ${nodeSize}`);
    }
  }
  assert.equal(JSON.stringify(points), snapshot, "adapter does not change the input points");
  assert.deepEqual(createPointIndex([]).range(-1, -1, 1, 1), []);
  assert.deepEqual(createPointIndex([]).within(0, 0, 1), []);
});

test("kdbush adapter rejects bad points, node sizes and queries", () => {
  assert.throws(() => createPointIndex("not points"), /kdbush:/);
  assert.throws(() => createPointIndex([{ x: NaN, y: 0 }]), /kdbush:/);
  assert.throws(() => createPointIndex([{ x: 0, y: Infinity }]), /kdbush:/);
  assert.throws(() => createPointIndex([null]), /kdbush:/);
  assert.throws(() => createPointIndex([{ x: "0", y: 0 }]), /kdbush:/);
  assert.throws(() => createPointIndex([], 1), /kdbush:/);
  assert.throws(() => createPointIndex([], 65536), /kdbush:/);
  assert.throws(() => createPointIndex([], 2.5), /kdbush:/);
  const index = createPointIndex([{ x: 0, y: 0 }]);
  assert.throws(() => index.range(1, 0, 0, 1), /kdbush:/);
  assert.throws(() => index.range(NaN, 0, 1, 1), /kdbush:/);
  assert.throws(() => index.within(0, 0, -1), /kdbush:/);
  assert.throws(() => index.within(0, 0, Infinity), /kdbush:/);
});
