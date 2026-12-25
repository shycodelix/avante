#!/usr/bin/env node
/* R-331/R-333: whole ISC d3-dispatch component, provenance, and a small named
   event adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { D3_DISPATCH, createDispatcher } from "../packages/avante-engine-sdk/src/dispatch.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "3d7d734c26a09a7d97c566808f311201602c7267";
const LICENSE_SHA = "2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored d3-dispatch keeps its ISC LICENSE, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/d3-dispatch/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  const licence = readFileSync(`${root}LICENSE`, "utf8");
  assert.match(licence, /Permission to use, copy, modify, and\/or distribute/);
  const entry = readRegistry().repos.find((repo) => repo.name === "d3-dispatch");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "3.0.2");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["src/index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["src/dispatch.js"], "vendored dispatch source is in the manifest");
  assert.ok(entry.files["test/dispatch-test.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("d3-dispatch imports cleanly alone and has zero runtime dependencies or peers", async () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/d3-dispatch/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "d3-dispatch");
  assert.equal(pkg.version, "3.0.2");
  assert.equal(pkg.license, "ISC");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.equal(D3_DISPATCH.pin, PIN);
  assert.equal(D3_DISPATCH.version, "3.0.2");
  assert.equal(D3_DISPATCH.licence, "ISC");
  const upstream = await import("../vendor/d3-dispatch/src/index.js");
  assert.equal(typeof upstream.dispatch, "function");
});

test("adapter calls handlers in registration order with the supplied arguments", () => {
  const bus = createDispatcher(["start", "end"]);
  const log = [];
  bus.on("start", (...args) => log.push(["first", ...args]));
  bus.on("start", (...args) => log.push(["second", ...args]));
  bus.on("end", (value) => log.push(["end", value]));
  bus.call("start", 7, "go").call("end", 9);
  assert.deepEqual(log, [
    ["first", 7, "go"],
    ["second", 7, "go"],
    ["end", 9],
  ]);
  assert.deepEqual(bus.types, ["start", "end"]);
});

test("adapter removes listeners and rejects unknown types and bad callbacks", () => {
  const bus = createDispatcher(["start", "end"]);
  let count = 0;
  bus.on("start", () => { count += 1; });
  bus.off("start");
  bus.call("start");
  assert.equal(count, 0);
  assert.throws(() => bus.call("missing"), /unknown type: missing/);
  assert.throws(() => bus.on("start", "not a function"), /invalid callback/);
  assert.throws(() => createDispatcher(["bad type"]), /illegal type/);
});
