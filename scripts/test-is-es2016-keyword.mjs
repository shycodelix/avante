#!/usr/bin/env node
/* R-703: whole MIT inikulin/is-es2016-keyword 1.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-es2016-keyword.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-es2016-keyword/index.js")).href);
const { isES2016Keyword } = adapter;

const PIN = "576b00a77b5361f993da996091bf1778ff6780b6";
const LICENSE_SHA = "df3485e14d750bbd53e64077802077f1ddf0570c02c31c72470bbe3d63759038";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "8d806a56443755e3e672b8f1a5ca7dfd8f91de22a82f7fe17dbc5f68954b85b5",
  "index.js": "b6f4194fc743ad1037ee59a0cc03950c32c7858b0ecc31f6efe3a431a9a1ecd8",
  "package.json": "334c08f903197730ef44d871227922da28e1c67e39147be8ff761b50ff66337b",
};
const KEYWORD_RE = /^(if|in|do|var|for|let|new|try|this|else|case|void|with|enum|null|true|false|async|await|while|break|catch|throw|const|yield|class|super|return|typeof|delete|switch|export|import|default|finally|extends|function|continue|debugger|instanceof)$/;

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
  return KEYWORD_RE.test(value);
}

test("R-703 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-es2016-keyword/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-es2016-keyword/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-es2016-keyword/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-es2016-keyword");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/inikulin/is-es2016-keyword");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 4144);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-es2016-keyword/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-es2016-keyword/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-es2016-keyword");
  assert.ok(licence);
  assert.equal(licence.name, "is-es2016-keyword 1.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/inikulin/is-es2016-keyword/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-es2016-keyword/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-es2016-keyword 1\.0\.0/);
  assert.equal(adapter.IS_ES2016_KEYWORD_PROVENANCE.version, "1.0.0");
  assert.equal(adapter.IS_ES2016_KEYWORD_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_ES2016_KEYWORD_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_ES2016_KEYWORD_PROVENANCE.nested, {});
  assert.equal(adapter.default, isES2016Keyword);
  assert.equal(isES2016Keyword, raw.default);
});

test("R-703 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-es2016-keyword/package.json"));
  assert.equal(upstream.name, "is-es2016-keyword");
  assert.equal(upstream.version, "1.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-703 adapter: fixed keywords, non-keywords and raw coercion behavior", () => {
  for (const value of ["if", "in", "do", "var", "for", "let", "new", "try", "this", "else", "case", "void", "with", "enum", "null", "true", "false", "async", "await", "while", "break", "catch", "throw", "const", "yield", "class", "super", "return", "typeof", "delete", "switch", "export", "import", "default", "finally", "extends", "function", "continue", "debugger", "instanceof"]) {
    assert.equal(isES2016Keyword(value), true, value);
  }
  for (const value of ["foo", "If", "CLASS", "class ", " class", "if\t", "", "async await"]) {
    assert.equal(isES2016Keyword(value), false, JSON.stringify(value));
  }
  assert.equal(isES2016Keyword(null), true);
  assert.equal(isES2016Keyword(true), true);
  assert.equal(isES2016Keyword(undefined), false);
  assert.equal(isES2016Keyword(123), false);
});

test("R-703 property: 400 seeded values match raw vendor and explicit keyword invariants", () => {
  const random = seeded(703);
  const words = ["if", "in", "do", "var", "for", "let", "new", "try", "this", "else", "case", "void", "with", "enum", "null", "true", "false", "async", "await", "while", "break", "catch", "throw", "const", "yield", "class", "super", "return", "typeof", "delete", "switch", "export", "import", "default", "finally", "extends", "function", "continue", "debugger", "instanceof"];
  const others = ["foo", "If", "CLASS", "class ", " class", "if\t", "", "async await", "if0", "0", "true1", "nul"];
  const nonStrings = [null, undefined, true, false, 0, 123, [], {}, ["if"]];
  for (let i = 0; i < 400; i += 1) {
    const pool = i % 3 === 0 ? nonStrings : i % 2 === 0 ? words : others;
    const value = pool[Math.floor(random() * pool.length)];
    const actual = isES2016Keyword(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isES2016Keyword(value), actual, `repeatable result ${i}`);
  }
});

test("R-703 call-site evaluation: no production is-es2016-keyword adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-es2016-keyword.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-es2016-keyword|src\/is-es2016-keyword\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-es2016-keyword.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-es2016-keyword.md"), /nothing can\s+be safely halved/);
});

test("R-703 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-es2016-keyword/index.js");
  assert.match(vendor, /module\.exports = function isES2016Keyword/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-es2016-keyword.js");
  assert.match(adapterText, /vendor\/is-es2016-keyword\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-es2016-keyword.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-es2016-keyword.md"), /No browser\s+run was made/);
});

test("R-703 embedded mirror: adapter and vendor CJS check keywords outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-es2016-keyword-embedded-"));
  try {
    const manifest = build({ out, revision: "r703-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-es2016-keyword.js", "vendor/is-es2016-keyword/index.js",
      "vendor/is-es2016-keyword/package.json", "vendor/is-es2016-keyword/LICENSE",
      "vendor/is-es2016-keyword/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-es2016-keyword.js")).href);
      assert.equal(embedded.isES2016Keyword("class"), true);
      assert.equal(embedded.default("foo"), false);
      assert.equal(embedded.IS_ES2016_KEYWORD_PROVENANCE.version, "1.0.0");
      assert.equal(embedded.default, embedded.isES2016Keyword);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
