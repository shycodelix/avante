#!/usr/bin/env node
/* R-357/R-359: whole MIT bezier-easing component, provenance, and a small
   deterministic cubic-bezier adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { BEZIER_EASING, createCubicBezier } from "../packages/avante-engine-sdk/src/bezier-easing.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "6b423c61f5d7c4464061afc724cd951b7c22cae2";
const LICENSE_SHA = "32bfd1097d45b41ca6792bf07b389b26ee4045e7f7db28349f4199eef889c516";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored bezier-easing keeps its MIT LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/bezier-easing/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  const licence = readFileSync(`${root}LICENSE`, "utf8");
  assert.match(licence, /Permission is hereby granted, free of charge/);
  const entry = readRegistry().repos.find((repo) => repo.name === "bezier-easing");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "3.2.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["src/index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test/test.test.js"], "whole upstream test file is in the manifest");
  assert.ok(entry.files["package-lock.json"], "whole upstream lockfile is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("bezier-easing imports cleanly alone and has zero runtime dependencies or peers", async () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/bezier-easing/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "bezier-easing");
  assert.equal(pkg.version, "3.2.0");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.equal(BEZIER_EASING.pin, PIN);
  assert.equal(BEZIER_EASING.version, "3.2.0");
  assert.equal(BEZIER_EASING.licence, "MIT");
  const upstream = await import("../vendor/bezier-easing/src/index.js");
  assert.equal(typeof upstream.default, "function");
});

test("adapter matches linear easing, fixes endpoints and clamps input outside [0, 1]", () => {
  const linear = createCubicBezier(0, 0, 1, 1);
  for (const x of [0, 0.25, 0.5, 0.75, 1]) {
    assert.ok(Math.abs(linear(x) - x) < 1e-9, `linear at ${x}`);
  }
  assert.equal(linear(-0.5), 0);
  assert.equal(linear(1.5), 1);
  const curve = createCubicBezier(0.16, 1, 0.3, 1);
  assert.equal(curve(0), 0);
  assert.equal(curve(1), 1);
  let previous = -Infinity;
  for (let step = 0; step <= 20; step += 1) {
    const value = curve(step / 20);
    assert.ok(Number.isFinite(value));
    assert.ok(value >= previous - 1e-9, "monotone non-decreasing ease curve");
    previous = value;
  }
});

test("adapter rejects non-finite points and x values outside [0, 1]", () => {
  for (const bad of [
    [NaN, 0, 1, 1],
    [0, Infinity, 1, 1],
    [0, 0, 1, -Infinity],
    [-0.1, 0, 1, 1],
    [0, 0, 1.1, 1],
    ["0", 0, 1, 1],
    [0, 0, 1, null],
  ]) {
    assert.throws(() => createCubicBezier(...bad), /bezier-easing:/);
  }
});
