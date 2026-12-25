#!/usr/bin/env node
/* R-271/R-273: whole ISC d3-polygon component, provenance, and deterministic
   polygon measurement adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import {
  POLYGON,
  polygonContainsPoint,
  polygonHullOf,
  polygonMetrics,
} from "../packages/avante-engine-sdk/src/polygon.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "cde6c67cb8e8638b3f77219c4316f38457937d34";
const LICENSE_SHA = "2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored d3-polygon keeps its ISC LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/d3-polygon/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  assert.match(readFileSync(`${root}LICENSE`, "utf8"), /Permission to use, copy, modify/);
  const entry = readRegistry().repos.find((repo) => repo.name === "d3-polygon");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["src/area.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test/area-test.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("adapter measures, tests and hulls a ring deterministically without mutating input", () => {
  assert.equal(POLYGON.pin, PIN);
  assert.equal(POLYGON.licence, "ISC");
  assert.equal(POLYGON.version, "3.0.2");

  const square = [[0, 0], [10, 0], [10, 10], [0, 10]];
  const squareCopy = square.map((point) => point.slice());
  const metrics = polygonMetrics(square);
  assert.deepEqual(square, squareCopy, "input ring is not mutated");
  assert.equal(metrics.area, 100);
  assert.equal(metrics.length, 40);
  assert.deepEqual(metrics.centroid, [5, 5]);
  assert.deepEqual(polygonMetrics(square), metrics, "same input gives the same metrics");
  assert.equal(polygonContainsPoint(square, [5, 5]), true);
  assert.equal(polygonContainsPoint(square, [15, 5]), false);

  const bag = [[0, 0], [2, 0], [1, 1], [1, 0.5]];
  const bagCopy = bag.map((point) => point.slice());
  const hull = polygonHullOf(bag);
  assert.deepEqual(bag, bagCopy, "input points are not mutated");
  assert.equal(hull.length, 3);
  for (const point of hull) assert.equal(point.length, 2);
  assert.deepEqual(polygonHullOf(bag), hull, "same input gives the same hull");
});

test("adapter rejects short, ragged and non-finite input", () => {
  assert.throws(() => polygonMetrics([]), /at least 3/);
  assert.throws(() => polygonMetrics([[0, 0], [1, 0], [1]]), /finite \[x, y\]/);
  assert.throws(() => polygonMetrics([[0, 0], [1, 0], [Number.NaN, 1]]), /finite \[x, y\]/);
  assert.throws(() => polygonHullOf([]), /at least 1/);
  assert.throws(() => polygonContainsPoint([[0, 0], [1, 0], [1, 1], [0, 1]], [0.5]), /finite \[x, y\]/);
  assert.throws(() => polygonContainsPoint([[0, 0], [1, 0], [1, 1], [0, 1]], [0.5, Number.POSITIVE_INFINITY]), /finite \[x, y\]/);
});
