#!/usr/bin/env node
/* R-683: whole MIT juliangruber/isarray 2.0.5 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/isarray.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/isarray/index.js")).href);
const { isArray } = adapter;

const PIN = "63ea4ca0a0d6b0574d6a470ebd26880c3026db4a";
const LICENSE_SHA = "68f12f6e2c33688699249c01d8f9623c534da20aa71989c57b061b7bc1676d14";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "a262a04ce7a41ff46a2dc873aa6b5c93e6397ebd7ee620d711b8d4e24467d5ac",
  "index.js": "9b8c691372802da788c9c5f4e1ca2f1ed0b88ab8722176c2aea15e38ec86d249",
  "package.json": "b0802c09bce6bf067d3e5f52390ea26972e11c88bb6ae38991316ac83ca14127",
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
  const mode = Math.floor(random() * 11);
  switch (mode) {
    case 0: return [];
    case 1: return [1, 2];
    case 2: return new Array(2);
    case 3: return "text";
    case 4: return "";
    case 5: return {};
    case 6: return { length: 2, 0: "a", 1: "b" };
    case 7: return null;
    case 8: return undefined;
    case 9: return 0;
    default: return function () {};
  }
}

test("R-683 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/isarray/LICENSE"), true);
  assert.equal(sha256(read("vendor/isarray/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/isarray/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "isarray");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/juliangruber/isarray");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.5");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 8793);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/isarray/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/isarray/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "isarray");
  assert.ok(licence);
  assert.equal(licence.name, "isarray 2.0.5");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/juliangruber/isarray/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/isarray/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /isarray 2\.0\.5/);
  assert.equal(adapter.ISARRAY_PROVENANCE.version, "2.0.5");
  assert.equal(adapter.ISARRAY_PROVENANCE.commit, PIN);
  assert.equal(adapter.ISARRAY_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ISARRAY_PROVENANCE.nested, {});
  assert.equal(adapter.default, isArray);
  assert.equal(isArray, raw.default);
});

test("R-683 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/isarray/package.json"));
  assert.equal(upstream.name, "isarray");
  assert.equal(upstream.version, "2.0.5");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-683 adapter: fixed arrays, array-likes, primitives, boxed strings and functions", () => {
  for (const value of [[], [1], new Array(2)]) assert.equal(isArray(value), true, Object.prototype.toString.call(value));
  for (const value of [{}, { length: 2, 0: "a", 1: "b" }, "abc", "", null, undefined, 0, 1, new String("abc"), Object.create(null), function () {}]) {
    assert.equal(isArray(value), false, Object.prototype.toString.call(value));
  }
  assert.equal(typeof isArray([]), "boolean");
  assert.equal(typeof isArray({}), "boolean");
});

test("R-683 property: 400 seeded values match raw vendor and preserve boolean/preservation invariants", () => {
  const random = seeded(683);
  for (let i = 0; i < 400; i += 1) {
    const value = randomValue(random);
    const before = Array.isArray(value) ? value.slice() : null;
    const actual = isArray(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, Array.isArray(value), `Array.isArray parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isArray(value), actual, `repeatable result ${i}`);
    if (before) assert.deepEqual(value, before, `input preserved ${i}`);
  }
});

test("R-683 call-site evaluation: no production isarray adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/isarray.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/isarray|src\/isarray\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-isarray.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-isarray.md"), /nothing can\s+be safely halved/);
});

test("R-683 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/isarray/index.js");
  assert.match(vendor, /Array\.isArray/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/isarray.js");
  assert.match(adapterText, /vendor\/isarray\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-isarray.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-isarray.md"), /No browser\s+run was made/);
});

test("R-683 embedded mirror: adapter and vendor CJS check arrays outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-isarray-embedded-"));
  try {
    const manifest = build({ out, revision: "r683-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/isarray.js", "vendor/isarray/index.js",
      "vendor/isarray/package.json", "vendor/isarray/LICENSE",
      "vendor/isarray/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/isarray.js")).href);
      assert.equal(embedded.isArray([1, 2]), true);
      assert.equal(embedded.default("not array"), false);
      assert.equal(embedded.ISARRAY_PROVENANCE.version, "2.0.5");
      assert.equal(embedded.default, embedded.isArray);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
