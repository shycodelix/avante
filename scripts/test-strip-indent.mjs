#!/usr/bin/env node
/* R-636: whole MIT sindresorhus/strip-indent v4.1.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/strip-indent.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/strip-indent/index.js")).href);
const { stripIndent, dedent } = adapter;

const PIN = "102b553f9efaec1c2451cd9ac2385269768f1fed";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "c63f88a44bfbca082f92aae2ffc2a6082264712ddbdc77a28ab3cb03dc34771f",
  "package.json": "8b3544b4f59e43c2e8582a025ccde68e8fcd19fa7e95bb5b42a20f54a3557b5c",
  "index.js": "5eb53600d7811bc658dca884da503ba7a565806f13ac2d3a19ee88744d60834f",
  "index.d.ts": "26f42a11af5720ecc07d9b1455bd892cfa8d520c9f4a0770f5fd566a22ae8131",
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

test("R-636 vendor: whole pinned MIT strip-indent repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/strip-indent/license"), true);
  assert.equal(sha256(read("vendor/strip-indent/license")), LICENSE_SHA);
  assert.match(read("vendor/strip-indent/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "strip-indent");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/strip-indent");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.1.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 8449);
  for (const expected of ["index.js", "index.d.ts", "test.js", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/strip-indent/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/strip-indent/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "strip-indent");
  assert.ok(licence);
  assert.equal(licence.name, "strip-indent 4.1.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/strip-indent/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/strip-indent/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /strip-indent 4\.1\.1/);
  assert.equal(adapter.STRIP_INDENT_PROVENANCE.version, "4.1.1");
  assert.equal(adapter.STRIP_INDENT_PROVENANCE.commit, PIN);
  assert.equal(adapter.STRIP_INDENT_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.STRIP_INDENT_PROVENANCE.nested, {});
});

test("R-636 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/strip-indent/package.json"));
  assert.equal(upstream.name, "strip-indent");
  assert.equal(upstream.version, "4.1.1");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports, "./index.js");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-636 adapter: fixed strip-indent and dedent behavior", () => {
  assert.equal(stripIndent("\nunicorn\n"), "\nunicorn\n");
  assert.equal(stripIndent("\n  unicorn\n"), "\nunicorn\n");
  assert.equal(stripIndent("\t\t<!doctype html>\n\t\t<html>\n\t\t\t<body>\n\n\n\n\t\t\t\t<h1>Hello world!</h1>\n\t\t\t</body>\n\t\t</html>"), "<!doctype html>\n<html>\n\t<body>\n\n\n\n\t\t<h1>Hello world!</h1>\n\t</body>\n</html>");
  assert.equal(stripIndent("\n\t\n\t\tunicorn\n\n\n\n\t\t\tunicorn"), "\n\t\nunicorn\n\n\n\n\tunicorn");
  assert.equal(stripIndent(""), "");
  assert.equal(stripIndent("   \n  \n"), "   \n  \n");
  assert.equal(stripIndent("  a\n    b"), "a\n  b");
  assert.equal(stripIndent("  a\n \n  b"), "a\n \nb");
  assert.equal(stripIndent("\t a\n\t b"), "a\nb");
  assert.equal(dedent("\n\t\tunicorn\n\t\t\tcake\n\t"), "unicorn\n\tcake");
  assert.equal(dedent("\nTHIS IS FINE.\nI'M OK WITH THE EVENTS UNFOLDING CURRENTLY.\n"), "THIS IS FINE.\nI'M OK WITH THE EVENTS UNFOLDING CURRENTLY.");
  assert.equal(dedent("\n \n\tfoo\n \n"), "foo");
  assert.equal(dedent("\r\n\t\r\n\tfoo\r\n\t\r\n"), "foo");
  assert.equal(dedent("\r\n\n\tfoo\n\r\n"), "foo");
  assert.equal(dedent("\n \n \nfoo\n \n \n"), "foo");
  assert.equal(dedent("\n\t\tfirst\n\n\t\tsecond\n\t\t  \n\t\tthird\n"), "first\n\nsecond\n  \nthird");
  assert.equal(dedent("\n \n \t \n"), "");
  assert.equal(dedent(""), "");
  assert.equal(dedent("\tunicorn\n\t\tcake"), "unicorn\n\tcake");
  assert.equal(dedent("\n\thello world    \n\t\tindented    \n"), "hello world    \n\tindented    ");
  assert.equal(dedent(" \t \n\tfoo\n \t "), "foo");
});

test("R-636 property: 400 seeded inputs match raw vendor and stripping invariants", () => {
  const random = seeded(636);
  const prefixes = ["", " ", "  ", "   ", "\t", "\t\t", " \t", "\t "];
  const bodies = ["a", "b", "code();", "{", "}", "", "  x  "];
  const pick = (list) => list[Math.floor(random() * list.length)];
  for (let i = 0; i < 400; i += 1) {
    const lineCount = 1 + Math.floor(random() * 9);
    const lines = [];
    for (let j = 0; j < lineCount; j += 1) lines.push(pick(prefixes) + pick(bodies));
    const text = lines.join(pick(["\n", "\r\n"]));
    const a = stripIndent(text);
    const b = dedent(text);
    assert.equal(a, raw.default(text));
    assert.equal(b, raw.dedent(text));
    assert.equal(stripIndent(a), a);
    assert.equal(dedent(b), b);
    const nonWhitespace = a.split(/\r?\n/).filter((line) => /\S/.test(line));
    if (nonWhitespace.length > 0) {
      const min = Math.min(...nonWhitespace.map((line) => line.match(/^[ \t]*/)[0].length));
      assert.equal(min, 0);
    }
  }
});

test("R-636 call-site evaluation: no production indentation-stripping helper or adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/strip-indent.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/strip-indent|src\/strip-indent\.js|stripIndent|\bdedent\s*\(/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript uses strip-indent");
  assert.match(read("docs/absorb-strip-indent.md"), /0\s+existing production call sites were changed/);
  assert.match(read("docs/absorb-strip-indent.md"), /nothing can be safely halved/);
});

test("R-636 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/strip-indent.js").replace(/\/\*[\s\S]*?\*\//g, ""), /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  const source = read("vendor/strip-indent/index.js");
  assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  assert.match(source, /export default function stripIndent/);
  assert.match(source, /export function dedent/);
  assert.match(read("docs/absorb-strip-indent.md"), /No\s+browser build or browser run was made here/);
});

test("R-636 embedded mirror: adapter and vendor ESM strip indentation outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-strip-indent-embedded-"));
  try {
    const manifest = build({ out, revision: "r636-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/strip-indent.js", "vendor/strip-indent/index.js", "vendor/strip-indent/package.json",
      "vendor/strip-indent/license", "vendor/strip-indent/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/strip-indent.js")).href);
      assert.equal(embedded.stripIndent("\n\tfoo\n\t\tbar\n"), "\nfoo\n\tbar\n");
      assert.equal(embedded.dedent("\n\tfoo\n\t\tbar\n"), "foo\n\tbar");
      assert.equal(embedded.STRIP_INDENT_PROVENANCE.version, "4.1.1");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
