#!/usr/bin/env node
/* R-279/R-281: whole ISC d3-path component, provenance, and deterministic
   SVG path adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { PATH, tracePath } from "../packages/avante-engine-sdk/src/path.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "b9ab34592535861e44ce9db03de4db2c2c9c866a";
const LICENSE_SHA = "f5dff44740d51a1849b4d16b657eccf60577fb5d28d8ee46d33dcc780a11f94a";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored d3-path keeps its ISC LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/d3-path/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  assert.match(readFileSync(`${root}LICENSE`, "utf8"), /Permission to use, copy, modify/);
  const entry = readRegistry().repos.find((repo) => repo.name === "d3-path");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["src/index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test/path-test.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("d3-path imports cleanly alone and has zero runtime dependencies", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/d3-path/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "d3-path");
  assert.equal(pkg.version, "3.1.1");
  assert.equal(pkg.license, "ISC");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.equal(PATH.pin, PIN);
  assert.equal(PATH.version, "3.1.1");
  assert.equal(PATH.licence, "ISC");
});

test("adapter builds deterministic path text and rounds only when asked", () => {
  const commands = [["M", 0, 0], ["L", 10, 0], ["L", 10, 10], ["Z"]];
  const copy = commands.map((command) => command.slice());
  assert.equal(tracePath(commands), "M0,0L10,0L10,10Z");
  assert.deepEqual(commands, copy, "input commands are not mutated");
  assert.equal(tracePath([["M", 0.1234, 0.5678], ["L", 10.9876, 2.3456]], { digits: 2 }), "M0.12,0.57L10.99,2.35");
  assert.equal(tracePath([["M", 0, 0], ["Q", 5, 10, 10, 0], ["C", 1, 2, 3, 4, 5, 6], ["Z"]]), "M0,0Q5,10,10,0C1,2,3,4,5,6Z");
});

test("adapter rejects bad commands and bad digits instead of guessing", () => {
  assert.throws(() => tracePath([]), /non-empty array/);
  assert.throws(() => tracePath([["M", 0, 0], ["X", 1, 2]]), /M, L, Q, C or Z/);
  assert.throws(() => tracePath([["M", 0, 0], ["L", 1]]), /needs 2 numbers/);
  assert.throws(() => tracePath([["M", 0, 0], ["L", 1, Infinity]]), /finite number/);
  assert.throws(() => tracePath([["M", 0, 0]], { digits: 16 }), /0 to 15/);
});
