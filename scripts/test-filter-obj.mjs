#!/usr/bin/env node
/* R-642: whole MIT sindresorhus/filter-obj v6.1.0 vendor tree,
   separate browser-safe adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/filter-obj.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/filter-obj/index.js")).href);
const { includeKeys, excludeKeys } = adapter;

const PIN = "7bcfe43cb7bfa8fd553110e0a04043e73f5e78f9";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "06514730ffe3cb52cd21df70dcab633eaa9d1875a245a37efb921853c259c5bd",
  "package.json": "47a5aa85d0a7bc571db4e1b5f2342b89fd38a918c0c544aae05beae6e26d2edf",
  "index.js": "9af064b051a4b4400376cb696c40479ee9692d51de3ca4fcbe79a5c864e93af8",
  "index.d.ts": "cd3367411d08d0d3c9eaacb49ec0d29425faef27df397bb7adf36a1ef67ea188",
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
    else if (/\.(?:m?js|cjs)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

function ownSnapshot(object) {
  const keys = Reflect.ownKeys(object);
  const descriptors = Object.getOwnPropertyDescriptors(object);
  return { keys, descriptors, values: keys.map((key) => object[key]), proto: Object.getPrototypeOf(object) };
}

test("R-642 vendor: whole pinned MIT filter-obj repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/filter-obj/license"), true);
  assert.equal(sha256(read("vendor/filter-obj/license")), LICENSE_SHA);
  assert.match(read("vendor/filter-obj/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "filter-obj");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/filter-obj");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "6.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 15133);
  for (const expected of ["index.js", "index.d.ts", "test.js", "benchmark.js", "index.test-d.ts", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/filter-obj/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/filter-obj/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "filter-obj");
  assert.ok(licence);
  assert.equal(licence.name, "filter-obj 6.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/filter-obj/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/filter-obj/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /filter-obj 6\.1\.0/);
  assert.equal(adapter.FILTER_OBJ_PROVENANCE.version, "6.1.0");
  assert.equal(adapter.FILTER_OBJ_PROVENANCE.commit, PIN);
  assert.equal(adapter.FILTER_OBJ_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.FILTER_OBJ_PROVENANCE.nested, {});
  assert.equal(typeof includeKeys, "function");
  assert.equal(typeof excludeKeys, "function");
});

test("R-642 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/filter-obj/package.json"));
  assert.equal(upstream.name, "filter-obj");
  assert.equal(upstream.version, "6.1.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.sideEffects, false);
  assert.deepEqual(upstream.exports, { types: "./index.d.ts", default: "./index.js" });
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-642 adapter: fixed filtering, descriptor, symbol, inherited and prototype behavior", () => {
  assert.equal(Object.keys(includeKeys({ foo: true, bar: false }, () => true)).length, 2);
  assert.equal(Object.keys(includeKeys({ foo: true, bar: false }, () => false)).length, 0);
  assert.equal(includeKeys({ foo: true }, (key) => key === "foo").foo, true);
  assert.equal(includeKeys({ foo: "test" }, (key, value) => value === "test").foo, "test");
  assert.equal(includeKeys({ foo: true }, (key, value, object) => object.foo).foo, true);
  assert.deepEqual(Object.keys(includeKeys({ foo: true, bar: false }, ["foo"])), ["foo"]);
  assert.deepEqual(Object.keys(includeKeys({ foo: true, bar: false }, new Set(["foo"]))), ["foo"]);

  const symbol = Symbol("test");
  const symbolInput = { [symbol]: true, visible: 1 };
  assert.equal(includeKeys(symbolInput, () => true)[symbol], true);
  assert.equal(excludeKeys(symbolInput, () => false)[symbol], true);

  const nonEnumerable = Object.defineProperty({}, "test", { value: true, enumerable: false });
  assert.equal(includeKeys(nonEnumerable, () => true).test, undefined);
  assert.equal(excludeKeys(nonEnumerable, () => false).test, undefined);

  const descriptor = { get() { return 1; }, set() {}, enumerable: true, configurable: false };
  const descriptorInput = Object.defineProperty({}, "test", descriptor);
  assert.deepEqual(Object.getOwnPropertyDescriptor(includeKeys(descriptorInput, () => true), "test"), descriptor);
  assert.deepEqual(Object.getOwnPropertyDescriptor(includeKeys(descriptorInput, ["test"]), "test"), descriptor);
  assert.deepEqual(Object.getOwnPropertyDescriptor(excludeKeys(descriptorInput, () => false), "test"), descriptor);
  assert.deepEqual(Object.getOwnPropertyDescriptor(excludeKeys(descriptorInput, []), "test"), descriptor);

  const Parent = class { test() {} };
  const Child = class extends Parent {};
  const inherited = new Child();
  assert.equal(includeKeys(inherited, () => true).test, undefined);
  assert.equal(excludeKeys(inherited, () => false).test, undefined);

  const protoInput = { __proto__: { foo: true } };
  assert.deepEqual(includeKeys(protoInput, () => true), protoInput);
  assert.deepEqual(excludeKeys(protoInput, () => false), protoInput);

  assert.equal(Object.keys(excludeKeys({ foo: true, bar: false }, () => true)).length, 0);
  assert.equal(Object.keys(excludeKeys({ foo: true, bar: false }, () => false)).length, 2);
  assert.deepEqual(Object.keys(excludeKeys({ foo: true, bar: false }, ["bar"])), ["foo"]);
  assert.deepEqual(Object.keys(excludeKeys({ foo: true, bar: false }, new Set(["bar"]))), ["foo"]);
});

test("R-642 property: 400 seeded inputs match raw vendor and filtering invariants", () => {
  const random = seeded(642);
  for (let i = 0; i < 400; i += 1) {
    const input = {};
    const count = Math.floor(random() * 7);
    for (let j = 0; j < count; j += 1) input[`k${j}`] = random() < 0.5 ? j : `v${j}`;
    const symbol = Symbol(`s${i}`);
    if (random() < 0.5) input[symbol] = `symbol-${i}`;
    const keys = [...Object.keys(input), ...Object.getOwnPropertySymbols(input).filter((key) => Object.getOwnPropertyDescriptor(input, key)?.enumerable)];
    const chosen = new Set(keys.filter(() => random() < 0.5));
    const fixed = (key) => chosen.has(key);
    const seen = [];
    const predicate = (key, value, object) => {
      assert.equal(object, input);
      seen.push(key);
      return chosen.has(key);
    };
    const actualInclude = includeKeys(input, predicate);
    assert.deepEqual(seen, keys);
    assert.equal(actualInclude === input, false);
    assert.deepEqual(ownSnapshot(actualInclude), ownSnapshot(raw.includeKeys(input, predicate)));
    assert.deepEqual(Reflect.ownKeys(actualInclude), Reflect.ownKeys(input).filter(fixed));
    for (const key of Reflect.ownKeys(actualInclude)) {
      assert.deepEqual(Object.getOwnPropertyDescriptor(actualInclude, key), Object.getOwnPropertyDescriptor(input, key));
      assert.equal(actualInclude[key], input[key]);
    }
    assert.deepEqual(ownSnapshot(includeKeys(input, fixed)), ownSnapshot(raw.includeKeys(input, fixed)));
    assert.deepEqual(ownSnapshot(includeKeys(input, [...chosen])), ownSnapshot(raw.includeKeys(input, [...chosen])));
    assert.deepEqual(ownSnapshot(includeKeys(input, chosen)), ownSnapshot(raw.includeKeys(input, chosen)));
    assert.deepEqual(ownSnapshot(excludeKeys(input, fixed)), ownSnapshot(raw.excludeKeys(input, fixed)));
    assert.deepEqual(ownSnapshot(excludeKeys(input, [...chosen])), ownSnapshot(raw.excludeKeys(input, [...chosen])));
    assert.deepEqual(ownSnapshot(excludeKeys(input, chosen)), ownSnapshot(raw.excludeKeys(input, chosen)));
    assert.deepEqual(Reflect.ownKeys(excludeKeys(input, chosen)), keys.filter((key) => !chosen.has(key)));
    assert.deepEqual(ownSnapshot(includeKeys(input, (key, value, object) => !predicate(key, value, object))), ownSnapshot(excludeKeys(input, (key, value, object) => predicate(key, value, object))));
    assert.deepEqual(ownSnapshot(excludeKeys(input, () => false)), ownSnapshot(includeKeys(input, () => true)));
    assert.deepEqual(ownSnapshot(excludeKeys(input, () => true)), ownSnapshot(includeKeys(input, () => false)));
  }
});

test("R-642 call-site evaluation: no production object-filtering adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/filter-obj.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/filter-obj|src\/filter-obj\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-filter-obj.md"), /0\s+existing production call sites were changed/);
  assert.match(read("docs/absorb-filter-obj.md"), /nothing can be safely\s+halved/);
});

test("R-642 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  for (const rel of ["packages/avante-engine-sdk/src/filter-obj.js", "vendor/filter-obj/index.js"]) {
    const source = read(rel).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/, rel);
  }
  assert.match(read("vendor/filter-obj/index.js"), /export function includeKeys/);
  assert.match(read("vendor/filter-obj/index.js"), /export function excludeKeys/);
  assert.match(read("docs/absorb-filter-obj.md"), /No browser build or browser run was made here/);
});

test("R-642 embedded mirror: adapter and vendor ESM filter objects outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-filter-obj-embedded-"));
  try {
    const manifest = build({ out, revision: "r642-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/filter-obj.js", "vendor/filter-obj/index.js", "vendor/filter-obj/package.json",
      "vendor/filter-obj/license", "vendor/filter-obj/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/filter-obj.js")).href);
      assert.deepEqual(Object.keys(embedded.includeKeys({ a: 1, b: 2 }, ["a"])), ["a"]);
      assert.deepEqual(Object.keys(embedded.excludeKeys({ a: 1, b: 2 }, ["a"])), ["b"]);
      assert.equal(embedded.FILTER_OBJ_PROVENANCE.version, "6.1.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
