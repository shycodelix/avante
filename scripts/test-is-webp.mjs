#!/usr/bin/env node
/* R-723: whole MIT sindresorhus/is-webp 2.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-webp.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-webp/index.js")).href)).default;
const { isWebp } = adapter;

const PIN = "c5b5eff2b315c9100edec30354af06aee5797e41";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.js": "feabf27b1bd56d863196c204e5ba8eb6f275f5f7cd0ea8b40e2aca9f2f972bad",
  "license": LICENSE_SHA,
  "package.json": "20f3a86886d66b0f2b76ab8c7c604d9a64f689470b671f52c3d9bffc031732c7",
  "readme.md": "dc568381760cf8e97d0546ff832abe80e3a572abda9aff11a9ee316bd7f31451",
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
  if (!buffer || buffer.length < 12) return false;
  return buffer[8] === 87 && buffer[9] === 69 && buffer[10] === 66 && buffer[11] === 80;
}

test("R-723 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-webp/license"), true);
  assert.equal(sha256(read("vendor/is-webp/license")), LICENSE_SHA);
  assert.match(read("vendor/is-webp/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-webp");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-webp");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 64998);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "fixture.webp", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-webp/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-webp/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-webp");
  assert.ok(licence);
  assert.equal(licence.name, "is-webp 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-webp/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-webp/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-webp 2\.0\.0/);
  assert.equal(adapter.IS_WEBP_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.IS_WEBP_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_WEBP_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_WEBP_PROVENANCE.nested, {});
  assert.equal(adapter.default, isWebp);
  assert.equal(isWebp, raw);
});

test("R-723 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-webp/package.json"));
  assert.equal(upstream.name, "is-webp");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-723 adapter: fixed WebP headers and rejection", () => {
  const header = [0, 0, 0, 0, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50];
  for (const value of [header, new Uint8Array(header), [...header, 1, 2], [0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x57, 0x45, 0x42, 0x50]]) {
    assert.equal(isWebp(value), true, JSON.stringify(Array.from(value)));
  }
  for (const value of [header.slice(0, 11), [], new Uint8Array(11), null, undefined, {}, "abcdefghWEBP", [0, 0, 0, 0, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x51], [0, 0, 0, 0, 0, 0, 0, 0, 0x57, 0x45, 0x00, 0x50], 0, 1]) {
    assert.equal(isWebp(value), false, JSON.stringify(value));
  }
});

test("R-723 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(723);
  const header = [0, 0, 0, 0, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50];
  const values = [
    header, new Uint8Array(header), [...header, 1], [0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x57, 0x45, 0x42, 0x50],
    header.slice(0, 11), [], new Uint8Array(11), null, undefined, {}, "abcdefghWEBP",
    [0, 0, 0, 0, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x51], [0, 0, 0, 0, 0, 0, 0, 0, 0x57, 0x45, 0x00, 0x50],
    0, 1, true, false, { length: 12, 8: 0x57, 9: 0x45, 10: 0x42, 11: 0x50 },
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const before = value && (Array.isArray(value) || ArrayBuffer.isView(value)) ? Array.from(value) : value;
    const actual = isWebp(value);
    assert.equal(actual, raw(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isWebp(value), actual, `repeatable result ${i}`);
    const after = value && (Array.isArray(value) || ArrayBuffer.isView(value)) ? Array.from(value) : value;
    assert.deepEqual(after, before, `input not mutated ${i}`);
  }
});

test("R-723 call-site evaluation: no production is-webp adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-webp.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-webp|src\/is-webp\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-webp.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-webp.md"), /nothing can\s+be safely halved/);
});

test("R-723 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-webp/index.js");
  assert.match(vendor, /buffer\[8\] === 87/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-webp.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/is-webp\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-webp.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-webp.md"), /No browser\s+run was made/);
});

test("R-723 embedded mirror: adapter and vendor check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-webp-embedded-"));
  try {
    const manifest = build({ out, revision: "r723-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-webp.js", "vendor/is-webp/index.js",
      "vendor/is-webp/package.json", "vendor/is-webp/license",
      "vendor/is-webp/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-webp.js")).href);
      assert.equal(embedded.isWebp([0, 0, 0, 0, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), true);
      assert.equal(embedded.default([0, 0, 0]), false);
      assert.equal(embedded.IS_WEBP_PROVENANCE.version, "2.0.0");
      assert.equal(embedded.default, embedded.isWebp);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
