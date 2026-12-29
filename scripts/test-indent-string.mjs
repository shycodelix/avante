#!/usr/bin/env node
/* R-633: whole MIT sindresorhus/indent-string v6.0.0 vendor tree,
   separate browser-safe adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/indent-string.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/indent-string/index.js")).href);
const indentString = adapter.indentString;

const PIN = "4d37be9198352c1ff458e377d60a88797f0cd666";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "f8aa8bd6417e1044ca6785641847211afa15e35e19e436334a34dc07425433b2",
  "package.json": "c9009d3285e2088f8ac24ab4437e163ceaba9990f86c267590c16761c966db06",
  "index.js": "68bfcdc2ff0a5741df3094064b726f5e35cf3cb55fc6b46500131501bc89d24e",
  "index.d.ts": "c99f1a745b512981960949c1661681e2a54379bb2631c3178f72ea6566792720",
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
    else if (/\.(?:m?js|cjs)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

test("R-633 vendor: whole pinned MIT indent-string repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/indent-string/license"), true);
  assert.equal(sha256(read("vendor/indent-string/license")), LICENSE_SHA);
  assert.match(read("vendor/indent-string/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "indent-string");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/indent-string");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "6.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 12405);
  for (const expected of ["index.js", "index.d.ts", "test.js", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/indent-string/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/indent-string/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "indent-string");
  assert.ok(licence);
  assert.equal(licence.name, "indent-string 6.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/indent-string/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/indent-string/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /indent-string 6\.0\.0/);
  assert.equal(adapter.INDENT_STRING_PROVENANCE.version, "6.0.0");
  assert.equal(adapter.INDENT_STRING_PROVENANCE.commit, PIN);
  assert.equal(adapter.INDENT_STRING_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.INDENT_STRING_PROVENANCE.nested, {});
});

test("R-633 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/indent-string/package.json"));
  assert.equal(upstream.name, "indent-string");
  assert.equal(upstream.version, "6.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.deepEqual(upstream.exports, { types: "./index.d.ts", default: "./index.js" });
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-633 adapter: fixed indentation, options, line endings, dollar replacement and exact errors", () => {
  assert.equal(indentString(""), "");
  assert.equal(indentString("", 4, { indent: "♥" }), "");
  assert.equal(indentString(" ".repeat(3)), " ".repeat(3));
  assert.equal(indentString("foo\nbar"), " foo\n bar");
  assert.equal(indentString("foo\nbar", 1), " foo\n bar");
  assert.equal(indentString("foo\r\nbar", 1), " foo\r\n bar");
  assert.equal(indentString("foo\nbar", 4), "    foo\n    bar");
  assert.equal(indentString("foo\nbar\n"), " foo\n bar\n");
  assert.equal(indentString("foo\n\nbar", 1), " foo\n\n bar");
  assert.equal(indentString("foo\n\nbar\n ", 1, { includeEmptyLines: true }), " foo\n \n bar\n  ");
  assert.equal(indentString("\n", 1, { includeEmptyLines: true }), " \n ");
  assert.equal(indentString("foo\r\n\r\nbar\r\n", 1, { includeEmptyLines: true }), " foo\r\n \r\n bar\r\n ");
  assert.equal(indentString("foo\rbar", 1, { includeEmptyLines: true }), " foo\r bar");
  assert.equal(indentString(" foo\n bar\n", 1), "  foo\n  bar\n");
  assert.equal(indentString("\tfoo", 1), " \tfoo");
  assert.equal(indentString("foo\nbar\n", 1, { indent: "♥" }), "♥foo\n♥bar\n");
  assert.equal(indentString("foo\nbar", 2, { indent: "♥" }), "♥♥foo\n♥♥bar");
  assert.equal(indentString("foo\nbar", 1, { indent: "\t" }), "\tfoo\n\tbar");
  assert.equal(indentString("foo\nbar", 2, { indent: "ab" }), "ababfoo\nababbar");
  assert.equal(indentString("foo\nbar", 1, { indent: "" }), "foo\nbar");
  assert.equal(indentString("foo", 1, { indent: "$&" }), "foo");
  assert.equal(indentString("foo", 1, { indent: "$$" }), "$foo");
  assert.equal(indentString("foo", 1, { indent: "a$&b" }), "abfoo");
  assert.equal(indentString("foo\nbar\n", 0), "foo\nbar\n");
  assert.equal(indentString("foo\r\nbar", 1, { includeEmptyLines: false }), " foo\r\n bar");
  assert.equal(indentString("foo\r\nbar", 1, { includeEmptyLines: null }), " foo\r\n bar");
  assert.equal(indentString("a\u2028b\u2029c", 1), " a\u2028 b\u2029 c");
  assert.throws(() => indentString(5), { name: "TypeError", message: "Expected `input` to be a `string`, got `number`" });
  assert.throws(() => indentString(null), { name: "TypeError", message: "Expected `input` to be a `string`, got `object`" });
  assert.throws(() => indentString("foo", "bar"), { name: "TypeError", message: "Expected `count` to be a `number`, got `string`" });
  assert.throws(() => indentString("foo", -1), { name: "RangeError", message: "Expected `count` to be at least 0, got `-1`" });
  assert.throws(() => indentString("foo", 1, { indent: 1 }), { name: "TypeError", message: "Expected `options.indent` to be a `string`, got `number`" });
});

test("R-633 property: 400 seeded inputs match raw vendor output and indentation invariants", () => {
  const random = seeded(633);
  const alphabet = ["a", "b", " ", "\t", "\r", "\n", "\u2028", "♥"];
  const indents = [" ", "\t", "♥", "", "ab", "$$"];
  const pick = (list) => list[Math.floor(random() * list.length)];
  for (let i = 0; i < 400; i += 1) {
    const length = Math.floor(random() * 25);
    let text = "";
    for (let j = 0; j < length; j += 1) text += pick(alphabet);
    const count = Math.floor(random() * 4);
    const options = random() < 0.3 ? undefined : { indent: pick(indents), includeEmptyLines: random() < 0.5 };
    const actual = indentString(text, count, options);
    assert.equal(actual, raw.default(text, count, options));
    assert.equal(indentString(text, count, options), actual);
    if (count === 0) assert.equal(actual, text);
  }
});

test("R-633 call-site evaluation: no production indentation helper or adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/indent-string.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/indent-string|src\/indent-string\.js|indentString/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript uses indent-string");
  assert.match(read("docs/absorb-indent-string.md"), /0 existing production call\s+sites were changed/);
  assert.match(read("docs/absorb-indent-string.md"), /nothing can be safely halved/);
});

test("R-633 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/indent-string.js").replace(/\/\*[\s\S]*?\*\//g, ""), /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  const source = read("vendor/indent-string/index.js");
  assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  assert.match(source, /export default function indentString/);
  assert.match(read("docs/absorb-indent-string.md"), /No browser\s+build or browser run was made here/);
});

test("R-633 embedded mirror: adapter and vendor ESM indent text outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-indent-string-embedded-"));
  try {
    const manifest = build({ out, revision: "r633-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/indent-string.js", "vendor/indent-string/index.js", "vendor/indent-string/package.json",
      "vendor/indent-string/license", "vendor/indent-string/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/indent-string.js")).href);
      assert.equal(embedded.indentString("foo\nbar", 2), "  foo\n  bar");
      assert.equal(embedded.indentString("foo", 0), "foo");
      assert.equal(embedded.INDENT_STRING_PROVENANCE.version, "6.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
