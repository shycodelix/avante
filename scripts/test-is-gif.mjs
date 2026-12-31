#!/usr/bin/env node
/* R-722: whole MIT sindresorhus/is-gif 4.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-gif.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-gif/index.js")).href)).default;
const { isGif } = adapter;

const PIN = "6996c439a5a0d882b865a57e295585a01e5233e2";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.js": "ce9c0ed5ae5ec00dd273c0af89471ff23320c8868ce14c649b5100ce1e1a8a34",
  "license": LICENSE_SHA,
  "package.json": "1c3b6547967a39857514f1d30de11949c511c6b5e713a86861f1695172740def",
  "readme.md": "a3c352b6d1a1f6d038662c8064b97d49df29950da50eb08ed1fdeb78ad23a82a",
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
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

function explicitMatch(buffer) {
  if (!buffer || buffer.length < 3) return false;
  return buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46;
}

test("R-722 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-gif/license"), true);
  assert.equal(sha256(read("vendor/is-gif/license")), LICENSE_SHA);
  assert.match(read("vendor/is-gif/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-gif");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-gif");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 79554);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "fixture.gif", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-gif/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-gif/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-gif");
  assert.ok(licence);
  assert.equal(licence.name, "is-gif 4.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-gif/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-gif/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-gif 4\.0\.1/);
  assert.equal(adapter.IS_GIF_PROVENANCE.version, "4.0.1");
  assert.equal(adapter.IS_GIF_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_GIF_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_GIF_PROVENANCE.nested, {});
  assert.equal(adapter.default, isGif);
  assert.equal(isGif, raw);
});

test("R-722 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-gif/package.json"));
  assert.equal(upstream.name, "is-gif");
  assert.equal(upstream.version, "4.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-722 adapter: fixed GIF headers and rejection", () => {
  for (const value of [[0x47, 0x49, 0x46], new Uint8Array([0x47, 0x49, 0x46]), [0x47, 0x49, 0x46, 0x38], [0x47, 0x49, 0x46, 0xff]]) {
    assert.equal(isGif(value), true, JSON.stringify(Array.from(value)));
  }
  for (const value of [[0x47, 0x49], [], new Uint8Array([0x47, 0x49]), [0x47, 0x49, 0x00], [0x00, 0x49, 0x46], [0x47, 0x00, 0x46], null, undefined, {}, "abc", 0, 1]) {
    assert.equal(isGif(value), false, JSON.stringify(value));
  }
});

test("R-722 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(722);
  const values = [
    [0x47, 0x49, 0x46], new Uint8Array([0x47, 0x49, 0x46]), [0x47, 0x49, 0x46, 0x38],
    [0x47, 0x49], [], new Uint8Array([0x47, 0x49]), [0x47, 0x49, 0x00],
    [0x00, 0x49, 0x46], [0x47, 0x00, 0x46], [0x47, 0x49, 0x47], "abc", "x",
    null, undefined, 0, 1, true, false, {}, { length: 3, 0: 0x47, 1: 0x49, 2: 0x46 },
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const before = value && (Array.isArray(value) || ArrayBuffer.isView(value)) ? Array.from(value) : value;
    const actual = isGif(value);
    assert.equal(actual, raw(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isGif(value), actual, `repeatable result ${i}`);
    const after = value && (Array.isArray(value) || ArrayBuffer.isView(value)) ? Array.from(value) : value;
    assert.deepEqual(after, before, `input not mutated ${i}`);
  }
});

test("R-722 call-site evaluation: no production is-gif adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-gif.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-gif|src\/is-gif\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-gif.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-gif.md"), /nothing can\s+be safely halved/);
});

test("R-722 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-gif/index.js");
  assert.match(vendor, /buffer\[0\] === 0x47/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-gif.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/is-gif\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-gif.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-gif.md"), /No browser\s+run was made/);
});

test("R-722 embedded mirror: adapter and vendor check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-gif-embedded-"));
  try {
    const manifest = build({ out, revision: "r722-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-gif.js", "vendor/is-gif/index.js",
      "vendor/is-gif/package.json", "vendor/is-gif/license",
      "vendor/is-gif/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-gif.js")).href);
      assert.equal(embedded.isGif([0x47, 0x49, 0x46]), true);
      assert.equal(embedded.default([0x47, 0x49]), false);
      assert.equal(embedded.IS_GIF_PROVENANCE.version, "4.0.1");
      assert.equal(embedded.default, embedded.isGif);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
