#!/usr/bin/env node
/* R-262/R-264: whole ISC earcut component, provenance, and deterministic
   polygon triangulation adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { EARCUT, triangulatePolygon } from "../packages/avante-engine-sdk/src/earcut.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "90f0e763296627bc61213999a7595b5ee0492144";
const LICENSE_SHA = "0b348fff56384b43dbb37593906904e56d0f9deb51eae590d4dc6d427fbf1808";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

const ringArea = (points, start, count) => {
  let area = 0;
  for (let i = 0; i < count; i += 1) {
    const a = start + (i % count) * 2;
    const b = start + ((i + 1) % count) * 2;
    area += points[a] * points[b + 1] - points[b] * points[a + 1];
  }
  return Math.abs(area) / 2;
};

const triangleArea = (points, a, b, c) => Math.abs(
  (points[b * 2] - points[a * 2]) * (points[c * 2 + 1] - points[a * 2 + 1])
  - (points[c * 2] - points[a * 2]) * (points[b * 2 + 1] - points[a * 2 + 1]),
) / 2;

test("vendored earcut keeps its ISC LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/earcut/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  assert.match(readFileSync(`${root}LICENSE`, "utf8"), /^ISC License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "earcut");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["src/earcut.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test/test.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("adapter triangulates a square, a concave ring and a ring with a hole without mutating input", () => {
  assert.equal(EARCUT.pin, PIN);
  assert.equal(EARCUT.licence, "ISC");
  assert.equal(EARCUT.version, "3.3.0");

  const square = [0, 0, 10, 0, 10, 10, 0, 10];
  const squareCopy = square.slice();
  const squareTriangles = triangulatePolygon(square);
  assert.deepEqual(square, squareCopy, "input ring is not mutated");
  assert.equal(squareTriangles.length, 6, "square becomes two triangles");
  assert.equal(squareTriangles.length % 3, 0);
  let triangleSum = 0;
  for (let i = 0; i < squareTriangles.length; i += 3) {
    triangleSum += triangleArea(square, squareTriangles[i], squareTriangles[i + 1], squareTriangles[i + 2]);
  }
  assert.ok(Math.abs(triangleSum - ringArea(square, 0, 4)) < 1e-9, "triangles cover the square area");

  const concave = [0, 0, 4, 0, 4, 4, 2, 2, 0, 4];
  const concaveTriangles = triangulatePolygon(concave);
  assert.equal(concaveTriangles.length, 9, "five-vertex concave ring becomes three triangles");
  assert.ok(concaveTriangles.every((index) => Number.isInteger(index) && index >= 0 && index < 5));

  const withHole = [0, 0, 10, 0, 10, 10, 0, 10, 3, 3, 7, 3, 7, 7, 3, 7];
  const holes = [4];
  const holeCopy = holes.slice();
  const holeTriangles = triangulatePolygon(withHole, holes);
  assert.deepEqual(holes, holeCopy, "input holes are not mutated");
  assert.equal(holeTriangles.length % 3, 0);
  let holeSum = 0;
  for (let i = 0; i < holeTriangles.length; i += 3) {
    holeSum += triangleArea(withHole, holeTriangles[i], holeTriangles[i + 1], holeTriangles[i + 2]);
  }
  const expected = ringArea(withHole, 0, 4) - ringArea(withHole, 8, 4);
  assert.ok(Math.abs(holeSum - expected) < 1e-9, "triangles cover outer ring minus hole");

  const same = triangulatePolygon(withHole, holes);
  assert.deepEqual(holeTriangles, same, "same input gives the same triangle order");
});

test("adapter rejects short, ragged, non-finite and bad-hole input", () => {
  assert.throws(() => triangulatePolygon([0, 0, 1, 1]), /at least 3/);
  assert.throws(() => triangulatePolygon([0, 0, 1, 0, 1]), /multiple of 2/);
  assert.throws(() => triangulatePolygon([0, 0, 1, 0, Number.NaN, 1]), /finite/);
  assert.throws(() => triangulatePolygon([0, 0, 1, 0, 1, 1], null, 4), /dimensions/);
  assert.throws(() => triangulatePolygon([0, 0, 1, 0, 1, 1, 0, 1], [0]), /hole indices/);
  assert.throws(() => triangulatePolygon([0, 0, 1, 0, 1, 1, 0, 1], [2, 1]), /hole indices/);
  assert.throws(() => triangulatePolygon([0, 0, 1, 0, 1, 1, 0, 1], [9]), /hole indices/);
});
