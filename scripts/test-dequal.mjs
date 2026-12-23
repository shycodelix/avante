#!/usr/bin/env node
/* R-413/R-415: whole MIT dequal component, provenance, and deterministic
   structural equality adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { DEQUAL, deepEqual } from "../packages/avante-engine-sdk/src/dequal.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "37c21f675c1f538f2d4b63ebf19a161411e7a5fd";
const LICENSE_SHA = "306fa513e39b23a6e8747520de761809d206b99800ef41907b530226574c59ae";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored dequal keeps its MIT license, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/dequal/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}license`)), LICENSE_SHA);
  const licence = readFileSync(`${root}license`, "utf8");
  assert.match(licence, /The MIT License \(MIT\)/);
  const entry = readRegistry().repos.find((repo) => repo.name === "dequal");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "2.0.3");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.files.license, entry.licenseSha256);
  assert.ok(entry.files["src/index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["src/lite.js"], "vendored lite source is in the manifest");
  assert.ok(entry.files["test/index.js"], "whole upstream test file is in the manifest");
  assert.ok(entry.files["test/lite.js"], "whole upstream lite test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("dequal declares no runtime dependencies or peers and pins the adapter", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/dequal/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "dequal");
  assert.equal(pkg.version, "2.0.3");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.equal(DEQUAL.pin, PIN);
  assert.equal(DEQUAL.version, "2.0.3");
  assert.equal(DEQUAL.licence, "MIT");
});

test("deepEqual compares nested structures, maps, sets, dates, regexps and NaN", () => {
  assert.equal(deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }), true);
  assert.equal(deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 3 }] }), false);
  assert.equal(deepEqual(new Date(1000), new Date(1000)), true);
  assert.equal(deepEqual(/x/gi, /x/gi), true);
  assert.equal(deepEqual(new Map([["a", { b: 1 }]]), new Map([["a", { b: 1 }]])), true);
  assert.equal(deepEqual(new Set([{ a: 1 }]), new Set([{ a: 1 }])), true);
  assert.equal(deepEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2])), true);
  assert.equal(deepEqual(NaN, NaN), true);
  assert.equal(deepEqual({ a: 1 }, { a: 1, b: undefined }), false);
});

test("deepEqual is reflexive and symmetric on the fixture sample", () => {
  const samples = [null, undefined, 0, "x", [1, { a: 2 }], { k: true }, new Date(5), /r/iu, new Map([["k", 1]]), new Set([1, 2])];
  for (const a of samples) {
    assert.equal(deepEqual(a, a), true, "reflexive");
    for (const b of samples) {
      assert.equal(deepEqual(a, b), deepEqual(b, a), "symmetric");
    }
  }
});
