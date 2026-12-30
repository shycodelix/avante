#!/usr/bin/env node
/* R-664: whole MIT jonschlinkert/kind-of v6.0.3 vendor tree,
   separate Node-only ESM adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/kind-of.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/kind-of/index.js")).href)).default;
const { kindOf } = adapter;

const PIN = "abab085d65f7ee978011da8f135291892fcd97db";
const LICENSE_SHA = "4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150";
const PUBLISHED = {
  "CHANGELOG.md": "6c50d6e44593afb0d79d22ae4a2e04fcaa9e28eed797e96a6a3242a41bfd30f8",
  "LICENSE": LICENSE_SHA,
  "README.md": "fff406e21589c3563fa9b1f8f0b21c64be19745a5206e1da2e2402f6d43bd5f2",
  "index.js": "079761672ed7c14fa192482c087978040ffc7d77295503a02c594642d40fb299",
  "package.json": "0710f74718210573ae878c0a733775d2ad9e9d5a5053f0521cbf9347a39a01ec",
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

function argsValue() {
  return arguments;
}

function customToStringTag() {
  return { [Symbol.toStringTag]: "Widget" };
}

class SampleClass {}

function randomValue(random) {
  const factories = [
    () => undefined,
    () => null,
    () => random() < 0.5,
    () => ["", "text", "한글"][Math.floor(random() * 3)],
    () => Math.floor(random() * 1000) - 500,
    () => (random() < 0.5 ? Infinity : NaN),
    () => Symbol.for(`s${Math.floor(random() * 10)}`),
    () => function named() {},
    () => generator,
    () => [],
    () => [1, "a", null],
    () => Buffer.from("ab"),
    () => argsValue(1, 2),
    () => new Date(0),
    () => new Error("x"),
    () => /a+b/gi,
    () => Promise.resolve(1),
    () => new Map([["a", 1]]),
    () => new Set([1]),
    () => new WeakMap(),
    () => new WeakSet(),
    () => new Int8Array(2),
    () => new Uint8Array(2),
    () => new Uint8ClampedArray(2),
    () => new Int16Array(2),
    () => new Uint16Array(2),
    () => new Int32Array(2),
    () => new Uint32Array(2),
    () => new Float32Array(2),
    () => new Float64Array(2),
    () => generator(),
    () => new SampleClass(),
    () => customToStringTag(),
    () => ({ a: Math.floor(random() * 10) }),
    () => 10n ** BigInt(1 + Math.floor(random() * 5)),
    () => new String("wrapped"),
    () => new Number(7),
  ];
  return factories[Math.floor(random() * factories.length)]();
}

test("R-664 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/kind-of/LICENSE"), true);
  assert.equal(sha256(read("vendor/kind-of/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/kind-of/LICENSE"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "kind-of");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/kind-of");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "6.0.3");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 47);
  assert.equal(entry.bytes, 55959);
  for (const expected of [
    "index.js", "browser.js", "package.json", "README.md", "CHANGELOG.md",
    "test/test.js", "test/es6/index.js", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/kind-of/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/kind-of/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "kind-of");
  assert.ok(licence);
  assert.equal(licence.name, "kind-of 6.0.3");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jonschlinkert/kind-of/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/kind-of/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /kind-of 6\.0\.3/);
  assert.equal(adapter.KIND_OF_PROVENANCE.version, "6.0.3");
  assert.equal(adapter.KIND_OF_PROVENANCE.commit, PIN);
  assert.equal(adapter.KIND_OF_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.KIND_OF_PROVENANCE.nested, {});
  assert.equal(adapter.default, kindOf);
  assert.equal(kindOf, raw);
});

test("R-664 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/kind-of/package.json"));
  assert.equal(upstream.name, "kind-of");
  assert.equal(upstream.version, "6.0.3");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.main, "index.js");
  assert.deepEqual(upstream.files, ["index.js"]);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.equal(upstream.scripts?.prepublish, "browserify -o browser.js -e index.js -s index --bare");
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["prepublish", "test"]);
});

test("R-664 adapter: fixed native type cases and custom objects", () => {
  assert.equal(kindOf(undefined), "undefined");
  assert.equal(kindOf(null), "null");
  assert.equal(kindOf(true), "boolean");
  assert.equal(kindOf("x"), "string");
  assert.equal(kindOf(new String("x")), "string");
  assert.equal(kindOf(12), "number");
  assert.equal(kindOf(new Number(7)), "number");
  assert.equal(kindOf(NaN), "number");
  assert.equal(kindOf(Symbol("s")), "symbol");
  assert.equal(kindOf(function f() {}), "function");
  assert.equal(kindOf(generator), "generatorfunction");
  assert.equal(kindOf(generator()), "generator");
  assert.equal(kindOf([]), "array");
  assert.equal(kindOf(Buffer.from("ab")), "buffer");
  assert.equal(kindOf(argsValue(1, 2)), "arguments");
  assert.equal(kindOf(new Date(0)), "date");
  assert.equal(kindOf(new Error("x")), "error");
  assert.equal(kindOf(/a/gi), "regexp");
  assert.equal(kindOf(Promise.resolve(1)), "promise");
  assert.equal(kindOf(new Map()), "map");
  assert.equal(kindOf(new Set()), "set");
  assert.equal(kindOf(new WeakMap()), "weakmap");
  assert.equal(kindOf(new WeakSet()), "weakset");
  assert.equal(kindOf(new Int8Array(1)), "int8array");
  assert.equal(kindOf(new Uint8Array(1)), "uint8array");
  assert.equal(kindOf(new Uint8ClampedArray(1)), "uint8clampedarray");
  assert.equal(kindOf(new Int16Array(1)), "int16array");
  assert.equal(kindOf(new Uint16Array(1)), "uint16array");
  assert.equal(kindOf(new Int32Array(1)), "int32array");
  assert.equal(kindOf(new Uint32Array(1)), "uint32array");
  assert.equal(kindOf(new Float32Array(1)), "float32array");
  assert.equal(kindOf(new Float64Array(1)), "float64array");
  assert.equal(kindOf({}), "object");
  assert.equal(kindOf(new SampleClass()), "object");
  assert.equal(kindOf(customToStringTag()), "widget");
  assert.equal(kindOf(10n), "bigint");
  assert.equal(kindOf(new Map().entries()), "mapiterator");
  assert.equal(kindOf(new Set().values()), "setiterator");
  assert.equal(kindOf("ab"[Symbol.iterator]()), "stringiterator");
  assert.equal(kindOf([1].values()), "arrayiterator");
});

test("R-664 property: 400 seeded values match raw vendor and return nonempty lowercase kinds", () => {
  const random = seeded(664);
  for (let i = 0; i < 400; i += 1) {
    const value = randomValue(random);
    const actual = kindOf(value);
    const expected = raw(value);
    assert.equal(actual, expected, `raw parity ${i}`);
    assert.equal(typeof actual, "string", `string kind ${i}`);
    assert.ok(actual.length > 0, `nonempty kind ${i}`);
    assert.equal(actual, actual.toLowerCase(), `lowercase kind ${i}`);
    assert.doesNotMatch(actual, /\s/, `no spaces ${i}`);
  }
});

test("R-664 call-site evaluation: no production kind-of adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/kind-of.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/kind-of|src\/kind-of\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-kind-of.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-kind-of.md"), /nothing can\s+be safely halved/);
});

test("R-664 Node-only ESM boundary: adapter uses Node CJS interop, browser safety not claimed", () => {
  const vendor = read("vendor/kind-of/index.js");
  assert.match(vendor, /module\.exports = function kindOf/);
  assert.doesNotMatch(vendor, /module\.exports = \{/);
  const adapterText = read("packages/avante-engine-sdk/src/kind-of.js");
  assert.match(adapterText, /vendor\/kind-of\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(adapterText, /Node-only ESM adapter/);
  assert.match(read("vendor/kind-of/package.json"), /"main": "index\.js"/);
  assert.match(read("docs/absorb-kind-of.md"), /Node-only ESM\s+adapter/);
  assert.match(read("docs/absorb-kind-of.md"), /No browser\s+run was made/);
});

test("R-664 embedded mirror: adapter and vendor kind-of classify outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-kind-of-embedded-"));
  try {
    const manifest = build({ out, revision: "r664-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/kind-of.js", "vendor/kind-of/index.js", "vendor/kind-of/package.json",
      "vendor/kind-of/LICENSE", "vendor/kind-of/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/kind-of.js")).href);
      assert.equal(embedded.kindOf([1, 2]), "array");
      assert.equal(embedded.kindOf(new Date(0)), "date");
      assert.equal(embedded.kindOf(null), "null");
      assert.equal(embedded.KIND_OF_PROVENANCE.version, "6.0.3");
      assert.equal(embedded.default, embedded.kindOf);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
