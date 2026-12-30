#!/usr/bin/env node
/* R-687: whole MIT wooorm/is-whitespace-character 1.0.4 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-whitespace-character.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-whitespace-character/index.js")).href);
const { isWhitespaceCharacter } = adapter;

const PIN = "433a8149f14c0a1db3a66224b2757ef9f8611e94";
const LICENSE_SHA = "ca4662cb5d1b738fbe5350c0d5485ba11773b4b7208974082ae6e129a52d631d";
const PUBLISHED = {
  "index.js": "af581fbaed148c228a3e1903830db3bc58c8f8f25b2b8600c6a8aebe698566a4",
  "license": LICENSE_SHA,
  "package.json": "0f45c6d45a0a8ca47beea76caa302e9780944e3dcc8d9a84fdbcf771223000c4",
  "readme.md": "aad08209b7b66c9f96133a33adb96069e5cb8e243f15b1d4aff70a6c7fecc3e5",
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
  return /\s/.test(typeof value === "number" ? String.fromCharCode(value) : value.charAt(0));
}

test("R-687 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-whitespace-character/license"), true);
  assert.equal(sha256(read("vendor/is-whitespace-character/license")), LICENSE_SHA);
  assert.match(read("vendor/is-whitespace-character/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-whitespace-character");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/wooorm/is-whitespace-character");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "1.0.4");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 7855);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-whitespace-character/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-whitespace-character/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-whitespace-character");
  assert.ok(licence);
  assert.equal(licence.name, "is-whitespace-character 1.0.4");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/wooorm/is-whitespace-character/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-whitespace-character/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-whitespace-character 1\.0\.4/);
  assert.equal(adapter.IS_WHITESPACE_CHARACTER_PROVENANCE.version, "1.0.4");
  assert.equal(adapter.IS_WHITESPACE_CHARACTER_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_WHITESPACE_CHARACTER_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_WHITESPACE_CHARACTER_PROVENANCE.nested, {});
  assert.equal(adapter.default, isWhitespaceCharacter);
  assert.equal(isWhitespaceCharacter, raw.default);
});

test("R-687 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-whitespace-character/package.json"));
  assert.equal(upstream.name, "is-whitespace-character");
  assert.equal(upstream.version, "1.0.4");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build", "build-bundle", "build-mangle", "format", "test", "test-api", "test-coverage"]);
});

test("R-687 adapter: fixed whitespace characters, letters, codes and multi-character input", () => {
  for (const value of [" ", "\t", "\n", "\r", "\f", "\v", "\u00a0", "\u2000", "\ufeff", " a", 32, 9, 10, 13, 12, 11, 160, 0x2000, 0xfeff]) {
    assert.equal(isWhitespaceCharacter(value), true, JSON.stringify(value));
  }
  for (const value of ["a", "0", "_", "a ", "", 65, 48, 95, 0]) {
    assert.equal(isWhitespaceCharacter(value), false, JSON.stringify(value));
  }
  assert.equal(typeof isWhitespaceCharacter(" "), "boolean");
});

test("R-687 property: 400 seeded values match raw vendor and ECMAScript whitespace predicate", () => {
  const random = seeded(687);
  const strings = [" ", "\t", "\n", "\r", "\f", "\v", "\u00a0", "\u2000", "\ufeff", "a", "0", "_", " a", "a ", ""];
  const codes = [32, 9, 10, 13, 12, 11, 160, 0x2000, 0xfeff, 65, 48, 95, 0, 0x2028, 0x2029];
  for (let i = 0; i < 400; i += 1) {
    const value = random() < 0.5
      ? strings[Math.floor(random() * strings.length)]
      : codes[Math.floor(random() * codes.length)];
    const actual = isWhitespaceCharacter(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitPredicate(value), `explicit predicate parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isWhitespaceCharacter(value), actual, `repeatable result ${i}`);
  }
});

test("R-687 call-site evaluation: no production is-whitespace-character adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-whitespace-character.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-whitespace-character|src\/is-whitespace-character\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-whitespace-character.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-whitespace-character.md"), /nothing can\s+be safely halved/);
});

test("R-687 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-whitespace-character/index.js");
  assert.match(vendor, /module\.exports = whitespace/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-whitespace-character.js");
  assert.match(adapterText, /vendor\/is-whitespace-character\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-whitespace-character.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-whitespace-character.md"), /No browser\s+run was made/);
});

test("R-687 embedded mirror: adapter and vendor CJS check whitespace outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-whitespace-character-embedded-"));
  try {
    const manifest = build({ out, revision: "r687-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-whitespace-character.js", "vendor/is-whitespace-character/index.js",
      "vendor/is-whitespace-character/package.json", "vendor/is-whitespace-character/license",
      "vendor/is-whitespace-character/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-whitespace-character.js")).href);
      assert.equal(embedded.isWhitespaceCharacter("\t"), true);
      assert.equal(embedded.default("x"), false);
      assert.equal(embedded.IS_WHITESPACE_CHARACTER_PROVENANCE.version, "1.0.4");
      assert.equal(embedded.default, embedded.isWhitespaceCharacter);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
