#!/usr/bin/env node
/* R-416/R-418: whole MIT nanoid component, provenance, and URL-safe ID adapter
   with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { NANOID, newId, newIdFromAlphabet } from "../packages/avante-engine-sdk/src/nanoid.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "194748e3074ecf4252bde95afabf28141b83aade";
const LICENSE_SHA = "4383cb2c3608397ce7a4159502614ed66890f8999c2a9c056dd3b1024d6721f0";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored nanoid keeps its MIT license, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/nanoid/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  const licence = readFileSync(`${root}LICENSE`, "utf8");
  assert.match(licence, /The MIT License \(MIT\)/);
  const entry = readRegistry().repos.find((repo) => repo.name === "nanoid");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "6.0.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test/index.test.js"], "whole upstream test file is in the manifest");
  assert.equal(entry.files["test/index.test.js"], sha256(readFileSync(`${root}test/index.test.js`)));
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("nanoid declares no runtime dependencies or peers and supports Node 24", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/nanoid/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "nanoid");
  assert.equal(pkg.version, "6.0.2");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.type, "module");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.match(pkg.engines.node, /\^24/);
  assert.equal(NANOID.pin, PIN);
  assert.equal(NANOID.version, "6.0.2");
  assert.equal(NANOID.licence, "MIT");
  assert.equal(NANOID.maxLength, 64);
});

test("newId returns URL-safe IDs of the requested size and they are unique", () => {
  const ids = Array.from({ length: 200 }, () => newId());
  assert.equal(ids.length, new Set(ids).size);
  for (const id of ids) assert.match(id, /^[A-Za-z0-9_-]{21}$/);
  assert.match(newId(8), /^[A-Za-z0-9_-]{8}$/);
  assert.match(newId(32), /^[A-Za-z0-9_-]{32}$/);
});

test("newIdFromAlphabet uses only supplied characters and refuses invalid input", () => {
  const samples = Array.from({ length: 50 }, () => newIdFromAlphabet("abc", 6));
  for (const id of samples) assert.match(id, /^[abc]{6}$/);
  assert.equal(new Set(samples).size > 1, true);
  assert.throws(() => newId(0), /size must be an integer from 1 to 64/);
  assert.throws(() => newId(65), /size must be an integer from 1 to 64/);
  assert.throws(() => newId(1.5), /size must be an integer from 1 to 64/);
  assert.throws(() => newIdFromAlphabet("", 4), /alphabet must be a non-empty string/);
  assert.throws(() => newIdFromAlphabet(null, 4), /alphabet must be a non-empty string/);
});
