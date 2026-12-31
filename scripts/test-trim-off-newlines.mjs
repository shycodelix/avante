#!/usr/bin/env node
/* R-755: whole MIT stevemao/trim-off-newlines 1.0.3 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/trim-off-newlines.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/trim-off-newlines/index.js")).href)).default;
const { trimOffNewlines } = adapter;

const PIN = "c3b28d395cf249f77803e9e42e302d129e8b8a8f";
const LICENSE_SHA = "7fc8259528842b80448511b520c421b4b86b238d2eac8f2cc9ffe2ef9793f832";
const PUBLISHED = {
  "index.js": "ad387815506f0cdc54c97193f8efc82471903bac4fcbfbf05c30c3225c0dd8cf",
  "license": "7fc8259528842b80448511b520c421b4b86b238d2eac8f2cc9ffe2ef9793f832",
  "package.json": "5bf4763354fd90aca67d342fb10e1beec5df2e26b27a5e3e72cb279915ae0fc7",
  "readme.md": "0042526db8a7d2aca1b2503d5e307a56f5dbc019f325d50a476c153b1d61c2c2"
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
    const rel = dir + "/" + entry.name;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

test("R-755 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/trim-off-newlines/license"), true);
  assert.equal(sha256(read("vendor/trim-off-newlines/license")), LICENSE_SHA);
  assert.match(read("vendor/trim-off-newlines/license"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "trim-off-newlines");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/stevemao/trim-off-newlines");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.3");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 6841);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/trim-off-newlines/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/trim-off-newlines/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "trim-off-newlines");
  assert.ok(licence);
  assert.equal(licence.name, "trim-off-newlines 1.0.3");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/stevemao/trim-off-newlines/blob/c3b28d395cf249f77803e9e42e302d129e8b8a8f/license");
  assert.deepEqual(licence.paths, ["vendor/trim-off-newlines/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /trim-off-newlines 1\.0\.3/);
  assert.equal(adapter.TRIM_OFF_NEWLINES_PROVENANCE.version, "1.0.3");
  assert.equal(adapter.TRIM_OFF_NEWLINES_PROVENANCE.commit, PIN);
  assert.equal(adapter.TRIM_OFF_NEWLINES_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.TRIM_OFF_NEWLINES_PROVENANCE.nested, {});
  assert.equal(adapter.default, trimOffNewlines);
  assert.equal(trimOffNewlines, raw);
});

test("R-755 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/trim-off-newlines/package.json"));
  assert.equal(upstream.name, "trim-off-newlines");
  assert.equal(upstream.version, "1.0.3");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-755 adapter: fixed CR, LF, CRLF, inner newlines, spaces, all-newline and empty strings", async () => {
  await (function fixedTrimOffNewlines() {
    assert.equal(trimOffNewlines("\n\nabc\r\n"), "abc");
    assert.equal(trimOffNewlines("\r\nabc\n\n"), "abc");
    assert.equal(trimOffNewlines("  \nabc\n  "), "  \nabc\n  ");
    assert.equal(trimOffNewlines("\n\r\n"), "");
    assert.equal(trimOffNewlines(""), "");
    assert.equal(trimOffNewlines("abc"), "abc");
    assert.equal(trimOffNewlines("\nabc\r"), "abc");
    assert.equal(trimOffNewlines("\r\n"), "");
  })();
});

test("R-755 property: 400 seeded strings match raw vendor and explicit newline-boundary model", async () => {
  await (function propertyTrimOffNewlines() {
    function model(string) {
      const match = string.match(/[^\r\n]/);
      if (!match) return "";
      let last = string.length - 1;
      while (string[last] === "\r" || string[last] === "\n") last -= 1;
      return string.substring(match.index, last + 1);
    }
    const random = seeded(755);
    const chars = ["a", "b", " ", "\t", "\r", "\n"];
    for (let i = 0; i < 400; i += 1) {
      const length = Math.floor(random() * 16);
      let string = "";
      for (let j = 0; j < length; j += 1) string += chars[Math.floor(random() * chars.length)];
      const expected = model(string);
      const actual = trimOffNewlines(string);
      assert.equal(actual, raw(string), "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
      if (actual.length > 0) {
        assert.notEqual(actual[0], "\r", "start cr " + i);
        assert.notEqual(actual[0], "\n", "start lf " + i);
        assert.notEqual(actual[actual.length - 1], "\r", "end cr " + i);
        assert.notEqual(actual[actual.length - 1], "\n", "end lf " + i);
      }
    }
  })();
});

test("R-755 call-site evaluation: no production trim-off-newlines adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/trim-off-newlines.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/trim-off-newlines|src\/trim-off-newlines\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-trim-off-newlines.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-trim-off-newlines.md"), /nothing can\s+be safely halved/);
});

test("R-755 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/trim-off-newlines/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/trim-off-newlines.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/trim-off-newlines/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-trim-off-newlines.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-trim-off-newlines.md"), /No browser\s+run was made/);
});

test("R-755 embedded mirror: adapter and vendor newline trimming outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-trim-off-newlines-embedded-"));
  try {
    const manifest = build({ out, revision: "r755-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/trim-off-newlines.js",
      "vendor/trim-off-newlines/index.js",
      "vendor/trim-off-newlines/package.json",
      "vendor/trim-off-newlines/license",
      "vendor/trim-off-newlines/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/trim-off-newlines.js")).href);
      await (function embeddedTrimOffNewlines(embedded) {
    assert.equal(embedded.trimOffNewlines("\n\nabc\r\n"), "abc");
    assert.equal(embedded.trimOffNewlines("\r\n"), "");
    assert.equal(embedded.trimOffNewlines("  \nabc\n  "), "  \nabc\n  ");
    assert.equal(embedded.default, embedded.trimOffNewlines);
    assert.equal(embedded.TRIM_OFF_NEWLINES_PROVENANCE.version, "1.0.3");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
