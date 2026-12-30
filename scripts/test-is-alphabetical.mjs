#!/usr/bin/env node
/* R-688: whole MIT wooorm/is-alphabetical 1.0.4 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-alphabetical.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-alphabetical/index.js")).href);
const { isAlphabetical } = adapter;

const PIN = "a2b5486bec2543d16782b2d56f79e70bd1075c51";
const LICENSE_SHA = "ca4662cb5d1b738fbe5350c0d5485ba11773b4b7208974082ae6e129a52d631d";
const PUBLISHED = {
  "index.js": "56447007c062e3b4cc6377a39737a1a78e759ec20dc36708762f00a8d07887a7",
  "license": LICENSE_SHA,
  "package.json": "4be29f7f184707493efc0c7a63ede08adb5536ff1a0697e0d42a463ebea99531",
  "readme.md": "b4752057a462ed7e78aa9d2fd89b8ec81c53f284ab3e49cba1898b9587acb74b",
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
  return (code >= 97 && code <= 122) || (code >= 65 && code <= 90);
}

test("R-688 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-alphabetical/license"), true);
  assert.equal(sha256(read("vendor/is-alphabetical/license")), LICENSE_SHA);
  assert.match(read("vendor/is-alphabetical/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-alphabetical");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/wooorm/is-alphabetical");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "1.0.4");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 7472);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-alphabetical/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-alphabetical/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-alphabetical");
  assert.ok(licence);
  assert.equal(licence.name, "is-alphabetical 1.0.4");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/wooorm/is-alphabetical/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-alphabetical/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-alphabetical 1\.0\.4/);
  assert.equal(adapter.IS_ALPHABETICAL_PROVENANCE.version, "1.0.4");
  assert.equal(adapter.IS_ALPHABETICAL_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_ALPHABETICAL_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_ALPHABETICAL_PROVENANCE.nested, {});
  assert.equal(adapter.default, isAlphabetical);
  assert.equal(isAlphabetical, raw.default);
});

test("R-688 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-alphabetical/package.json"));
  assert.equal(upstream.name, "is-alphabetical");
  assert.equal(upstream.version, "1.0.4");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build", "build-bundle", "build-mangle", "format", "test", "test-api", "test-coverage"]);
});

test("R-688 adapter: fixed letters, digits, punctuation, numeric codes and missing values", () => {
  for (const value of ["a", "z", "A", "Z", "abc", 97, 122, 65, 90]) assert.equal(isAlphabetical(value), true, String(value));
  for (const value of ["0", "9", "_", "[", "`", "{", "@", "", 96, 123, 64, 91, null, undefined, NaN]) {
    assert.equal(isAlphabetical(value), false, String(value));
  }
  assert.equal(typeof isAlphabetical("a"), "boolean");
});

test("R-688 property: 400 seeded values match raw vendor and explicit code-range invariants", () => {
  const random = seeded(688);
  const pools = [
    ["a", "z", "A", "Z", "m", "0", "9", "_", "[", "`", "{", "@", ""],
    [64, 65, 90, 91, 96, 97, 122, 123],
    [null, undefined, NaN],
  ];
  for (let i = 0; i < 400; i += 1) {
    const pool = pools[Math.floor(random() * pools.length)];
    const value = pool[Math.floor(random() * pool.length)];
    const actual = isAlphabetical(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitPredicate(value), `explicit predicate parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isAlphabetical(value), actual, `repeatable result ${i}`);
  }
});

test("R-688 call-site evaluation: no production is-alphabetical adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-alphabetical.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-alphabetical|src\/is-alphabetical\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-alphabetical.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-alphabetical.md"), /nothing can\s+be safely halved/);
});

test("R-688 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-alphabetical/index.js");
  assert.match(vendor, /module\.exports = alphabetical/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-alphabetical.js");
  assert.match(adapterText, /vendor\/is-alphabetical\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-alphabetical.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-alphabetical.md"), /No browser\s+run was made/);
});

test("R-688 embedded mirror: adapter and vendor CJS check alphabetic characters outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-alphabetical-embedded-"));
  try {
    const manifest = build({ out, revision: "r688-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-alphabetical.js", "vendor/is-alphabetical/index.js",
      "vendor/is-alphabetical/package.json", "vendor/is-alphabetical/license",
      "vendor/is-alphabetical/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-alphabetical.js")).href);
      assert.equal(embedded.isAlphabetical("z"), true);
      assert.equal(embedded.default("5"), false);
      assert.equal(embedded.IS_ALPHABETICAL_PROVENANCE.version, "1.0.4");
      assert.equal(embedded.default, embedded.isAlphabetical);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
