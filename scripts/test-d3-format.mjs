#!/usr/bin/env node
/* R-296/R-298: whole ISC d3-format component, provenance, and deterministic
   number-format adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { D3_FORMAT, formatNumber } from "../packages/avante-engine-sdk/src/format.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "36eed1a337bac2e38b5b4d70cf7cb127f5de554f";
const LICENSE_SHA = "2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored d3-format keeps its ISC LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/d3-format/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  assert.match(readFileSync(`${root}LICENSE`, "utf8"), /Permission to use, copy, modify/);
  const entry = readRegistry().repos.find((repo) => repo.name === "d3-format");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "3.1.3");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["src/index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test/format-test.js"], "whole upstream test file is in the manifest");
  assert.ok(entry.files["locale/fr-FR.json"], "whole upstream locale file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("d3-format imports cleanly alone and has zero runtime dependencies", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/d3-format/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "d3-format");
  assert.equal(pkg.version, "3.1.3");
  assert.equal(pkg.license, "ISC");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.equal(D3_FORMAT.pin, PIN);
  assert.equal(D3_FORMAT.version, "3.1.3");
  assert.equal(D3_FORMAT.licence, "ISC");
});

test("adapter formats deterministic numbers and keeps the default locale untouched", () => {
  assert.equal(formatNumber(12345.678, ",.2f"), "12,345.68");
  assert.equal(formatNumber(42, "04d"), "0042");
  assert.equal(formatNumber(0.25, ".0%"), "25%");
  assert.equal(formatNumber(1530, ".2s"), "1.5k");
  assert.equal(formatNumber(7), "7");
  assert.equal(formatNumber(-3.5, ".1f"), "\u22123.5", "d3-format uses its Unicode minus sign");
});

test("adapter rejects non-finite values and non-string specifiers instead of guessing", () => {
  assert.throws(() => formatNumber(NaN, ",.2f"), /value must be a finite number/);
  assert.throws(() => formatNumber(Infinity), /value must be a finite number/);
  assert.throws(() => formatNumber("12", ""), /value must be a finite number/);
  assert.throws(() => formatNumber(12, null), /spec must be a string/);
});
