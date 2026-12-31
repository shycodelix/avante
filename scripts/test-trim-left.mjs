#!/usr/bin/env node
/* R-758: whole MIT sindresorhus/trim-left 2.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/trim-left.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/trim-left/index.js")).href)).default;
const { trimLeft } = adapter;

const PIN = "9f6174b5d53886aeb4e49bb22d9a3293afff1998";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.js": "a7b9b3b5c3788194ba87a9be3d7c41ee64b37d828cacff6cacf38c05dccb52f0",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "b08fd186d357f4a40910c0f85dc568c7236ead4f5860d2a23f445717a3e72488",
  "readme.md": "be4f749c35be99ad65fea2e11dd79daa69b31e6f69a82c2e5c8b005092b91fcb"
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

test("R-758 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/trim-left/license"), true);
  assert.equal(sha256(read("vendor/trim-left/license")), LICENSE_SHA);
  assert.match(read("vendor/trim-left/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "trim-left");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/trim-left");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 4235);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/trim-left/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/trim-left/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "trim-left");
  assert.ok(licence);
  assert.equal(licence.name, "trim-left 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/trim-left/blob/9f6174b5d53886aeb4e49bb22d9a3293afff1998/license");
  assert.deepEqual(licence.paths, ["vendor/trim-left/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /trim-left 2\.0\.0/);
  assert.equal(adapter.TRIM_LEFT_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.TRIM_LEFT_PROVENANCE.commit, PIN);
  assert.equal(adapter.TRIM_LEFT_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.TRIM_LEFT_PROVENANCE.nested, {});
  assert.equal(adapter.default, trimLeft);
  assert.equal(trimLeft, raw);
});

test("R-758 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/trim-left/package.json"));
  assert.equal(upstream.name, "trim-left");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-758 adapter: fixed spaces, tabs, newlines, NBSP, BOM, all-whitespace, empty and error strings", async () => {
  await (function fixedTrimLeft() {
    assert.equal(trimLeft("  abc  "), "abc  ");
    assert.equal(trimLeft("\t\n abc"), "abc");
    assert.equal(trimLeft("   "), "");
    assert.equal(trimLeft(""), "");
    assert.equal(trimLeft("\uFEFFabc"), "abc");
    assert.equal(trimLeft("\u00A0abc\u00A0"), "abc\u00A0");
    assert.equal(trimLeft("abc"), "abc");
    assert.throws(() => trimLeft(null), TypeError);
  })();
});

test("R-758 property: 400 seeded strings match raw vendor and explicit leading-match model", async () => {
  await (function propertyTrimLeft() {
    function model(string) {
      return string.replace(/^[\s\uFEFF\u00A0]+/, "");
    }
    const random = seeded(758);
    const chars = ["a", "b", "C", "0", " ", "\t", "\n", "\r", "\u00A0", "\uFEFF"];
    for (let i = 0; i < 400; i += 1) {
      const length = Math.floor(random() * 16);
      let string = "";
      for (let j = 0; j < length; j += 1) string += chars[Math.floor(random() * chars.length)];
      const expected = model(string);
      const actual = trimLeft(string);
      assert.equal(actual, raw(string), "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
      assert.equal(actual.length <= string.length, true, "length " + i);
      assert.equal(string.endsWith(actual), true, "suffix " + i);
    }
  })();
});

test("R-758 call-site evaluation: no production trim-left adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/trim-left.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/trim-left|src\/trim-left\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-trim-left.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-trim-left.md"), /nothing can\s+be safely halved/);
});

test("R-758 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/trim-left/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/trim-left.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/trim-left/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-trim-left.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-trim-left.md"), /No browser\s+run was made/);
});

test("R-758 embedded mirror: adapter and vendor leading whitespace removal outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-trim-left-embedded-"));
  try {
    const manifest = build({ out, revision: "r758-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/trim-left.js",
      "vendor/trim-left/index.js",
      "vendor/trim-left/package.json",
      "vendor/trim-left/license",
      "vendor/trim-left/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/trim-left.js")).href);
      await (function embeddedTrimLeft(embedded) {
    assert.equal(embedded.trimLeft("  abc  "), "abc  ");
    assert.equal(embedded.trimLeft("\u00A0abc"), "abc");
    assert.equal(embedded.trimLeft("   "), "");
    assert.equal(embedded.default, embedded.trimLeft);
    assert.equal(embedded.TRIM_LEFT_PROVENANCE.version, "2.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
