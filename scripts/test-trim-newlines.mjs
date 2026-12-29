#!/usr/bin/env node
/* R-632: whole MIT sindresorhus/trim-newlines v5.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/trim-newlines.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/trim-newlines/index.js")).href);
const { trimNewlines, trimNewlinesStart, trimNewlinesEnd } = adapter;

const PIN = "6980540ee683a660fd82cb1bda37bf1ebd989179";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "83b497974115ff135a936a653a31e91a34cee72a468038f1a303d2d08e06e4a3",
  "package.json": "2ba9119aa411f0abab2f74afa9e35a668647a1017656eec39dad2f7cabbc6937",
  "index.js": "a990c21b521505ddaec746e90ae614d64d0bcf0db8ddb303b448b1ea5707db3d",
  "index.d.ts": "30cb21f98287166b4c9089add3e3f7c3442da656b13a114f7c1e09c3d1c5d13e",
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

test("R-632 vendor: whole pinned MIT trim-newlines repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/trim-newlines/license"), true);
  assert.equal(sha256(read("vendor/trim-newlines/license")), LICENSE_SHA);
  assert.match(read("vendor/trim-newlines/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "trim-newlines");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/trim-newlines");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "5.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 9483);
  for (const expected of ["index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/trim-newlines/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/trim-newlines/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "trim-newlines");
  assert.ok(licence);
  assert.equal(licence.name, "trim-newlines 5.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/trim-newlines/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/trim-newlines/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /trim-newlines 5\.0\.0/);
  assert.equal(adapter.TRIM_NEWLINES_PROVENANCE.version, "5.0.0");
  assert.equal(adapter.TRIM_NEWLINES_PROVENANCE.commit, PIN);
  assert.equal(adapter.TRIM_NEWLINES_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.TRIM_NEWLINES_PROVENANCE.nested, {});
});

test("R-632 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/trim-newlines/package.json"));
  assert.equal(upstream.name, "trim-newlines");
  assert.equal(upstream.version, "5.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports, "./index.js");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-632 adapter: fixed main, start and end trimming behavior", () => {
  assert.equal(trimNewlines(""), "");
  assert.equal(trimNewlines("  "), "  ");
  assert.equal(trimNewlines("\n\n\r"), "");
  assert.equal(trimNewlines("\nx\n"), "x");
  assert.equal(trimNewlines("\nx\nx\n"), "x\nx");
  assert.equal(trimNewlines("\n\n\nx\n\n\n"), "x");
  assert.equal(trimNewlines("\r\nx\r\n"), "x");
  assert.equal(trimNewlines("\n\r\n\nx\n\r\n\n"), "x");
  assert.equal(trimNewlines(" \tx\r \n"), " \tx\r ");
  assert.equal(trimNewlinesStart(""), "");
  assert.equal(trimNewlinesStart("  "), "  ");
  assert.equal(trimNewlinesStart("\n\n\r"), "");
  assert.equal(trimNewlinesStart("\nx"), "x");
  assert.equal(trimNewlinesStart("\r\nx"), "x");
  assert.equal(trimNewlinesStart("\n\n\n\nx"), "x");
  assert.equal(trimNewlinesStart("\n\n\r\n\nx"), "x");
  assert.equal(trimNewlinesStart("x\n\n\r\n\n"), "x\n\n\r\n\n");
  assert.equal(trimNewlinesEnd(""), "");
  assert.equal(trimNewlinesEnd("  "), "  ");
  assert.equal(trimNewlinesEnd("\n\n\r"), "");
  assert.equal(trimNewlinesEnd("x\n"), "x");
  assert.equal(trimNewlinesEnd("x\r\n"), "x");
  assert.equal(trimNewlinesEnd("x\n\n\n\n"), "x");
  assert.equal(trimNewlinesEnd("x\n\n\r\n\n"), "x");
  assert.equal(trimNewlinesEnd("\n\n\r\n\nx"), "\n\n\r\n\nx");
  assert.equal(trimNewlinesStart("a\rb\nc\n"), "a\rb\nc\n");
  assert.equal(trimNewlinesEnd("\na\rb\nc\n"), "\na\rb\nc");
});

test("R-632 property: 400 seeded strings match raw vendor output and trimming invariants", () => {
  const random = seeded(632);
  const alphabet = ["a", " ", "\t", "\r", "\n", "Z", "0", "é"];
  const pick = (list) => list[Math.floor(random() * list.length)];
  for (let i = 0; i < 400; i += 1) {
    const length = Math.floor(random() * 25);
    let text = "";
    for (let j = 0; j < length; j += 1) text += pick(alphabet);
    const a = trimNewlines(text);
    const b = trimNewlinesStart(text);
    const c = trimNewlinesEnd(text);
    assert.equal(a, raw.trimNewlines(text));
    assert.equal(b, raw.trimNewlinesStart(text));
    assert.equal(c, raw.trimNewlinesEnd(text));
    assert.equal(trimNewlinesStart(a), a);
    assert.equal(trimNewlinesEnd(a), a);
    assert.equal(trimNewlinesStart(b) + trimNewlinesEnd(text), b + c);
    assert.equal(a.replaceAll("\r", "").replaceAll("\n", ""), text.replaceAll("\r", "").replaceAll("\n", ""));
  }
  const large = "a" + "\n".repeat(80_000) + "a";
  assert.equal(trimNewlines(large), large);
  assert.equal(trimNewlinesStart("\n".repeat(40_000) + "x"), "x");
  assert.equal(trimNewlinesEnd("x" + "\n".repeat(40_000)), "x");
});

test("R-632 call-site evaluation: no production newline-trimming helper or adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/trim-newlines.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/trim-newlines|src\/trim-newlines\.js|trimNewlines/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript uses trim-newlines");
  assert.match(read("docs/absorb-trim-newlines.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-trim-newlines.md"), /nothing can be\s+safely halved/);
});

test("R-632 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/trim-newlines.js").replace(/\/\*[\s\S]*?\*\//g, ""), /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  const source = read("vendor/trim-newlines/index.js");
  assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  assert.match(source, /export function trimNewlines/);
  assert.match(read("docs/absorb-trim-newlines.md"), /No browser build or browser run was made\s+here/);
});

test("R-632 embedded mirror: adapter and vendor ESM trim newlines outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-trim-newlines-embedded-"));
  try {
    const manifest = build({ out, revision: "r632-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/trim-newlines.js", "vendor/trim-newlines/index.js", "vendor/trim-newlines/package.json",
      "vendor/trim-newlines/license", "vendor/trim-newlines/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/trim-newlines.js")).href);
      assert.equal(embedded.trimNewlines("\n\nx\r\n"), "x");
      assert.equal(embedded.trimNewlinesEnd("x\n\n"), "x");
      assert.equal(embedded.TRIM_NEWLINES_PROVENANCE.version, "5.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
