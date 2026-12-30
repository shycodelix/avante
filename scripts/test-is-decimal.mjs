#!/usr/bin/env node
/* R-689: whole MIT wooorm/is-decimal 1.0.4 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-decimal.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-decimal/index.js")).href);
const { isDecimal } = adapter;

const PIN = "eccc588e219ad3067099fc5f5f2e3950eccdc41e";
const LICENSE_SHA = "ca4662cb5d1b738fbe5350c0d5485ba11773b4b7208974082ae6e129a52d631d";
const PUBLISHED = {
  "index.js": "05040e038355435b5830e9c9feb0e89281fee771b4bfb9c3cd90a831d5edad55",
  "license": LICENSE_SHA,
  "package.json": "380742b627022b428f316f4b3a988d25eab8803fe09c429cef2dc3861abda2f7",
  "readme.md": "e2985139f46ad5ed37f41170fddef77197a1aec788b0c533969dc822329c0050",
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

function explicitPredicate(value) {
  const code = typeof value === "string" ? value.charCodeAt(0) : value;
  return code >= 48 && code <= 57;
}

test("R-689 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-decimal/license"), true);
  assert.equal(sha256(read("vendor/is-decimal/license")), LICENSE_SHA);
  assert.match(read("vendor/is-decimal/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-decimal");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/wooorm/is-decimal");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "1.0.4");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 6956);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-decimal/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-decimal/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-decimal");
  assert.ok(licence);
  assert.equal(licence.name, "is-decimal 1.0.4");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/wooorm/is-decimal/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-decimal/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-decimal 1\.0\.4/);
  assert.equal(adapter.IS_DECIMAL_PROVENANCE.version, "1.0.4");
  assert.equal(adapter.IS_DECIMAL_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_DECIMAL_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_DECIMAL_PROVENANCE.nested, {});
  assert.equal(adapter.default, isDecimal);
  assert.equal(isDecimal, raw.default);
});

test("R-689 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-decimal/package.json"));
  assert.equal(upstream.name, "is-decimal");
  assert.equal(upstream.version, "1.0.4");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build", "build-bundle", "build-mangle", "format", "test", "test-api", "test-coverage"]);
});

test("R-689 adapter: fixed digits, letters, punctuation, numeric codes and missing values", () => {
  for (const value of ["0", "9", "5", 48, 57]) assert.equal(isDecimal(value), true, String(value));
  for (const value of ["a", "z", "/", ":", "_", "", 47, 58, null, undefined, NaN]) {
    assert.equal(isDecimal(value), false, String(value));
  }
  assert.equal(typeof isDecimal("0"), "boolean");
});

test("R-689 property: 400 seeded values match raw vendor and explicit code-range invariants", () => {
  const random = seeded(689);
  const pools = [
    ["0", "9", "5", "a", "z", "/", ":", "_", ""],
    [47, 48, 57, 58],
    [null, undefined, NaN],
  ];
  for (let i = 0; i < 400; i += 1) {
    const pool = pools[Math.floor(random() * pools.length)];
    const value = pool[Math.floor(random() * pool.length)];
    const actual = isDecimal(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitPredicate(value), `explicit predicate parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isDecimal(value), actual, `repeatable result ${i}`);
  }
});

test("R-689 call-site evaluation: no production is-decimal adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-decimal.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-decimal|src\/is-decimal\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-decimal.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-decimal.md"), /nothing can\s+be safely halved/);
});

test("R-689 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-decimal/index.js");
  assert.match(vendor, /module\.exports = decimal/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-decimal.js");
  assert.match(adapterText, /vendor\/is-decimal\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-decimal.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-decimal.md"), /No browser\s+run was made/);
});

test("R-689 embedded mirror: adapter and vendor CJS check decimal digits outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-decimal-embedded-"));
  try {
    const manifest = build({ out, revision: "r689-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-decimal.js", "vendor/is-decimal/index.js",
      "vendor/is-decimal/package.json", "vendor/is-decimal/license",
      "vendor/is-decimal/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-decimal.js")).href);
      assert.equal(embedded.isDecimal("7"), true);
      assert.equal(embedded.default("x"), false);
      assert.equal(embedded.IS_DECIMAL_PROVENANCE.version, "1.0.4");
      assert.equal(embedded.default, embedded.isDecimal);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
