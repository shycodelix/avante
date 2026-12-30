#!/usr/bin/env node
/* R-713: whole MIT sindresorhus/is-generator-fn 3.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-generator-fn.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-generator-fn/index.js")).href);
const { isGeneratorFunction } = adapter;

const PIN = "a0ca3f924419cc804e55fee55d9dcc95744bb8fe";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "c9c84081215d2f9732545e49a75355f4cbdfd144d024a202b714f398c9379882",
  "index.js": "71c38ad972929b8d45929521c2c1938397e648ac8ef95e9886ee7a4203beee31",
  "license": LICENSE_SHA,
  "package.json": "3421168977a225ff739e6fa5f77c8527e92a4213891f8fbfa87b0d53d9329c90",
  "readme.md": "5dfd4ad86465da7cd1319da0544e0e1454d751c760676db29fc9e8ea72f0c2e2",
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

function explicitMatch(value) {
  if (typeof value !== "function") return false;
  return Boolean(value.constructor && value.constructor.name === "GeneratorFunction")
    || Object.prototype.toString.call(value) === "[object GeneratorFunction]";
}

test("R-713 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-generator-fn/license"), true);
  assert.equal(sha256(read("vendor/is-generator-fn/license")), LICENSE_SHA);
  assert.match(read("vendor/is-generator-fn/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-generator-fn");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-generator-fn");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 5126);
  for (const expected of ["index.js", "index.d.ts", "package.json", "readme.md", "license", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-generator-fn/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-generator-fn/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-generator-fn");
  assert.ok(licence);
  assert.equal(licence.name, "is-generator-fn 3.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-generator-fn/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-generator-fn/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-generator-fn 3\.0\.0/);
  assert.equal(adapter.IS_GENERATOR_FN_PROVENANCE.version, "3.0.0");
  assert.equal(adapter.IS_GENERATOR_FN_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_GENERATOR_FN_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_GENERATOR_FN_PROVENANCE.nested, {});
  assert.equal(adapter.default, isGeneratorFunction);
  assert.equal(isGeneratorFunction, raw.default);
});

test("R-713 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-generator-fn/package.json"));
  assert.equal(upstream.name, "is-generator-fn");
  assert.equal(upstream.version, "3.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-713 adapter: fixed generator kinds and related function rejection", () => {
  const generator = function* gen() {};
  const asyncGenerator = async function* asyncGen() {};
  const asyncFunction = async () => {};
  class C {}
  for (const value of [generator, function* () {}, generator.bind(null)]) {
    assert.equal(isGeneratorFunction(value), true, Object.prototype.toString.call(value));
  }
  for (const value of [Object.getPrototypeOf(generator).constructor, function () {}, () => {}, asyncFunction, asyncGenerator, C, function () {}.bind(null), "gen", 1, true, false, null, undefined, {}, [], Symbol("x")]) {
    assert.equal(isGeneratorFunction(value), false, Object.prototype.toString.call(value));
  }
});

test("R-713 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(713);
  const generator = function* gen() {};
  const values = [
    generator, function* () {}, generator.bind(null), Object.getPrototypeOf(generator).constructor,
    function () {}, () => {}, async () => {}, async function* asyncGen() {}, class C {},
    function () {}.bind(null), { constructor: { name: "GeneratorFunction" } },
    "gen", 1, 0, true, false, null, undefined, {}, [], /x/, Symbol("x"),
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const actual = isGeneratorFunction(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isGeneratorFunction(value), actual, `repeatable result ${i}`);
  }
});

test("R-713 call-site evaluation: no production is-generator-fn adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-generator-fn.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-generator-fn|src\/is-generator-fn\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-generator-fn.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-generator-fn.md"), /nothing can\s+be safely halved/);
});

test("R-713 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-generator-fn/index.js");
  assert.match(vendor, /export default function isGeneratorFunction/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-generator-fn.js");
  assert.match(adapterText, /vendor\/is-generator-fn\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-generator-fn.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-generator-fn.md"), /No browser\s+run was made/);
});

test("R-713 embedded mirror: adapter and vendor ESM check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-generator-fn-embedded-"));
  try {
    const manifest = build({ out, revision: "r713-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-generator-fn.js", "vendor/is-generator-fn/index.js",
      "vendor/is-generator-fn/package.json", "vendor/is-generator-fn/license",
      "vendor/is-generator-fn/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-generator-fn.js")).href);
      assert.equal(embedded.isGeneratorFunction(function* () {}), true);
      assert.equal(embedded.default(function () {}), false);
      assert.equal(embedded.IS_GENERATOR_FN_PROVENANCE.version, "3.0.0");
      assert.equal(embedded.default, embedded.isGeneratorFunction);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
