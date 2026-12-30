#!/usr/bin/env node
/* R-686: whole MIT wooorm/is-hexadecimal 1.0.4 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-hexadecimal.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-hexadecimal/index.js")).href);
const { isHexadecimal } = adapter;

const PIN = "32211606f81b71f134830764d5079a45536cc8fd";
const LICENSE_SHA = "ca4662cb5d1b738fbe5350c0d5485ba11773b4b7208974082ae6e129a52d631d";
const PUBLISHED = {
  "index.js": "1261259d84cad204935cf54d216e5d388cd281298173c1cbd79ae065ed4c64eb",
  "license": LICENSE_SHA,
  "package.json": "acb2432d070bb034d5192deaf6a044b2f2f3ee22cae3779ec4f7e1e71c390d25",
  "readme.md": "37897c76a7af854e4e0b6810b47e76dfb013da391f501409cf6cf8068c5e0274",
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
  return (code >= 97 && code <= 102) || (code >= 65 && code <= 70) || (code >= 48 && code <= 57);
}

test("R-686 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-hexadecimal/license"), true);
  assert.equal(sha256(read("vendor/is-hexadecimal/license")), LICENSE_SHA);
  assert.match(read("vendor/is-hexadecimal/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-hexadecimal");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/wooorm/is-hexadecimal");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "1.0.4");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 7545);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-hexadecimal/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-hexadecimal/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-hexadecimal");
  assert.ok(licence);
  assert.equal(licence.name, "is-hexadecimal 1.0.4");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/wooorm/is-hexadecimal/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-hexadecimal/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-hexadecimal 1\.0\.4/);
  assert.equal(adapter.IS_HEXADECIMAL_PROVENANCE.version, "1.0.4");
  assert.equal(adapter.IS_HEXADECIMAL_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_HEXADECIMAL_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_HEXADECIMAL_PROVENANCE.nested, {});
  assert.equal(adapter.default, isHexadecimal);
  assert.equal(isHexadecimal, raw.default);
});

test("R-686 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-hexadecimal/package.json"));
  assert.equal(upstream.name, "is-hexadecimal");
  assert.equal(upstream.version, "1.0.4");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build", "build-bundle", "build-mangle", "format", "test", "test-api", "test-coverage"]);
});

test("R-686 adapter: fixed digits, letters, punctuation, numeric codes and missing values", () => {
  for (const value of ["0", "9", "a", "f", "A", "F", "f00d", 48, 57, 97, 102, 65, 70]) {
    assert.equal(isHexadecimal(value), true, String(value));
  }
  for (const value of ["g", "G", "/", ":", "@", "`", "", 47, 58, 96, 103, 64, 71, null, undefined, NaN]) {
    assert.equal(isHexadecimal(value), false, String(value));
  }
  assert.equal(typeof isHexadecimal("a"), "boolean");
});

test("R-686 property: 400 seeded values match raw vendor and explicit code-range invariants", () => {
  const random = seeded(686);
  const pools = [
    ["0", "9", "a", "f", "A", "F", "g", "G", "/", ":", "@", "`", ""],
    [47, 48, 57, 58, 64, 65, 70, 71, 96, 97, 102, 103],
    [null, undefined, NaN],
  ];
  for (let i = 0; i < 400; i += 1) {
    const pool = pools[Math.floor(random() * pools.length)];
    const value = pool[Math.floor(random() * pool.length)];
    const actual = isHexadecimal(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitPredicate(value), `explicit predicate parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isHexadecimal(value), actual, `repeatable result ${i}`);
  }
});

test("R-686 call-site evaluation: no production is-hexadecimal adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-hexadecimal.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-hexadecimal|src\/is-hexadecimal\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-hexadecimal.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-hexadecimal.md"), /nothing can\s+be safely halved/);
});

test("R-686 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-hexadecimal/index.js");
  assert.match(vendor, /module\.exports = hexadecimal/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-hexadecimal.js");
  assert.match(adapterText, /vendor\/is-hexadecimal\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-hexadecimal.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-hexadecimal.md"), /No browser\s+run was made/);
});

test("R-686 embedded mirror: adapter and vendor CJS check hexadecimal outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-hexadecimal-embedded-"));
  try {
    const manifest = build({ out, revision: "r686-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-hexadecimal.js", "vendor/is-hexadecimal/index.js",
      "vendor/is-hexadecimal/package.json", "vendor/is-hexadecimal/license",
      "vendor/is-hexadecimal/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-hexadecimal.js")).href);
      assert.equal(embedded.isHexadecimal("f"), true);
      assert.equal(embedded.default("z"), false);
      assert.equal(embedded.IS_HEXADECIMAL_PROVENANCE.version, "1.0.4");
      assert.equal(embedded.default, embedded.isHexadecimal);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
