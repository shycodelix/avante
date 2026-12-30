#!/usr/bin/env node
/* R-712: whole MIT sindresorhus/is-fn 3.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-fn.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-fn/index.js")).href);
const { isFunction } = adapter;
const GeneratorFunction = Object.getPrototypeOf(function* () {}).constructor;

const PIN = "b836d524750a1688e1ac26ad02d0534005e87eb4";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.js": "68db54dd0f8620b05163b65a7e764d56ec5255f522082fde1f97b0edb569accb",
  "license": LICENSE_SHA,
  "package.json": "b662e80d1b89c790814ecce8d95ce202e3098fd92f72f2621a212715007bd8d7",
  "readme.md": "d3926febf3ec944c36cce24f151b64355dfc78827d674645fe02d8a4d7139403",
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
  const type = Object.prototype.toString.call(value);
  return type === "[object Function]"
    || type === "[object GeneratorFunction]"
    || type === "[object AsyncFunction]";
}

test("R-712 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-fn/license"), true);
  assert.equal(sha256(read("vendor/is-fn/license")), LICENSE_SHA);
  assert.match(read("vendor/is-fn/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-fn");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-fn");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 4399);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-fn/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-fn/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-fn");
  assert.ok(licence);
  assert.equal(licence.name, "is-fn 3.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-fn/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-fn/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-fn 3\.0\.0/);
  assert.equal(adapter.IS_FN_PROVENANCE.version, "3.0.0");
  assert.equal(adapter.IS_FN_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_FN_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_FN_PROVENANCE.nested, {});
  assert.equal(adapter.default, isFunction);
  assert.equal(isFunction, raw.default);
});

test("R-712 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-fn/package.json"));
  assert.equal(upstream.name, "is-fn");
  assert.equal(upstream.version, "3.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-712 adapter: fixed function kinds and non-function rejection", () => {
  const generator = function* gen() {};
  const asyncGenerator = async function* asyncGen() {};
  const callableProxy = new Proxy(() => {}, { apply() { return 1; } });
  for (const value of [function () {}, () => {}, async () => {}, generator, function () {}.bind(null), class C {}, GeneratorFunction]) {
    assert.equal(isFunction(value), true, Object.prototype.toString.call(value));
  }
  for (const value of [asyncGenerator, "fn", 1, 0, true, false, null, undefined, {}, [], /x/, new Date(), Symbol("x")]) {
    assert.equal(isFunction(value), false, Object.prototype.toString.call(value));
  }
  assert.equal(isFunction(callableProxy), true);
});

test("R-712 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(712);
  const values = [
    function () {}, () => {}, async () => {}, function* gen() {}, async function* asyncGen() {},
    function () {}.bind(null), class C {}, GeneratorFunction, Object.getPrototypeOf(function* () {}).constructor,
    new Proxy(() => {}, { apply() { return 1; } }),
    "fn", 1, 0, true, false, null, undefined, {}, [], /x/, new Date(), Symbol("x"),
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const actual = isFunction(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isFunction(value), actual, `repeatable result ${i}`);
  }
});

test("R-712 call-site evaluation: no production is-fn adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-fn.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-fn|src\/is-fn\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-fn.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-fn.md"), /nothing can\s+be safely halved/);
});

test("R-712 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-fn/index.js");
  assert.match(vendor, /export default function isFunction/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-fn.js");
  assert.match(adapterText, /vendor\/is-fn\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-fn.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-fn.md"), /No browser\s+run was made/);
});

test("R-712 embedded mirror: adapter and vendor ESM check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-fn-embedded-"));
  try {
    const manifest = build({ out, revision: "r712-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-fn.js", "vendor/is-fn/index.js",
      "vendor/is-fn/package.json", "vendor/is-fn/license",
      "vendor/is-fn/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-fn.js")).href);
      assert.equal(embedded.isFunction(() => {}), true);
      assert.equal(embedded.default("not a function"), false);
      assert.equal(embedded.IS_FN_PROVENANCE.version, "3.0.0");
      assert.equal(embedded.default, embedded.isFunction);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
