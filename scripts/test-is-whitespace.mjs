#!/usr/bin/env node
/* R-694: whole MIT jonschlinkert/is-whitespace 0.3.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-whitespace.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-whitespace/index.js")).href);
const { isWhitespace } = adapter;

const PIN = "fd009cc73e8054b15a109bf1347dd76936e88df2";
const LICENSE_SHA = "f3080fc4d4cab42d5fd0b589d87cc7dd35aa5e5b0f83a0bff8970d78540e08a6";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "c1b9a25384509a551112b0736c2dc582bdc087643148c7a6be9d0df8cbdcaa10",
  "index.js": "67f46a1cf4859cf349a55ed95a3f5b8d5dd1f9d79d12da3c96c7b8b255f1ec7e",
  "package.json": "82610f0296ce44b8eaeaf43246d8aa4b1d81bfc9350c5920cf628902793a42ed",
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

const LISTED_WHITESPACE = /^[\\s\x09\x0A\x0B\x0C\x0D\x20\xA0\u1680\u180E\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200A\u202F\u205F\u3000\u2028\u2029\uFEFF]+$/;
function explicitWhitespace(value) {
  return typeof value === "string" && LISTED_WHITESPACE.test(value);
}

test("R-694 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-whitespace/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-whitespace/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-whitespace/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-whitespace");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/is-whitespace");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "0.3.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 17);
  assert.equal(entry.bytes, 8600);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-whitespace/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-whitespace/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-whitespace");
  assert.ok(licence);
  assert.equal(licence.name, "is-whitespace 0.3.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jonschlinkert/is-whitespace/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-whitespace/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-whitespace 0\.3\.0/);
  assert.equal(adapter.IS_WHITESPACE_PROVENANCE.version, "0.3.0");
  assert.equal(adapter.IS_WHITESPACE_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_WHITESPACE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_WHITESPACE_PROVENANCE.nested, {});
  assert.equal(adapter.default, isWhitespace);
  assert.equal(isWhitespace, raw.default);
});

test("R-694 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-whitespace/package.json"));
  assert.equal(upstream.name, "is-whitespace");
  assert.equal(upstream.version, "0.3.0");
  assert.equal(upstream.license.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-694 adapter: fixed whitespace strings, non-whitespace strings and non-strings", () => {
  for (const value of [" ", "\t", "\n", "\r\n", " \t\n", "\u00A0", "\u1680", "\u180E", "\u2000", "\u3000", "\uFEFF", "\u2028\u2029"]) {
    assert.equal(isWhitespace(value), true, JSON.stringify(value));
  }
  for (const value of ["", "a", " a ", "a\t", "\u200B", "\u0000", "_", "-", null, undefined, 0, 1, {}, [], true, false, NaN]) {
    assert.equal(isWhitespace(value), false, String(value));
  }
  assert.equal(typeof isWhitespace(" "), "boolean");
});

test("R-694 property: 400 seeded values match raw vendor and explicit listed-whitespace invariants", () => {
  const random = seeded(694);
  const chars = [" ", "\t", "\n", "\r", "\u00A0", "\u1680", "\u180E", "\u2000", "\u202F", "\u205F", "\u3000", "\uFEFF", "a", "Z", "0", "-", "\u200B", "\u0000"];
  for (let i = 0; i < 400; i += 1) {
    const length = Math.floor(random() * 5);
    let value = "";
    for (let j = 0; j < length; j += 1) value += chars[Math.floor(random() * chars.length)];
    if (random() < 0.05) value = [null, undefined, 0, 1, {}, [], true, false, NaN][Math.floor(random() * 9)];
    const actual = isWhitespace(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitWhitespace(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isWhitespace(value), actual, `repeatable result ${i}`);
  }
});

test("R-694 call-site evaluation: no production is-whitespace adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-whitespace.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-whitespace\/|src\/is-whitespace\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-whitespace.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-whitespace.md"), /nothing can\s+be safely halved/);
});

test("R-694 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-whitespace/index.js");
  assert.match(vendor, /module\.exports = function isWhitespace/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-whitespace.js");
  assert.match(adapterText, /vendor\/is-whitespace\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-whitespace.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-whitespace.md"), /No browser\s+run was made/);
});

test("R-694 embedded mirror: adapter and vendor CJS check whitespace outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-whitespace-embedded-"));
  try {
    const manifest = build({ out, revision: "r694-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-whitespace.js", "vendor/is-whitespace/index.js",
      "vendor/is-whitespace/package.json", "vendor/is-whitespace/LICENSE",
      "vendor/is-whitespace/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-whitespace.js")).href);
      assert.equal(embedded.isWhitespace(" \t\n"), true);
      assert.equal(embedded.default("a b"), false);
      assert.equal(embedded.IS_WHITESPACE_PROVENANCE.version, "0.3.0");
      assert.equal(embedded.default, embedded.isWhitespace);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
