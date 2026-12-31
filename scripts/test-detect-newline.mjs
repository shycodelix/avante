#!/usr/bin/env node
/* R-756: whole MIT sindresorhus/detect-newline 4.0.1 vendor tree,
   separate browser-safe ESM adapter, call-site evaluation, seeded invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { detectNewline as rawDetectNewline, detectNewlineGraceful as rawDetectNewlineGraceful } from "../vendor/detect-newline/index.js";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/detect-newline.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/detect-newline/index.js")).href)).default;
const { detectNewline } = adapter;

const PIN = "78057f25d73b201958ef7415ecde5d1ab662f2f2";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "92ac6eb42672017a4ff88b26cb65f380d18448dd39d085de04d6488b56b4409e",
  "index.js": "c2a8777c8f0d4e019ad88f67c4a162e00a413e274d61d8bd6104955d038cdde5",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "e65500eebd452513a0f9f078820fd42259566c26ed6bda4ed43d543b7fe4126f",
  "readme.md": "590a68fc67b9f59e476ef2042bf7eed424dfbf751a218633a7e13a1ea5a836a6"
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

test("R-756 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/detect-newline/license"), true);
  assert.equal(sha256(read("vendor/detect-newline/license")), LICENSE_SHA);
  assert.match(read("vendor/detect-newline/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "detect-newline");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/detect-newline");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 6797);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/detect-newline/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/detect-newline/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "detect-newline");
  assert.ok(licence);
  assert.equal(licence.name, "detect-newline 4.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/detect-newline/blob/78057f25d73b201958ef7415ecde5d1ab662f2f2/license");
  assert.deepEqual(licence.paths, ["vendor/detect-newline/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /detect-newline 4\.0\.1/);
  assert.equal(adapter.DETECT_NEWLINE_PROVENANCE.version, "4.0.1");
  assert.equal(adapter.DETECT_NEWLINE_PROVENANCE.commit, PIN);
  assert.equal(adapter.DETECT_NEWLINE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.DETECT_NEWLINE_PROVENANCE.nested, {});
  assert.equal(adapter.default, detectNewline);
  assert.equal(detectNewline, rawDetectNewline);
  assert.equal(adapter.detectNewlineGraceful, rawDetectNewlineGraceful);
});

test("R-756 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/detect-newline/package.json"));
  assert.equal(upstream.name, "detect-newline");
  assert.equal(upstream.version, "4.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-756 adapter: fixed LF, CRLF, mixed, ties, lone CR, missing newlines, graceful fallback and errors", async () => {
  await (function fixedDetectNewline() {
    assert.equal(detectNewline("abc\n"), "\n");
    assert.equal(detectNewline("abc\r\n"), "\r\n");
    assert.equal(detectNewline("a\r\nb\nc"), "\n");
    assert.equal(detectNewline("a\r\nb\r\nc"), "\r\n");
    assert.equal(detectNewline("abc"), undefined);
    assert.equal(detectNewline(""), undefined);
    assert.equal(detectNewline("a\rb\r"), undefined);
    assert.throws(() => detectNewline(null), TypeError);
    assert.throws(() => detectNewline(123), TypeError);
    assert.equal(adapter.detectNewlineGraceful("abc\r\n"), "\r\n");
    assert.equal(adapter.detectNewlineGraceful("abc"), "\n");
    assert.equal(adapter.detectNewlineGraceful(null), "\n");
    assert.equal(adapter.detectNewlineGraceful(""), "\n");
    assert.equal(adapter.default, detectNewline);
  })();
});

test("R-756 property: 400 seeded strings match raw vendor and explicit dominant-newline model", async () => {
  await (function propertyDetectNewline() {
    function model(string) {
      const newlines = string.match(/(?:\r?\n)/g) || [];
      if (newlines.length === 0) return undefined;
      const crlf = newlines.filter((newline) => newline === "\r\n").length;
      const lf = newlines.length - crlf;
      return crlf > lf ? "\r\n" : "\n";
    }
    function modelGraceful(string) {
      return (typeof string === "string" && model(string)) || "\n";
    }
    const random = seeded(756);
    const chars = ["a", "b", " ", "\r", "\n"];
    for (let i = 0; i < 400; i += 1) {
      const length = Math.floor(random() * 20);
      let string = "";
      for (let j = 0; j < length; j += 1) string += chars[Math.floor(random() * chars.length)];
      const expected = model(string);
      const actual = detectNewline(string);
      assert.equal(actual, rawDetectNewline(string), "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
      const graceful = adapter.detectNewlineGraceful(string);
      assert.equal(graceful, rawDetectNewlineGraceful(string), "raw graceful " + i);
      assert.equal(graceful, modelGraceful(string), "model graceful " + i);
    }
  })();
});

test("R-756 call-site evaluation: no production detect-newline adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/detect-newline.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/detect-newline|src\/detect-newline\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-detect-newline.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-detect-newline.md"), /nothing can\s+be safely halved/);
});

test("R-756 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/detect-newline/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/detect-newline.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/detect-newline/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-detect-newline.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-detect-newline.md"), /No browser\s+run was made/);
});

test("R-756 embedded mirror: adapter and vendor newline detection outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-detect-newline-embedded-"));
  try {
    const manifest = build({ out, revision: "r756-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/detect-newline.js",
      "vendor/detect-newline/index.js",
      "vendor/detect-newline/package.json",
      "vendor/detect-newline/license",
      "vendor/detect-newline/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/detect-newline.js")).href);
      await (function embeddedDetectNewline(embedded) {
    assert.equal(embedded.detectNewline("a\r\nb\r\n"), "\r\n");
    assert.equal(embedded.detectNewline("abc"), undefined);
    assert.equal(embedded.detectNewlineGraceful("abc"), "\n");
    assert.equal(embedded.default, embedded.detectNewline);
    assert.equal(embedded.DETECT_NEWLINE_PROVENANCE.version, "4.0.1");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
