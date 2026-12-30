#!/usr/bin/env node
/* R-707: whole MIT kevva/is-positive 3.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-positive.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-positive/index.js")).href);
const { isPositive } = adapter;

const PIN = "c9b30e71d704cd30fa71f2edd1ecc7dcc4985493";
const LICENSE_SHA = "e6fdf7ac2af533b4436d99aa75df32aa78690510f7d68a3e73e8576967298d2f";
const PUBLISHED = {
  "index.js": "980749f60fdd758c579be9e738f5481eb1699b838d32d21e3ef88997497ab433",
  "license": LICENSE_SHA,
  "package.json": "abe438247416ce3824eb8372e8732e5823bf3bb82b84abd0df4614c2069bf36a",
  "readme.md": "f36381c861ca826c18dca27e689de9e45da87ee268ac0e7a8226f7185fd64f7b",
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
  return Object.prototype.toString.call(value) === "[object Number]" && value > 0;
}

test("R-707 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-positive/license"), true);
  assert.equal(sha256(read("vendor/is-positive/license")), LICENSE_SHA);
  assert.match(read("vendor/is-positive/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-positive");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/kevva/is-positive");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "3.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 3738);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-positive/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-positive/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-positive");
  assert.ok(licence);
  assert.equal(licence.name, "is-positive 3.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/kevva/is-positive/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-positive/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-positive 3\.1\.0/);
  assert.equal(adapter.IS_POSITIVE_PROVENANCE.version, "3.1.0");
  assert.equal(adapter.IS_POSITIVE_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_POSITIVE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_POSITIVE_PROVENANCE.nested, {});
  assert.equal(adapter.default, isPositive);
  assert.equal(isPositive, raw.default);
});

test("R-707 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-positive/package.json"));
  assert.equal(upstream.name, "is-positive");
  assert.equal(upstream.version, "3.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-707 adapter: fixed positive numbers and non-positive values", () => {
  for (const value of [1, 0.1, 1.5, Number.MAX_VALUE, Infinity, new Number(5)]) {
    assert.equal(isPositive(value), true, String(value));
  }
  for (const value of [0, -0, -1, -0.1, -Infinity, NaN, "1", "0.1", true, false, null, undefined, {}, [], [1], () => {}, 1n, Symbol("x")]) {
    assert.equal(isPositive(value), false, Object.prototype.toString.call(value));
  }
});

test("R-707 property: 400 seeded values match raw vendor and explicit positive number invariants", () => {
  const random = seeded(707);
  const values = [
    1, 0.1, 1.5, Number.MAX_VALUE, Infinity, new Number(5), 0, -0, -1, -0.1,
    -Infinity, NaN, "1", "0.1", true, false, null, undefined, {}, [], [1],
    () => {}, 1n, Symbol("x"),
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const actual = isPositive(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isPositive(value), actual, `repeatable result ${i}`);
  }
});

test("R-707 call-site evaluation: no production is-positive adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-positive.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-positive|src\/is-positive\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-positive.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-positive.md"), /nothing can\s+be safely halved/);
});

test("R-707 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-positive/index.js");
  assert.match(vendor, /module\.exports = function \(n\)/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-positive.js");
  assert.match(adapterText, /vendor\/is-positive\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-positive.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-positive.md"), /No browser\s+run was made/);
});

test("R-707 embedded mirror: adapter and vendor CJS check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-positive-embedded-"));
  try {
    const manifest = build({ out, revision: "r707-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-positive.js", "vendor/is-positive/index.js",
      "vendor/is-positive/package.json", "vendor/is-positive/license",
      "vendor/is-positive/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-positive.js")).href);
      assert.equal(embedded.isPositive(1.5), true);
      assert.equal(embedded.default(0), false);
      assert.equal(embedded.IS_POSITIVE_PROVENANCE.version, "3.1.0");
      assert.equal(embedded.default, embedded.isPositive);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
