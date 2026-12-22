#!/usr/bin/env node
/* R-287/R-289: whole ISC d3-quadtree component, provenance, and deterministic
   nearest-point adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { QUADTREE, nearestPoint } from "../packages/avante-engine-sdk/src/quadtree.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "3dcc6fa10198186ad60e7460c56190c37b45863d";
const LICENSE_SHA = "2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored d3-quadtree keeps its ISC LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/d3-quadtree/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  assert.match(readFileSync(`${root}LICENSE`, "utf8"), /Permission to use, copy, modify/);
  const entry = readRegistry().repos.find((repo) => repo.name === "d3-quadtree");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["src/index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test/find-test.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("d3-quadtree imports cleanly alone and has zero runtime dependencies", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/d3-quadtree/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "d3-quadtree");
  assert.equal(pkg.version, "3.0.2");
  assert.equal(pkg.license, "ISC");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.equal(QUADTREE.pin, PIN);
  assert.equal(QUADTREE.version, "3.0.2");
  assert.equal(QUADTREE.licence, "ISC");
});

test("adapter returns the true nearest point without mutating inputs", () => {
  const points = [[0, 0], [5, 5], [12, 1], [-4, 8]];
  const copy = points.map((point) => point.slice());
  const target = [4, 4];
  assert.deepEqual(nearestPoint(points, target), [5, 5]);
  assert.deepEqual(points, copy, "input points are not mutated");
  assert.deepEqual(target, [4, 4], "target is not mutated");
  const result = nearestPoint(points, target);
  result[0] = 99;
  assert.deepEqual(points, copy, "returned point is a copy");
  assert.deepEqual(nearestPoint(points, [100, 100]), [12, 1]);
});

test("adapter handles maxDistance, empty sets and bad input instead of guessing", () => {
  const points = [[0, 0], [5, 5]];
  assert.equal(nearestPoint([], [1, 1]), null);
  assert.deepEqual(nearestPoint(points, [4, 4], { maxDistance: 2 }), [5, 5]);
  assert.equal(nearestPoint(points, [20, 20], { maxDistance: 1 }), null);
  assert.throws(() => nearestPoint("nope", [0, 0]), /points must be an array/);
  assert.throws(() => nearestPoint([[0]], [0, 0]), /points\[0\] must be a pair/);
  assert.throws(() => nearestPoint(points, [0, NaN]), /target must be a pair/);
  assert.throws(() => nearestPoint(points, [0, 0], { maxDistance: -1 }), /non-negative/);
});
