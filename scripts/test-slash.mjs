#!/usr/bin/env node
/* Pass 42: whole MIT slash part, provenance, and self-improve path wiring.
   The property test fails before the wiring because the old one-liner broke
   Windows extended-length paths; it passes after the adapter uses slash. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { slashPath } from "../packages/avante-engine-sdk/src/slash.js";
import { isLockfile, isSecretPath, isTestPath, normChangePath } from "../packages/avante-engine-sdk/src/self-improve.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "98b618f5a3bfcb5dd374b204868818845b87bb2f";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

test("vendored slash keeps its MIT license, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/slash/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}license`)), LICENSE_SHA);
  assert.match(readFileSync(`${root}license`, "utf8"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "slash");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "5.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.files[entry.licenseFile], entry.licenseSha256);
  assert.ok(entry.files["index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("slash declares no runtime dependencies or peers", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/slash/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "slash");
  assert.equal(pkg.version, "5.1.0");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
});

test("the adapter converts backslashes and keeps Windows extended-length paths intact", () => {
  assert.equal(slashPath("C:\\work\\file.js"), "C:/work/file.js");
  assert.equal(slashPath("\\\\?\\C:\\work\\file.js"), "\\\\?\\C:\\work\\file.js");
  assert.equal(slashPath("\\\\?\\UNC\\server\\share\\file"), "\\\\?\\UNC\\server\\share\\file");
  assert.equal(normChangePath("\\\\.\\src\\..\\x.js"), "src/../x.js".replace(/^/, "//./"));
  assert.equal(normChangePath("scripts\\test-a.mjs"), "scripts/test-a.mjs");
  assert.equal(isTestPath("scripts\\test-a.mjs"), true);
  assert.equal(isLockfile(".\\package-lock.json"), true);
  assert.equal(isSecretPath(".\\secrets\\a.json"), true);
});

test("property: normChangePath matches the old backslash replace for ordinary paths and preserves extended paths", () => {
  const chars = "abcXYZ0123\\/._-  ";
  const rng = seeded(42);
  for (let i = 0; i < 200; i += 1) {
    let sample = "";
    const length = Math.floor(rng() * 30);
    for (let j = 0; j < length; j += 1) sample += chars[Math.floor(rng() * chars.length)];
    const expected = String(sample ?? "").replace(/\\/g, "/").replace(/^\.\//, "").trim();
    assert.equal(normChangePath(sample), expected, JSON.stringify(sample));
    assert.equal(normChangePath(sample).includes("\\"), false);
  }
  for (const extended of ["\\\\?\\C:\\work\\file.js", "\\\\?\\UNC\\server\\share\\file"]) {
    assert.equal(normChangePath(extended), extended, "extended-length path stays intact");
  }
});

test("self-improve.js uses the vendored slash through the adapter", () => {
  const source = readFileSync(new URL("../packages/avante-engine-sdk/src/self-improve.js", import.meta.url), "utf8");
  assert.match(source, /import \{ slashPath \} from "\.\/slash\.js";/);
  assert.match(source, /export const normChangePath = \(path = ""\) => typeof path === "string" \? slashPath\(path\)/);
  assert.doesNotMatch(source, /String\(path \?\? ""\)\.replace\(\/\\\\\/g/);
});
