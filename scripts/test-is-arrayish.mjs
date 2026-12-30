#!/usr/bin/env node
/* R-679: whole MIT qix-/node-is-arrayish 0.3.4 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-arrayish.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-arrayish/index.js")).href);
const { isArrayish } = adapter;

const PIN = "db809c0ff45fa21ce3e22c3bbf435614aedad21d";
const LICENSE_SHA = "92b07a2e5b0e051d37dde85042c736d6d551cfcbc0983f39d7ef903b3986bbc1";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "0915ef999ac468f9410e2214ccc1ab12e64eaac7a05595f71feb4a577bbdf196",
  "index.js": "9a0cb163890b6d87dd9d50ca48e0f11136248eb241c423340d6c0cb2da897cf5",
  "package.json": "65c3c2e30da5d14342a79f1c19323ad336ab2d66f126990973c514aac7193dc2",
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

function randomValue(random) {
  const mode = Math.floor(random() * 14);
  switch (mode) {
    case 0: return null;
    case 1: return undefined;
    case 2: return 0;
    case 3: return 1;
    case 4: return "";
    case 5: return "text";
    case 6: return [];
    case 7: return [1, 2, 3];
    case 8: return {};
    case 9: return { length: Math.floor(random() * 4) };
    case 10: return { length: Math.floor(random() * 4), splice() {} };
    case 11: {
      const obj = { length: 1 + Math.floor(random() * 4) };
      obj[obj.length - 1] = "x";
      return obj;
    }
    case 12: return Object.create(null);
    case 13: return new String("abc");
    default: return new Array(2);
  }
}

function explicitPredicate(value) {
  if (!value || typeof value === "string") return false;
  if (value instanceof Array || Array.isArray(value)) return true;
  return value.length >= 0 && (value.splice instanceof Function ||
    (Object.getOwnPropertyDescriptor(value, value.length - 1) && value.constructor.name !== "String"));
}

test("R-679 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-arrayish/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-arrayish/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-arrayish/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-arrayish");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/qix-/node-is-arrayish");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "0.3.4");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 5322);
  for (const expected of [
    "index.js", "package.json", "README.md", "LICENSE", "test/test.coffee", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-arrayish/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-arrayish/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-arrayish");
  assert.ok(licence);
  assert.equal(licence.name, "is-arrayish 0.3.4");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/qix-/node-is-arrayish/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-arrayish/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-arrayish 0\.3\.4/);
  assert.equal(adapter.IS_ARRAYISH_PROVENANCE.version, "0.3.4");
  assert.equal(adapter.IS_ARRAYISH_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_ARRAYISH_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_ARRAYISH_PROVENANCE.nested, {});
  assert.equal(adapter.default, isArrayish);
  assert.equal(isArrayish, raw.default);
});

test("R-679 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-arrayish/package.json"));
  assert.equal(upstream.name, "is-arrayish");
  assert.equal(upstream.version, "0.3.4");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["lint", "lint-staged", "test"]);
});

test("R-679 adapter: fixed arrays, array-likes, sparse objects, strings, falsy values and functions", () => {
  for (const value of [
    [], { length: 2, splice() {} }, new Array(2), { length: 2, 1: "x" },
  ]) {
    assert.equal(isArrayish(value), true, Object.prototype.toString.call(value));
  }
  const indexed = { length: 1 };
  Object.defineProperty(indexed, 0, { value: 1 });
  assert.equal(isArrayish(indexed), true);
  const fn = function () {};
  Object.defineProperty(fn, "splice", { value() {} });
  assert.equal(isArrayish(fn), true);
  for (const value of [{}, "", "abc", null, undefined, 0, 1, Object.create(null), new String("abc")]) {
    assert.equal(isArrayish(value), false, Object.prototype.toString.call(value));
  }
  for (const value of [{ length: 0 }, { length: 2 }, function () {}]) {
    assert.equal(isArrayish(value), undefined, Object.prototype.toString.call(value));
  }
});

test("R-679 property: 400 seeded values match raw vendor and preserve array-like invariants", () => {
  const random = seeded(679);
  for (let i = 0; i < 400; i += 1) {
    const value = randomValue(random);
    const actual = isArrayish(value);
    const expected = raw.default(value);
    assert.equal(actual, expected, `raw parity ${i}`);
    assert.equal(actual, explicitPredicate(value), `explicit predicate ${i}`);
    assert.equal(actual === true || actual === false || actual === undefined, true, `result type ${i}`);
    assert.equal(isArrayish(value), actual, `repeatable result ${i}`);
  }
});

test("R-679 call-site evaluation: no production is-arrayish adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-arrayish.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-arrayish|src\/is-arrayish\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-arrayish.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-arrayish.md"), /nothing can\s+be safely halved/);
});

test("R-679 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-arrayish/index.js");
  assert.match(vendor, /module\.exports = function isArrayish/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-arrayish.js");
  assert.match(adapterText, /vendor\/is-arrayish\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-arrayish.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-arrayish.md"), /No browser\s+run was made/);
});

test("R-679 embedded mirror: adapter and vendor CJS check array-likes outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-arrayish-embedded-"));
  try {
    const manifest = build({ out, revision: "r679-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-arrayish.js", "vendor/is-arrayish/index.js",
      "vendor/is-arrayish/package.json", "vendor/is-arrayish/LICENSE",
      "vendor/is-arrayish/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-arrayish.js")).href);
      assert.equal(embedded.isArrayish([1, 2]), true);
      assert.equal(embedded.default("not array"), false);
      assert.equal(embedded.IS_ARRAYISH_PROVENANCE.version, "0.3.4");
      assert.equal(embedded.default, embedded.isArrayish);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
