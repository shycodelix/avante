#!/usr/bin/env node
/* R-753: whole MIT sindresorhus/trim-right 2.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/trim-right.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/trim-right/index.js")).href)).default;
const { trimRight } = adapter;

const PIN = "73ea799f19070ec45801c6c17f432d1ebf526bad";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.js": "b1ceb7bfd75f20cdbb4bfb8398e2a57f31fdadc8fa1d3e2f08420c950ea4e454",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "09964f810ffdad0ea583a01b8a28baac379c5954d4c06e1a9b7a9900a127ee2a",
  "readme.md": "bbcf6ba11769d413bdf0bf642833c47ad034b624e5be07a97549bb193c6a3fe2"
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

test("R-753 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/trim-right/license"), true);
  assert.equal(sha256(read("vendor/trim-right/license")), LICENSE_SHA);
  assert.match(read("vendor/trim-right/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "trim-right");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/trim-right");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 4969);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/trim-right/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/trim-right/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "trim-right");
  assert.ok(licence);
  assert.equal(licence.name, "trim-right 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/trim-right/blob/73ea799f19070ec45801c6c17f432d1ebf526bad/license");
  assert.deepEqual(licence.paths, ["vendor/trim-right/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /trim-right 2\.0\.0/);
  assert.equal(adapter.TRIM_RIGHT_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.TRIM_RIGHT_PROVENANCE.commit, PIN);
  assert.equal(adapter.TRIM_RIGHT_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.TRIM_RIGHT_PROVENANCE.nested, {});
  assert.equal(adapter.default, trimRight);
  assert.equal(trimRight, raw);
});

test("R-753 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/trim-right/package.json"));
  assert.equal(upstream.name, "trim-right");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-753 adapter: fixed spaces, tabs, newlines, NBSP, BOM, all-whitespace and empty strings", async () => {
  await (function fixedTrimRight() {
    assert.equal(trimRight("  abc  "), "  abc");
    assert.equal(trimRight("abc\t\n\r "), "abc");
    assert.equal(trimRight("   "), "");
    assert.equal(trimRight(""), "");
    assert.equal(trimRight("\uFEFFabc\u00A0"), "\uFEFFabc");
    assert.equal(trimRight("abc\u00A0\uFEFF"), "abc");
    assert.equal(trimRight(" a b "), " a b");
  })();
});

test("R-753 property: 400 seeded strings match raw vendor and explicit trailing-match model", async () => {
  await (function propertyTrimRight() {
    function model(string) {
      let tail = string.length;
      while (tail > 0 && /[\s\uFEFF\u00A0]/.test(string[tail - 1])) tail -= 1;
      return string.slice(0, tail);
    }
    const random = seeded(753);
    const chars = ["a", "b", "C", "0", " ", "\t", "\n", "\r", "\u00A0", "\uFEFF"];
    for (let i = 0; i < 400; i += 1) {
      const length = Math.floor(random() * 16);
      let string = "";
      for (let j = 0; j < length; j += 1) string += chars[Math.floor(random() * chars.length)];
      const expected = model(string);
      const actual = trimRight(string);
      assert.equal(actual, raw(string), "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
      assert.equal(actual.length <= string.length, true, "length " + i);
      if (actual.length > 0) assert.equal(string.startsWith(actual), true, "prefix " + i);
    }
  })();
});

test("R-753 call-site evaluation: no production trim-right adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/trim-right.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/trim-right|src\/trim-right\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-trim-right.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-trim-right.md"), /nothing can\s+be safely halved/);
});

test("R-753 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/trim-right/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/trim-right.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/trim-right/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-trim-right.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-trim-right.md"), /No browser\s+run was made/);
});

test("R-753 embedded mirror: adapter and vendor trailing whitespace removal outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-trim-right-embedded-"));
  try {
    const manifest = build({ out, revision: "r753-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/trim-right.js",
      "vendor/trim-right/index.js",
      "vendor/trim-right/package.json",
      "vendor/trim-right/license",
      "vendor/trim-right/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/trim-right.js")).href);
      await (function embeddedTrimRight(embedded) {
    assert.equal(embedded.trimRight("  abc  "), "  abc");
    assert.equal(embedded.trimRight("abc\u00A0\uFEFF"), "abc");
    assert.equal(embedded.trimRight("   "), "");
    assert.equal(embedded.default, embedded.trimRight);
    assert.equal(embedded.TRIM_RIGHT_PROVENANCE.version, "2.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
