#!/usr/bin/env node
/* R-701: whole MIT mk-pmb/is-error-js 2.2.2 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-error.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-error/index.js")).href);
const { isError } = adapter;

const PIN = "eb9f8288a8917f84227488e6057b69b254e13dff";
const LICENSE_SHA = "aa0723af232be8bf3b2f937f788909c1596d3ac613c4b3ce9403bbc00034e518";
const PUBLISHED = {
  ".jshintrc": "1155f5d1cafada673180fd34d1ffd4d1a6d78bc63b17b6a787212a42941b2a91",
  ".travis.yml": "0f96a463936490aa28d418da7fcae8b13c1dffbdd54fe003928466cc0db79cee",
  "LICENSE": LICENSE_SHA,
  "README.md": "2cb3d014fff194cc88cbf6061f266e23f8412e2cdf653d18e9d7ccd7b961c5e2",
  "index.js": "f7b1da957089a9392466ca9e8d30e1477bacd918e8293e08119f2e21cb916591",
  "package.json": "7c7ef10a6df26284e40ff8b862e354a43b3b3f06d56678688f4c7c8413f8684c",
  "test/index.js": "6768a32e3252141f5d72e5c4f64ccba3d6aada41ea126d8dbc8178f0cef631c4",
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

function explicitError(value) {
  if (typeof value !== "object") return false;
  if (value instanceof Error) return true;
  let current = value;
  while (current) {
    if (Object.prototype.toString.call(current) === "[object Error]") return true;
    current = Object.getPrototypeOf(current);
  }
  return false;
}

test("R-701 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-error/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-error/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-error/LICENSE"), /MIT/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-error");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/mk-pmb/is-error-js");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.2.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 7771);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "test/index.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-error/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-error/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-error");
  assert.ok(licence);
  assert.equal(licence.name, "is-error 2.2.2");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/mk-pmb/is-error-js/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-error/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-error 2\.2\.2/);
  assert.equal(adapter.IS_ERROR_PROVENANCE.version, "2.2.2");
  assert.equal(adapter.IS_ERROR_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_ERROR_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_ERROR_PROVENANCE.nested, {});
  assert.equal(adapter.default, isError);
  assert.equal(isError, raw.default);
});

test("R-701 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-error/package.json"));
  assert.equal(upstream.name, "is-error");
  assert.equal(upstream.version, "2.2.2");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["check-cover", "cover", "jshint", "test", "travis", "unit-test", "view-cover"]);
});

test("R-701 adapter: fixed errors, subclasses, error-like objects and non-errors", () => {
  class CustomError extends Error {}
  const protoError = Object.create(Error.prototype);
  const taggedError = { [Symbol.toStringTag]: "Error" };
  const chainError = Object.create(taggedError);
  for (const value of [new Error("x"), new TypeError("x"), new RangeError("x"), new CustomError("x"), protoError, taggedError, chainError]) {
    assert.equal(isError(value), true, String(value));
  }
  for (const value of [null, undefined, "Error", 1, true, false, () => {}, {}, [], new Date(), /x/, { message: "x", name: "Error" }]) {
    assert.equal(isError(value), false, String(value));
  }
  assert.equal(typeof isError(new Error("x")), "boolean");
});

test("R-701 property: 400 seeded values match raw vendor and explicit error invariants", () => {
  const random = seeded(701);
  class SubError extends Error {}
  const taggedError = { [Symbol.toStringTag]: "Error" };
  const chainError = Object.create(taggedError);
  const values = [
    new Error("e"), new TypeError("t"), new RangeError("r"), new SubError("s"),
    Object.create(Error.prototype), taggedError, chainError,
    null, undefined, "Error", 0, 1, true, false, () => {}, {}, [], new Date(), /x/,
    { message: "x", name: "Error" }, Object.create(null),
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const actual = isError(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitError(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isError(value), actual, `repeatable result ${i}`);
  }
});

test("R-701 call-site evaluation: no production is-error adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-error.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-error|src\/is-error\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-error.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-error.md"), /nothing can\s+be safely halved/);
});

test("R-701 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-error/index.js");
  assert.match(vendor, /module\.exports = function isError/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-error.js");
  assert.match(adapterText, /vendor\/is-error\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-error.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-error.md"), /No browser\s+run was made/);
});

test("R-701 embedded mirror: adapter and vendor CJS check errors outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-error-embedded-"));
  try {
    const manifest = build({ out, revision: "r701-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-error.js", "vendor/is-error/index.js",
      "vendor/is-error/package.json", "vendor/is-error/LICENSE",
      "vendor/is-error/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-error.js")).href);
      assert.equal(embedded.isError(new Error("x")), true);
      assert.equal(embedded.default({}), false);
      assert.equal(embedded.IS_ERROR_PROVENANCE.version, "2.2.2");
      assert.equal(embedded.default, embedded.isError);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
