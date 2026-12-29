#!/usr/bin/env node
/* R-634: whole MIT sindresorhus/detect-indent v8.0.0 vendor tree with fixtures,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/detect-indent.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/detect-indent/index.js")).href);
const detectIndent = adapter.detectIndent;

const PIN = "3391c3a1ef3cde3aa73c853230d7119802fa0d13";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "c1b6fc70b6e830de573f77b627aab11dbb592e564524b57f08d85996c46e3393",
  "package.json": "ee635bdc302205d21ee2d7a798398693e6350e453b1e3aa43627e3c7031046b6",
  "index.js": "a4dd2a9afd3353eb6dac26ef8b6d8271748dd1b166c8272ea5589ecfe198cc60",
  "index.d.ts": "c664fc2b75638ebb91e6f3f2d340dadd53abc8657d4ff9853be7b7b0f151380d",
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

test("R-634 vendor: whole pinned MIT detect-indent repo with fixtures, licence, notices and provenance", () => {
  assert.equal(exists("vendor/detect-indent/license"), true);
  assert.equal(sha256(read("vendor/detect-indent/license")), LICENSE_SHA);
  assert.match(read("vendor/detect-indent/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "detect-indent");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/detect-indent");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "8.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 25);
  assert.equal(entry.bytes, 25780);
  for (const expected of ["index.js", "index.d.ts", "test.js", "package.json", "fixture/space.js", "fixture/tab.js", "fixture/vendor-prefixed-css.css", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/detect-indent/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/detect-indent/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "detect-indent");
  assert.ok(licence);
  assert.equal(licence.name, "detect-indent 8.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/detect-indent/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/detect-indent/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /detect-indent 8\.0\.0/);
  assert.equal(adapter.DETECT_INDENT_PROVENANCE.version, "8.0.0");
  assert.equal(adapter.DETECT_INDENT_PROVENANCE.commit, PIN);
  assert.equal(adapter.DETECT_INDENT_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.DETECT_INDENT_PROVENANCE.nested, {});
});

test("R-634 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/detect-indent/package.json"));
  assert.equal(upstream.name, "detect-indent");
  assert.equal(upstream.version, "8.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.deepEqual(upstream.exports, { types: "./index.d.ts", default: "./index.js" });
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-634 adapter: fixed stats, upstream fixtures, ambiguity handling and exact errors", () => {
  assert.deepEqual(detectIndent(""), { amount: 0, type: undefined, indent: "" });
  assert.deepEqual(detectIndent("no indent\nhere"), { amount: 0, type: undefined, indent: "" });
  assert.deepEqual(detectIndent("a\n  b\n  c"), { amount: 2, type: "space", indent: "  " });
  assert.deepEqual(detectIndent("a\n    b\n        c"), { amount: 4, type: "space", indent: "    " });
  assert.deepEqual(detectIndent("a\n\tb\n\tc"), { amount: 1, type: "tab", indent: "\t" });
  assert.deepEqual(detectIndent("a\r\n  b\r\n  c"), { amount: 2, type: "space", indent: "  " });
  assert.deepEqual(detectIndent("a\n \tb\n\t\tc"), { amount: 2, type: "tab", indent: "\t\t" });
  assert.deepEqual(detectIndent("a\n b"), { amount: 1, type: "space", indent: " " });
  assert.deepEqual(detectIndent(read("vendor/detect-indent/fixture/space.js")), { amount: 4, type: "space", indent: "    " });
  assert.deepEqual(detectIndent(read("vendor/detect-indent/fixture/tab.js")), { amount: 1, type: "tab", indent: "\t" });
  assert.deepEqual(detectIndent(read("vendor/detect-indent/fixture/mixed-space.js")), { amount: 4, type: "space", indent: "    " });
  assert.deepEqual(detectIndent(read("vendor/detect-indent/fixture/mixed-tab.js")), { amount: 1, type: "tab", indent: "\t" });
  assert.equal(detectIndent(read("vendor/detect-indent/fixture/vendor-prefixed-css.css")).indent, "    ");
  assert.throws(() => detectIndent(1), { name: "TypeError", message: "Expected a string" });
  assert.throws(() => detectIndent(null), TypeError);
});

test("R-634 property: 400 seeded indented texts match raw vendor output and result invariants", () => {
  const random = seeded(634);
  const prefixes = ["", " ", "  ", "   ", "    ", "\t", "\t\t", " \t", "\t "];
  const bodies = ["a", "b", "code();", "{", "}", "", "  x  "];
  const pick = (list) => list[Math.floor(random() * list.length)];
  for (let i = 0; i < 400; i += 1) {
    const lineCount = 1 + Math.floor(random() * 10);
    const lines = [];
    for (let j = 0; j < lineCount; j += 1) lines.push(pick(prefixes) + pick(bodies));
    const text = lines.join(pick(["\n", "\r\n"]));
    const actual = detectIndent(text);
    assert.deepEqual(actual, raw.default(text));
    assert.ok(["tab", "space", undefined].includes(actual.type));
    assert.equal(typeof actual.amount, "number");
    assert.equal(actual.indent, actual.type === "space" ? " ".repeat(actual.amount) : actual.type === "tab" ? "\t".repeat(actual.amount) : "");
    assert.equal(actual.indent.length, actual.amount);
  }
});

test("R-634 call-site evaluation: no production indentation detector or adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/detect-indent.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/detect-indent|src\/detect-indent\.js|detectIndent/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript uses detect-indent");
  assert.match(read("docs/absorb-detect-indent.md"), /0 existing production call sites were\s+changed/);
  assert.match(read("docs/absorb-detect-indent.md"), /nothing can be safely halved/);
});

test("R-634 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/detect-indent.js").replace(/\/\*[\s\S]*?\*\//g, ""), /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  const source = read("vendor/detect-indent/index.js");
  assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  assert.match(source, /export default function detectIndent/);
  assert.match(read("docs/absorb-detect-indent.md"), /No browser\s+build or browser run was made here/);
});

test("R-634 embedded mirror: adapter and vendor ESM detect indentation outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-detect-indent-embedded-"));
  try {
    const manifest = build({ out, revision: "r634-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/detect-indent.js", "vendor/detect-indent/index.js", "vendor/detect-indent/package.json",
      "vendor/detect-indent/license", "vendor/detect-indent/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/detect-indent.js")).href);
      assert.deepEqual(embedded.detectIndent("a\n\tb"), { amount: 1, type: "tab", indent: "\t" });
      assert.deepEqual(embedded.detectIndent("plain"), { amount: 0, type: undefined, indent: "" });
      assert.equal(embedded.DETECT_INDENT_PROVENANCE.version, "8.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
