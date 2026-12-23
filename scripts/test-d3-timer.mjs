#!/usr/bin/env node
/* R-305/R-307: whole ISC d3-timer component, provenance, and deterministic
   timer adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { D3_TIMER, nowMs, startTimer } from "../packages/avante-engine-sdk/src/timer.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "9791611274aa7ab05f2a1015b27e4a0aa7181284";
const LICENSE_SHA = "2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored d3-timer keeps its ISC LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/d3-timer/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  assert.match(readFileSync(`${root}LICENSE`, "utf8"), /Permission to use, copy, modify/);
  const entry = readRegistry().repos.find((repo) => repo.name === "d3-timer");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "3.0.2");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["src/index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["src/timer.js"], "vendored timer source is in the manifest");
  assert.ok(entry.files["test/timer-test.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("d3-timer imports cleanly alone and has zero runtime dependencies", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/d3-timer/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "d3-timer");
  assert.equal(pkg.version, "3.0.2");
  assert.equal(pkg.license, "ISC");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.equal(D3_TIMER.pin, PIN);
  assert.equal(D3_TIMER.version, "3.0.2");
  assert.equal(D3_TIMER.licence, "ISC");
});

test("adapter reads the clock and schedules one real timer callback", async () => {
  assert.equal(typeof nowMs(), "number");
  assert.ok(Number.isFinite(nowMs()));
  await new Promise((resolve, reject) => {
    const guard = setTimeout(() => reject(new Error("timer did not fire")), 500);
    guard.unref?.();
    let handle;
    handle = startTimer((elapsed) => {
      clearTimeout(guard);
      handle.stop();
      try {
        assert.equal(typeof elapsed, "number");
        assert.ok(Number.isFinite(elapsed));
        resolve();
      } catch (error) {
        reject(error);
      }
    }, 1);
  });
});

test("adapter rejects invalid callbacks, delays and start times instead of guessing", () => {
  assert.throws(() => startTimer(null), /callback must be a function/);
  assert.throws(() => startTimer(() => {}, -1), /delay must be a non-negative finite number/);
  assert.throws(() => startTimer(() => {}, NaN), /delay must be a non-negative finite number/);
  assert.throws(() => startTimer(() => {}, 0, Infinity), /time must be a finite number/);
});
