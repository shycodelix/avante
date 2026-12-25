#!/usr/bin/env node
/* Pass 44: whole MIT base64-js part, provenance, and apps-provider wiring.
   Invariant: the adapter agrees with Node's Buffer on every seeded byte array,
   and the hand-written helpers are gone from apps-providers.js. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { base64Decode, base64Encode, base64UrlEncode } from "../packages/avante-engine-sdk/src/base64-js.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "88957c9943c7e2a0f03cdf73e71d579e433627d3";
const LICENSE_SHA = "5b37224c080cdcc97c871ada971c224e9926370fe74f11b539aa1cf9f3b1aca1";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

test("vendored base64-js keeps its MIT license, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/base64-js/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  assert.match(readFileSync(`${root}LICENSE`, "utf8"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "base64-js");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "1.5.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.branch, "master");
  assert.equal(entry.files[entry.licenseFile], entry.licenseSha256);
  assert.ok(entry.files["index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test/convert.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("base64-js declares no runtime dependencies or peers", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/base64-js/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "base64-js");
  assert.equal(pkg.version, "1.5.1");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
});

test("property: base64 adapter matches Node Buffer for seeded bytes and URL-safe round trips", () => {
  const rng = seeded(44);
  for (let i = 0; i < 80; i += 1) {
    const length = Math.floor(rng() * 96);
    const bytes = Uint8Array.from({ length }, () => Math.floor(rng() * 256));
    const expected = Buffer.from(bytes).toString("base64");
    assert.equal(base64Encode(bytes), expected);
    assert.equal(base64UrlEncode(bytes), expected.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, ""));
    for (const input of [expected, base64UrlEncode(bytes)]) {
      assert.deepEqual(Array.from(base64Decode(input)), Array.from(bytes));
    }
  }
  const text = "héllo 😀\n";
  assert.equal(base64Encode(text), Buffer.from(text, "utf8").toString("base64"));
});

test("apps-providers.js uses the vendored base64-js adapter and drops hand-written helpers", () => {
  const source = readFileSync(new URL("../packages/avante-engine-sdk/src/apps-providers.js", import.meta.url), "utf8");
  assert.match(source, /import \{ base64Decode, base64Encode, base64UrlEncode \} from "\.\/base64-js\.js";/);
  assert.match(source, /return base64UrlEncode\(/);
  assert.match(source, /content: base64Encode\(a\.content\)/);
  assert.match(source, /bytes = base64Decode\(response\.base64\)/);
  assert.doesNotMatch(source, /function b64url|function plainBase64|function decodeBase64/);
});
