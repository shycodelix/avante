#!/usr/bin/env node
/* Pass 40: whole MIT escape-string-regexp part, provenance, and skill keyword wiring.
   The test imports the adapter and the wired skills export, so it fails before
   the vendored path exists and passes after the wiring. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { escapeStringRegexp } from "../packages/avante-engine-sdk/src/escape-string-regexp.js";
import { keywordHit } from "../packages/avante-engine-sdk/src/skills.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "ba9a4473850cb367936417e97f1f2191b7cc67dd";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored escape-string-regexp keeps its MIT license, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/escape-string-regexp/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}license`)), LICENSE_SHA);
  const licence = readFileSync(`${root}license`, "utf8");
  assert.match(licence, /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "escape-string-regexp");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "5.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.files.license, entry.licenseSha256);
  assert.ok(entry.files["index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("escape-string-regexp declares no runtime dependencies or peers", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/escape-string-regexp/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "escape-string-regexp");
  assert.equal(pkg.version, "5.0.0");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
});

test("the adapter escapes every regex special character and round-trips literally", () => {
  const samples = ["a+b(c)[d]{e}^$|\\", "a-b", "rust-anything", "c++", "a.b*c?", "读帖+1"];
  for (const sample of samples) {
    const escaped = escapeStringRegexp(sample);
    assert.equal(new RegExp(`^${escaped}$`).test(sample), true, `round trip ${sample}`);
    assert.equal(new RegExp(`^${escaped}$`).test(`${sample}x`), false, `literal ${sample}`);
  }
  assert.equal(escapeStringRegexp("a-b"), "a\\x2db");
  assert.equal(escapeStringRegexp(null), "");
});

test("skill keyword matching uses the vendored escape through the adapter", () => {
  const skillsSource = readFileSync(new URL("../packages/avante-engine-sdk/src/skills.js", import.meta.url), "utf8");
  assert.match(skillsSource, /import \{ escapeStringRegexp \} from "\.\/escape-string-regexp\.js";/);
  assert.equal(keywordHit("use rust-anything here", "rust-anything"), true);
  assert.equal(keywordHit("use rustxanything here", "rust-anything"), false);
  assert.equal(keywordHit("ui work on build", "ui"), true);
  assert.equal(keywordHit("only build work", "ui"), false);
  assert.equal(keywordHit("读帖 is the tool", "读帖"), true);
});
