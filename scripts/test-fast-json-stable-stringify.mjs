#!/usr/bin/env node
/* Pass 41: whole MIT fast-json-stable-stringify part, provenance, and apps stable stringify wiring. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { stableStringify } from "../packages/avante-engine-sdk/src/fast-json-stable-stringify.js";
import { fingerprint } from "../packages/avante-engine-sdk/src/apps.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "b3ab8bdfb91cb182c93475c2c3518d6224672bb4";
const LICENSE_SHA = "a833d366242c298cf1b10263516572fb8dcbe68eb5072cdcac2b4546e2b4eb36";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored fast-json-stable-stringify keeps its MIT license, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/fast-json-stable-stringify/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  assert.match(readFileSync(`${root}LICENSE`, "utf8"), /MIT license/);
  const entry = readRegistry().repos.find((repo) => repo.name === "fast-json-stable-stringify");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "2.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.files[entry.licenseFile], entry.licenseSha256);
  assert.ok(entry.files["index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test/nested.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("fast-json-stable-stringify declares no runtime dependencies or peers", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/fast-json-stable-stringify/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "fast-json-stable-stringify");
  assert.equal(pkg.version, "2.1.0");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
});

test("the adapter sorts nested keys and keeps JSON values stable", () => {
  assert.equal(stableStringify({ b: 2, a: 1 }), '{"a":1,"b":2}');
  assert.equal(stableStringify({ b: [2, { d: 4, c: 3 }], a: 1 }), '{"a":1,"b":[2,{"c":3,"d":4}]}');
  assert.equal(stableStringify("x"), '"x"');
  assert.equal(stableStringify(null), "null");
  assert.equal(stableStringify([3, 1, 2]), "[3,1,2]");
  assert.equal(stableStringify(undefined), undefined);
});

test("apps.js uses the vendored stable stringify through the adapter", () => {
  const source = readFileSync(new URL("../packages/avante-engine-sdk/src/apps.js", import.meta.url), "utf8");
  assert.match(source, /import \{ stableStringify \} from "\.\/fast-json-stable-stringify\.js";/);
  assert.match(source, /export \{ stableStringify \};/);
  assert.doesNotMatch(source, /export function stableStringify\(value\)/);
  assert.equal(fingerprint({ a: 1 }), fingerprint({ a: 1 }));
  assert.notEqual(fingerprint({ a: 1 }), fingerprint({ a: 2 }));
});
