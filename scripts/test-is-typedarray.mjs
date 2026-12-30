#!/usr/bin/env node
/* R-700: whole MIT hughsk/is-typedarray 1.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-typedarray.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-typedarray/index.js")).href);
const { isTypedArray } = adapter;

const PIN = "0617cfa871686cf541af62b144f130488f44f6fe";
const LICENSE_SHA = "435a6722c786b0a56fbe7387028f1d9d3f3a2d0fb615bb8fee118727c3f59b7b";
const PUBLISHED = {
  "LICENSE.md": LICENSE_SHA,
  "README.md": "e00f68a3c7f2b82742026162fa64ea1a9fd3b5a9c37f095a6c696f3039eae59d",
  "index.js": "a4ccae1f8bee3671d9c563feb784cc65c0cf88aa28263035c707ce4e1b014147",
  "package.json": "eea0e18e1a1f47d7edf315fd0a7b60d0c5a50d62a0ff98fd410cae2147f5b4d8",
  "test.js": "16eee98ca6531df335a703ea478ceffb182cc615250e1ea3dd5c91c8ec70de3b",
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

const NAMES = {
  "[object Int8Array]": true, "[object Int16Array]": true, "[object Int32Array]": true,
  "[object Uint8Array]": true, "[object Uint8ClampedArray]": true, "[object Uint16Array]": true,
  "[object Uint32Array]": true, "[object Float32Array]": true, "[object Float64Array]": true,
};
const CONSTRUCTORS = [Int8Array, Int16Array, Int32Array, Uint8Array, Uint8ClampedArray, Uint16Array, Uint32Array, Float32Array, Float64Array];
function explicitMatch(value) {
  const strict = CONSTRUCTORS.some((Ctor) => value instanceof Ctor);
  if (strict) return true;
  return NAMES[Object.prototype.toString.call(value)];
}

test("R-700 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-typedarray/LICENSE.md"), true);
  assert.equal(sha256(read("vendor/is-typedarray/LICENSE.md")), LICENSE_SHA);
  assert.match(read("vendor/is-typedarray/LICENSE.md"), /MIT license/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-typedarray");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/hughsk/is-typedarray");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE.md");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 6);
  assert.equal(entry.bytes, 5064);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE.md", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-typedarray/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-typedarray/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-typedarray");
  assert.ok(licence);
  assert.equal(licence.name, "is-typedarray 1.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/hughsk/is-typedarray/blob/${PIN}/LICENSE.md`);
  assert.deepEqual(licence.paths, ["vendor/is-typedarray/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-typedarray 1\.0\.0/);
  assert.equal(adapter.IS_TYPEDARRAY_PROVENANCE.version, "1.0.0");
  assert.equal(adapter.IS_TYPEDARRAY_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_TYPEDARRAY_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_TYPEDARRAY_PROVENANCE.nested, {});
  assert.equal(adapter.default, isTypedArray);
  assert.equal(isTypedArray, raw.default);
  assert.equal(adapter.default.strict, raw.default.strict);
  assert.equal(adapter.default.loose, raw.default.loose);
});

test("R-700 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-typedarray/package.json"));
  assert.equal(upstream.name, "is-typedarray");
  assert.equal(upstream.version, "1.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-700 adapter: fixed typed arrays, non-typed values and strict/loose helpers", () => {
  const typed = [
    new Int8Array(1), new Int16Array(1), new Int32Array(1), new Uint8Array(1),
    new Uint8ClampedArray(1), new Uint16Array(1), new Uint32Array(1),
    new Float32Array(1), new Float64Array(1),
  ];
  for (const value of typed) {
    assert.equal(isTypedArray(value), true, Object.prototype.toString.call(value));
    assert.equal(isTypedArray.strict(value), true);
    assert.equal(isTypedArray.loose(value), true);
  }
  for (const value of [new Array(1), [], new DataView(new ArrayBuffer(8)), "x", 1, true, {}, () => {}, null, undefined]) {
    assert.equal(Boolean(isTypedArray(value)), false, Object.prototype.toString.call(value));
    assert.equal(isTypedArray(value), raw.default(value));
    assert.equal(isTypedArray.strict(value), false);
  }
});

test("R-700 property: 400 seeded values match raw vendor and explicit typed-array invariants", () => {
  const random = seeded(700);
  const values = [
    new Int8Array(1), new Int16Array(1), new Int32Array(1), new Uint8Array(1),
    new Uint8ClampedArray(1), new Uint16Array(1), new Uint32Array(1),
    new Float32Array(1), new Float64Array(1), new BigInt64Array(1), new BigUint64Array(1),
    new Array(1), [], new DataView(new ArrayBuffer(8)), "x", 1, true, false, {}, () => {}, null, undefined,
    { [Symbol.toStringTag]: "Uint8Array" },
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const actual = isTypedArray(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(isTypedArray.strict(value), raw.default.strict(value), `strict parity ${i}`);
    assert.equal(isTypedArray.loose(value), raw.default.loose(value), `loose parity ${i}`);
    assert.equal(isTypedArray(value), actual, `repeatable result ${i}`);
  }
});

test("R-700 call-site evaluation: no production is-typedarray adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-typedarray.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-typedarray|src\/is-typedarray\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-typedarray.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-typedarray.md"), /nothing can\s+be safely halved/);
});

test("R-700 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-typedarray/index.js");
  assert.match(vendor, /module\.exports\s+= isTypedArray/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-typedarray.js");
  assert.match(adapterText, /vendor\/is-typedarray\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-typedarray.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-typedarray.md"), /No browser\s+run was made/);
});

test("R-700 embedded mirror: adapter and vendor CJS check typed arrays outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-typedarray-embedded-"));
  try {
    const manifest = build({ out, revision: "r700-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-typedarray.js", "vendor/is-typedarray/index.js",
      "vendor/is-typedarray/package.json", "vendor/is-typedarray/LICENSE.md",
      "vendor/is-typedarray/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-typedarray.js")).href);
      assert.equal(embedded.isTypedArray(new Uint8Array(1)), true);
      assert.equal(Boolean(embedded.default({})), false);
      assert.equal(embedded.IS_TYPEDARRAY_PROVENANCE.version, "1.0.0");
      assert.equal(embedded.default, embedded.isTypedArray);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
