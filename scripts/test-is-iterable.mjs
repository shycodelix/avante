#!/usr/bin/env node
/* R-704: whole MIT hemanth/is-iterable 1.1.2 vendor tree,
   separate browser-safe ESM adapter, call-site evaluation, seeded invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-iterable.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-iterable/index.js")).href);
const { isIterable } = adapter;

const PIN = "9b4fdd7ba9d8f94e9d38f058272d4d685fa7251a";
const LICENSE_SHA = "a630036221455fa3ec4224a919c00da89fc5442118d36549ed1cc06d1a31b0d1";
const PUBLISHED = {
  "index.js": "ca333302f7b391bd0082df88b98ff09db8e2fde61cfa315827c768ea38d905a4",
  "license": LICENSE_SHA,
  "package.json": "7e8a98d9b7eb20cd7edb6ef74c5f88735f87cb0ce438bbe0313a505ab4c807b4",
  "readme.md": "0d6ad49d51f75f277468f94f2a7e1a98725ab86a32325235f918bf2f0ad1e17f",
};

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function walkJs(dir, out = []) {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

function* generator() {
  yield 1;
}

function explicitMatch(value) {
  return (typeof Symbol !== "undefined" && Symbol && "iterator" in Symbol
    && value != null && typeof value[Symbol.iterator] === "function");
}

test("R-704 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-iterable/license"), true);
  assert.equal(sha256(read("vendor/is-iterable/license")), LICENSE_SHA);
  assert.match(read("vendor/is-iterable/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-iterable");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/hemanth/is-iterable");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.1.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 5133);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-iterable/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-iterable/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-iterable");
  assert.ok(licence);
  assert.equal(licence.name, "is-iterable 1.1.2");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/hemanth/is-iterable/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-iterable/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-iterable 1\.1\.2/);
  assert.equal(adapter.IS_ITERABLE_PROVENANCE.version, "1.1.2");
  assert.equal(adapter.IS_ITERABLE_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_ITERABLE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_ITERABLE_PROVENANCE.nested, {});
  assert.equal(adapter.default, isIterable);
  assert.equal(isIterable, raw.default);
});

test("R-704 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-iterable/package.json"));
  assert.equal(upstream.name, "is-iterable");
  assert.equal(upstream.version, "1.1.2");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-704 adapter: fixed iterable values and non-iterables", () => {
  for (const value of ["abc", "", [1, 2], new Set([1]), new Map([[1, 2]]), new Uint8Array(1), new Int32Array(1), generator(), { [Symbol.iterator]() { return [][Symbol.iterator](); } }]) {
    assert.equal(isIterable(value), true, Object.prototype.toString.call(value));
  }
  for (const value of [{}, { a: 1 }, 0, 1, true, false, Symbol("x"), () => {}, { [Symbol.iterator]: 1 }, Object.create(null), null, undefined]) {
    assert.equal(isIterable(value), false, Object.prototype.toString.call(value));
  }
});

test("R-704 property: 400 seeded values match raw vendor and explicit iterable invariants", () => {
  const random = seeded(704);
  const values = [
    "abc", "", [1, 2], new Set([1]), new Map([[1, 2]]), new Uint8Array(1),
    new Int32Array(1), generator(), { [Symbol.iterator]() { return [][Symbol.iterator](); } },
    {}, { a: 1 }, 0, 1, true, false, Symbol("x"), () => {}, { [Symbol.iterator]: 1 },
    Object.create(null), null, undefined,
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const actual = isIterable(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isIterable(value), actual, `repeatable result ${i}`);
  }
});

test("R-704 call-site evaluation: no production is-iterable adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-iterable.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-iterable|src\/is-iterable\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-iterable.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-iterable.md"), /nothing can\s+be safely halved/);
});

test("R-704 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-iterable/index.js");
  assert.match(vendor, /module\.exports = function \(val\)/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-iterable.js");
  assert.match(adapterText, /vendor\/is-iterable\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-iterable.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-iterable.md"), /No browser\s+run was made/);
});

test("R-704 embedded mirror: adapter and vendor CJS check iterables outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-iterable-embedded-"));
  try {
    const manifest = build({ out, revision: "r704-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-iterable.js", "vendor/is-iterable/index.js",
      "vendor/is-iterable/package.json", "vendor/is-iterable/license",
      "vendor/is-iterable/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-iterable.js")).href);
      assert.equal(embedded.isIterable([1, 2]), true);
      assert.equal(embedded.default({}), false);
      assert.equal(embedded.IS_ITERABLE_PROVENANCE.version, "1.1.2");
      assert.equal(embedded.default, embedded.isIterable);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
