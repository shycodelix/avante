#!/usr/bin/env node
/* R-373/R-375: whole ISC point-geometry part, provenance, and a small 2D
   point adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import {
  POINT_GEOMETRY,
  createPoint,
  distanceBetween,
  rotatePoint,
  translatePoint,
} from "../packages/avante-engine-sdk/src/point-geometry.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "6e13572084dd07d5f038e6073985d1bffb2fee7d";
const LICENSE_SHA = "0c0ede0036a425ff8b2d49341ea9aa8eccbeeae1ac4eb59874c9dd8bcf5186d3";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored point-geometry keeps its ISC LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/point-geometry/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  const licence = readFileSync(`${root}LICENSE`, "utf8");
  assert.match(licence, /Permission to use, copy, modify, and\/or distribute/);
  const entry = readRegistry().repos.find((repo) => repo.name === "point-geometry");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "1.1.0");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.licenseFile, "LICENSE");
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

test("point-geometry imports cleanly alone and has zero runtime dependencies or peers", async () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/point-geometry/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "@mapbox/point-geometry");
  assert.equal(pkg.version, "1.1.0");
  assert.equal(pkg.license, "ISC");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.equal(POINT_GEOMETRY.pin, PIN);
  assert.equal(POINT_GEOMETRY.version, "1.1.0");
  assert.equal(POINT_GEOMETRY.licence, "ISC");
  const upstream = await import("../vendor/point-geometry/index.js");
  assert.equal(typeof upstream.default, "function");
  const direct = new upstream.default(3, 4).rotate(Math.PI / 2);
  assert.ok(Math.abs(direct.x + 4) < 1e-12);
  assert.ok(Math.abs(direct.y - 3) < 1e-12);
  assert.ok(Math.abs(direct.mag() - 5) < 1e-12);
});

test("point-geometry adapter preserves distance and magnitude and never mutates inputs", () => {
  const point = Object.freeze({ x: 3, y: 4 });
  const translated = translatePoint(point, 2, -1);
  assert.deepEqual(translated, { x: 5, y: 3 });
  assert.deepEqual(point, { x: 3, y: 4 });
  const rotated = rotatePoint(point, Math.PI / 2);
  assert.ok(Math.abs(rotated.x + 4) < 1e-12);
  assert.ok(Math.abs(rotated.y - 3) < 1e-12);
  assert.ok(Math.abs(Math.hypot(rotated.x, rotated.y) - Math.hypot(point.x, point.y)) < 1e-12);
  assert.ok(Math.abs(distanceBetween({ x: 0, y: 0 }, { x: 3, y: 4 }) - 5) < 1e-12);
  assert.ok(Math.abs(createPoint(-2, 7).mag() - Math.hypot(-2, 7)) < 1e-12);
  assert.ok(Object.isFrozen(rotated));
  assert.ok(Object.isFrozen(translated));
});

test("point-geometry adapter rejects non-finite coordinates, angles and offsets", () => {
  assert.throws(() => createPoint(NaN, 0), /point-geometry:/);
  assert.throws(() => createPoint(0, Infinity), /point-geometry:/);
  assert.throws(() => createPoint("0", 0), /point-geometry:/);
  assert.throws(() => rotatePoint(null, 0), /point-geometry:/);
  assert.throws(() => rotatePoint({ x: 0, y: "1" }, 0), /point-geometry:/);
  assert.throws(() => rotatePoint({ x: 0, y: 0 }, NaN), /point-geometry:/);
  assert.throws(() => translatePoint({ x: 0, y: 0 }, Infinity, 0), /point-geometry:/);
  assert.throws(() => distanceBetween({ x: 0, y: 0 }, { x: 0 }), /point-geometry:/);
});
