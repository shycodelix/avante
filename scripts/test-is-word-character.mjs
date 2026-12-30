#!/usr/bin/env node
/* R-690: whole MIT wooorm/is-word-character 1.0.4 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-word-character.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-word-character/index.js")).href);
const { isWordCharacter } = adapter;

const PIN = "c69ac2f7221ff5b515fd1f61424738dd6dcb96f2";
const LICENSE_SHA = "ca4662cb5d1b738fbe5350c0d5485ba11773b4b7208974082ae6e129a52d631d";
const PUBLISHED = {
  "index.js": "3c0f41bd53c675bfb44aea7d3b7396cb6ad9fb1b0ffefed61215fd74569d21c9",
  "license": LICENSE_SHA,
  "package.json": "299965dfb42f3f3cb788a307576b7dc0ecb6e693b61ba1678c34159ae0c3d3aa",
  "readme.md": "d1319daddae48ed1479c5d183dab2bb41c6d6d65bafbe0ee4d70aa705beb45e2",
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
  return (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || code === 95 || (code >= 97 && code <= 122);
}

test("R-690 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-word-character/license"), true);
  assert.equal(sha256(read("vendor/is-word-character/license")), LICENSE_SHA);
  assert.match(read("vendor/is-word-character/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-word-character");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/wooorm/is-word-character");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "1.0.4");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 7923);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-word-character/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-word-character/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-word-character");
  assert.ok(licence);
  assert.equal(licence.name, "is-word-character 1.0.4");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/wooorm/is-word-character/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-word-character/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-word-character 1\.0\.4/);
  assert.equal(adapter.IS_WORD_CHARACTER_PROVENANCE.version, "1.0.4");
  assert.equal(adapter.IS_WORD_CHARACTER_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_WORD_CHARACTER_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_WORD_CHARACTER_PROVENANCE.nested, {});
  assert.equal(adapter.default, isWordCharacter);
  assert.equal(isWordCharacter, raw.default);
});

test("R-690 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-word-character/package.json"));
  assert.equal(upstream.name, "is-word-character");
  assert.equal(upstream.version, "1.0.4");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build", "build-bundle", "build-mangle", "format", "test", "test-api", "test-coverage"]);
});

test("R-690 adapter: fixed word characters, punctuation, numeric codes and missing values", () => {
  for (const value of ["a", "z", "A", "Z", "0", "9", "_", "abc", "hello_1", 48, 57, 65, 90, 95, 97, 122]) {
    assert.equal(isWordCharacter(value), true, String(value));
  }
  for (const value of ["-", "!", " ", "", "é", 47, 58, 64, 91, 94, 96, 123, NaN, Infinity]) {
    assert.equal(isWordCharacter(value), false, String(value));
  }
  assert.equal(typeof isWordCharacter("a"), "boolean");
});

test("R-690 property: 400 seeded values match raw vendor and explicit code-range invariants", () => {
  const random = seeded(690);
  const pools = [
    ["a", "z", "A", "Z", "0", "9", "_", "-", "!", " ", "é", "", "abc", "a-b"],
    [47, 48, 57, 58, 64, 65, 90, 91, 94, 95, 96, 97, 122, 123],
  ];
  for (let i = 0; i < 400; i += 1) {
    const pool = pools[Math.floor(random() * pools.length)];
    const value = pool[Math.floor(random() * pool.length)];
    const actual = isWordCharacter(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitPredicate(value), `explicit predicate parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isWordCharacter(value), actual, `repeatable result ${i}`);
  }
});

test("R-690 call-site evaluation: no production is-word-character adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-word-character.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-word-character|src\/is-word-character\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-word-character.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-word-character.md"), /nothing can\s+be safely halved/);
});

test("R-690 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-word-character/index.js");
  assert.match(vendor, /module\.exports = wordCharacter/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-word-character.js");
  assert.match(adapterText, /vendor\/is-word-character\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-word-character.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-word-character.md"), /No browser\s+run was made/);
});

test("R-690 embedded mirror: adapter and vendor CJS check word characters outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-word-character-embedded-"));
  try {
    const manifest = build({ out, revision: "r690-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-word-character.js", "vendor/is-word-character/index.js",
      "vendor/is-word-character/package.json", "vendor/is-word-character/license",
      "vendor/is-word-character/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-word-character.js")).href);
      assert.equal(embedded.isWordCharacter("_"), true);
      assert.equal(embedded.default("-"), false);
      assert.equal(embedded.IS_WORD_CHARACTER_PROVENANCE.version, "1.0.4");
      assert.equal(embedded.default, embedded.isWordCharacter);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
