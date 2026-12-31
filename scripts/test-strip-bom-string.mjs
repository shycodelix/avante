#!/usr/bin/env node
/* R-759: whole MIT jonschlinkert/strip-bom-string 1.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/strip-bom-string.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/strip-bom-string/index.js")).href)).default;
const { stripBomString } = adapter;

const PIN = "c67b05e878ba2e0c586eb428cb470372ad001a80";
const LICENSE_SHA = "aab63d733edfbb74393d94d75ece4ca89577d9f4a852a4cb18fb25cc8e254209";
const PUBLISHED = {
  "LICENSE": "aab63d733edfbb74393d94d75ece4ca89577d9f4a852a4cb18fb25cc8e254209",
  "README.md": "aa04a94c21c57afe012582e61ec724152a77fc876a896097e235279d2b51142b",
  "index.js": "b330497e7308422a0d2f57ce5a1d72fa1043d0504f069bf73d084fcbbd026603",
  "package.json": "c2934f71a799371c0c9ccf45b083361764a9156a8ec3e5bf294bc49be6928027"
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

test("R-759 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/strip-bom-string/LICENSE"), true);
  assert.equal(sha256(read("vendor/strip-bom-string/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/strip-bom-string/LICENSE"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "strip-bom-string");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/strip-bom-string");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 11233);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/strip-bom-string/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/strip-bom-string/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "strip-bom-string");
  assert.ok(licence);
  assert.equal(licence.name, "strip-bom-string 1.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/jonschlinkert/strip-bom-string/blob/c67b05e878ba2e0c586eb428cb470372ad001a80/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/strip-bom-string/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /strip-bom-string 1\.0\.0/);
  assert.equal(adapter.STRIP_BOM_STRING_PROVENANCE.version, "1.0.0");
  assert.equal(adapter.STRIP_BOM_STRING_PROVENANCE.commit, PIN);
  assert.equal(adapter.STRIP_BOM_STRING_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.STRIP_BOM_STRING_PROVENANCE.nested, {});
  assert.equal(adapter.default, stripBomString);
  assert.equal(stripBomString, raw);
});

test("R-759 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/strip-bom-string/package.json"));
  assert.equal(upstream.name, "strip-bom-string");
  assert.equal(upstream.version, "1.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-759 adapter: fixed single BOM, double BOM, plain strings, empty strings and non-string values", async () => {
  await (function fixedStripBomString() {
    assert.equal(stripBomString("\uFEFFabc"), "abc");
    assert.equal(stripBomString("\uFEFF\uFEFFabc"), "\uFEFFabc");
    assert.equal(stripBomString("abc"), "abc");
    assert.equal(stripBomString(""), "");
    assert.equal(stripBomString("\uFEFF"), "");
    assert.equal(stripBomString(123), 123);
    assert.equal(stripBomString(null), null);
    assert.equal(stripBomString(undefined), undefined);
    const object = { a: 1 };
    assert.equal(stripBomString(object), object);
  })();
});

test("R-759 property: 400 seeded string and value inputs match raw vendor and explicit BOM model", async () => {
  await (function propertyStripBomString() {
    function model(value) {
      if (typeof value === "string" && value.charAt(0) === "\uFEFF") return value.slice(1);
      return value;
    }
    const random = seeded(759);
    const chars = ["a", "b", " ", "\uFEFF", "0"];
    for (let i = 0; i < 400; i += 1) {
      let value;
      if (i % 10 === 9) {
        const kind = Math.floor(random() * 4);
        value = kind === 0 ? null : kind === 1 ? undefined : kind === 2 ? 42 : { id: i };
      } else {
        const length = Math.floor(random() * 12);
        value = "";
        if (i % 2 === 0) value += "\uFEFF";
        for (let j = 0; j < length; j += 1) value += chars[Math.floor(random() * chars.length)];
      }
      const expected = model(value);
      const actual = stripBomString(value);
      assert.equal(actual, raw(value), "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
    }
  })();
});

test("R-759 call-site evaluation: no production strip-bom-string adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/strip-bom-string.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/strip-bom-string|src\/strip-bom-string\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-strip-bom-string.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-strip-bom-string.md"), /nothing can\s+be safely halved/);
});

test("R-759 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/strip-bom-string/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/strip-bom-string.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/strip-bom-string/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-strip-bom-string.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-strip-bom-string.md"), /No browser\s+run was made/);
});

test("R-759 embedded mirror: adapter and vendor byte-order-mark removal outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-strip-bom-string-embedded-"));
  try {
    const manifest = build({ out, revision: "r759-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/strip-bom-string.js",
      "vendor/strip-bom-string/index.js",
      "vendor/strip-bom-string/package.json",
      "vendor/strip-bom-string/LICENSE",
      "vendor/strip-bom-string/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/strip-bom-string.js")).href);
      await (function embeddedStripBomString(embedded) {
    assert.equal(embedded.stripBomString("\uFEFFabc"), "abc");
    assert.equal(embedded.stripBomString("\uFEFF\uFEFFabc"), "\uFEFFabc");
    assert.equal(embedded.stripBomString(123), 123);
    assert.equal(embedded.default, embedded.stripBomString);
    assert.equal(embedded.STRIP_BOM_STRING_PROVENANCE.version, "1.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
