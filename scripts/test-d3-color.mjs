#!/usr/bin/env node
/* R-322/R-324: whole ISC d3-color component, provenance, and deterministic
   colour normalizer with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { D3_COLOR, normalizeHex } from "../packages/avante-engine-sdk/src/color.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "67b05a924a85e79016254dbbd5ddccc46f51edc6";
const LICENSE_SHA = "2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored d3-color keeps its ISC LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/d3-color/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  const licence = readFileSync(`${root}LICENSE`, "utf8");
  assert.match(licence, /Permission to use, copy, modify, and\/or distribute/);
  const entry = readRegistry().repos.find((repo) => repo.name === "d3-color");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "3.1.1");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["src/index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["src/color.js"], "vendored color source is in the manifest");
  assert.ok(entry.files["src/lab.js"], "vendored lab source is in the manifest");
  assert.ok(entry.files["test/color-test.js"], "whole upstream test file is in the manifest");
  assert.ok(entry.files["test/lab-test.js"], "whole upstream lab test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("d3-color imports cleanly alone and has zero runtime dependencies or peers", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/d3-color/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "d3-color");
  assert.equal(pkg.version, "3.1.1");
  assert.equal(pkg.license, "ISC");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.equal(D3_COLOR.pin, PIN);
  assert.equal(D3_COLOR.version, "3.1.1");
  assert.equal(D3_COLOR.licence, "ISC");
});

test("adapter normalizes named, hex and rgb colours to the same lowercase #rrggbb", () => {
  assert.equal(normalizeHex("steelblue"), "#4682b4");
  assert.equal(normalizeHex("#4682B4"), "#4682b4");
  assert.equal(normalizeHex("  #4682b4  "), "#4682b4");
  assert.equal(normalizeHex("rgb(70, 130, 180)"), "#4682b4");
  assert.equal(normalizeHex("rgb(10,20,30)"), "#0a141e");
  assert.equal(normalizeHex("rebeccapurple"), "#663399");
  assert.equal(normalizeHex("#663399"), "#663399");
});

test("adapter rejects empty, non-string and unknown colour values instead of guessing", () => {
  assert.throws(() => normalizeHex(""), /non-empty string/);
  assert.throws(() => normalizeHex("   "), /non-empty string/);
  assert.throws(() => normalizeHex(null), /non-empty string/);
  assert.throws(() => normalizeHex(123), /non-empty string/);
  assert.throws(() => normalizeHex("not-a-color"), /cannot parse/);
  assert.throws(() => normalizeHex("transparent"), /cannot parse/);
});
