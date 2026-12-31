#!/usr/bin/env node
/* R-717: whole MIT sindresorhus/is-observable 3.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-observable.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-observable/index.js")).href)).default;
const { isObservable } = adapter;

const PIN = "89da41f26c54167652ea766048efd5f01dc9cdc4";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.js": "d88f8aa5d85a2946afc931232acccc576f85f87d2e298533004e9e6c656897e5",
  "license": LICENSE_SHA,
  "package.json": "c90fcf506e67db224869206b83f10104a5b7cf0f9367334a4448e289a70dfe7e",
  "readme.md": "f9ce11e30daf2d6e622735a070103deb68b4af3ffa5ae670ba23e2cf6c6ab097",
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
  if (!value) return false;
  if (typeof Symbol.observable === "symbol" && typeof value[Symbol.observable] === "function") {
    return value === value[Symbol.observable]();
  }
  if (typeof value["@@observable"] === "function") return value === value["@@observable"]();
  return false;
}

test("R-717 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-observable/license"), true);
  assert.equal(sha256(read("vendor/is-observable/license")), LICENSE_SHA);
  assert.match(read("vendor/is-observable/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-observable");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-observable");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 5975);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "test/main.js", "test/strict.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-observable/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-observable/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-observable");
  assert.ok(licence);
  assert.equal(licence.name, "is-observable 3.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-observable/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-observable/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-observable 3\.0\.0/);
  assert.equal(adapter.IS_OBSERVABLE_PROVENANCE.version, "3.0.0");
  assert.equal(adapter.IS_OBSERVABLE_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_OBSERVABLE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_OBSERVABLE_PROVENANCE.nested, {});
  assert.equal(adapter.default, isObservable);
  assert.equal(isObservable, raw);
});

test("R-717 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-observable/package.json"));
  assert.equal(upstream.name, "is-observable");
  assert.equal(upstream.version, "3.0.0");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-717 adapter: fixed observable and non-observable values", () => {
  const self = { "@@observable"() { return self; } };
  const other = { "@@observable"() { return {}; } };
  const non = { "@@observable": 1 };
  assert.equal(isObservable(self), true);
  for (const value of [other, non, {}, () => {}, "observable", 1, 0, true, false, null, undefined, [], /x/]) {
    assert.equal(isObservable(value), false, Object.prototype.toString.call(value));
  }
  const original = Object.getOwnPropertyDescriptor(Symbol, "observable");
  const obsSymbol = Symbol("observable");
  Object.defineProperty(Symbol, "observable", { value: obsSymbol, configurable: true, writable: true });
  try {
    const symbolSelf = { [obsSymbol]() { return symbolSelf; } };
    const symbolOther = { [obsSymbol]() { return {}; } };
    const both = {
      [obsSymbol]() { return both; },
      "@@observable"() { return null; },
    };
    assert.equal(isObservable(symbolSelf), true);
    assert.equal(isObservable(symbolOther), false);
    assert.equal(isObservable(both), true);
  } finally {
    if (original) Object.defineProperty(Symbol, "observable", original);
    else delete Symbol.observable;
  }
});

test("R-717 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(717);
  const self = { "@@observable"() { return self; } };
  const other = { "@@observable"() { return {}; } };
  const non = { "@@observable": 1 };
  const values = [
    self, other, non, {}, () => {}, "observable", 1, 0, true, false, null, undefined, [], /x/, new Date(0), Symbol("x"),
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const before = value;
    const actual = isObservable(value);
    assert.equal(actual, raw(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isObservable(value), actual, `repeatable result ${i}`);
    assert.equal(value, before, `input not mutated ${i}`);
  }
});

test("R-717 call-site evaluation: no production is-observable adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-observable.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-observable|src\/is-observable\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-observable.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-observable.md"), /nothing can\s+be safely halved/);
});

test("R-717 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-observable/index.js");
  assert.match(vendor, /Symbol\.observable/);
  assert.match(vendor, /'@@observable'/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-observable.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/is-observable\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-observable.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-observable.md"), /No browser\s+run was made/);
});

test("R-717 embedded mirror: adapter and vendor check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-observable-embedded-"));
  try {
    const manifest = build({ out, revision: "r717-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-observable.js", "vendor/is-observable/index.js",
      "vendor/is-observable/package.json", "vendor/is-observable/license",
      "vendor/is-observable/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-observable.js")).href);
      const self = { "@@observable"() { return self; } };
      assert.equal(embedded.isObservable(self), true);
      assert.equal(embedded.default({}), false);
      assert.equal(embedded.IS_OBSERVABLE_PROVENANCE.version, "3.0.0");
      assert.equal(embedded.default, embedded.isObservable);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
