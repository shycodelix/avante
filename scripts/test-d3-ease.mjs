#!/usr/bin/env node
/* R-314/R-316: whole BSD-3-Clause d3-ease component, provenance, and
   deterministic easing adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { D3_EASE, cubicInOut } from "../packages/avante-engine-sdk/src/ease.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "4a37057588130cd791ebaaaf079f1a8f9be2b88e";
const LICENSE_SHA = "82f2a38e51f9013690c0cea086e901b33e51b5f0c3ba837941d7a58073c72917";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored d3-ease keeps its BSD-3-Clause LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/d3-ease/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  const licence = readFileSync(`${root}LICENSE`, "utf8");
  assert.match(licence, /Redistribution and use in source and binary forms/);
  assert.match(licence, /Neither the name of the author nor the names of contributors/);
  const entry = readRegistry().repos.find((repo) => repo.name === "d3-ease");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "3.0.2");
  assert.equal(entry.licence, "BSD-3-Clause");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["src/index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["src/cubic.js"], "vendored cubic source is in the manifest");
  assert.ok(entry.files["test/cubic-test.js"], "whole upstream test file is in the manifest");
  assert.ok(entry.files["img/cubicInOut.png"], "whole upstream image file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("d3-ease imports cleanly alone and has zero runtime dependencies or peers", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/d3-ease/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "d3-ease");
  assert.equal(pkg.version, "3.0.2");
  assert.equal(pkg.license, "BSD-3-Clause");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.equal(D3_EASE.pin, PIN);
  assert.equal(D3_EASE.version, "3.0.2");
  assert.equal(D3_EASE.licence, "BSD-3-Clause");
});

test("adapter keeps easing boundary values and stays monotonic on the unit interval", () => {
  assert.equal(cubicInOut(0), 0);
  assert.equal(cubicInOut(1), 1);
  assert.equal(cubicInOut(0.5), 0.5);
  assert.ok(Math.abs(cubicInOut(0.25) - 0.0625) < 1e-12);
  assert.ok(Math.abs(cubicInOut(0.75) - 0.9375) < 1e-12);
  let previous = -Infinity;
  for (let i = 0; i <= 100; i += 1) {
    const value = cubicInOut(i / 100);
    assert.ok(value >= previous, "easing never goes backwards");
    previous = value;
  }
});

test("adapter rejects non-finite and non-number inputs instead of guessing", () => {
  assert.throws(() => cubicInOut(NaN), /t must be a finite number/);
  assert.throws(() => cubicInOut(Infinity), /t must be a finite number/);
  assert.throws(() => cubicInOut("0.5"), /t must be a finite number/);
});
