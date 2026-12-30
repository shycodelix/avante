#!/usr/bin/env node
/* R-673: whole MIT jonschlinkert/is-primitive 3.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-primitive.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-primitive/index.js")).href);
const { isPrimitive } = adapter;

const PIN = "b22c524da5cbac075f14145780ec4b3637afd7dc";
const LICENSE_SHA = "35bdd8a44339719441900fb50fbefc5e2dca1ca662cbaed7a687de842c8b70f2";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "9126dc03409fe5917875dcd6c7ad261ea290e7a632f781d09b12c32f4ec815ed",
  "index.js": "42ec208ad01bce89d35d3445745be9f485a1fa85d199c2eb13e50ce8c40006e4",
  "package.json": "ab634f88b258231648da09967fdeb31ab493391e41d2426a3e8ee3db174ddba9",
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

function randomValue(random) {
  const leaf = [
    undefined, null, true, false, 0, 1, -1, NaN, Infinity, 1n, 0n, Symbol("x"), "", "text",
  ];
  const mode = Math.floor(random() * 17);
  if (mode < 12) return leaf[mode];
  if (mode === 12) return { value: 1 };
  if (mode === 13) return [1, 2, 3];
  if (mode === 14) return new Date(0);
  if (mode === 15) return () => 1;
  if (mode === 16) return Object(1);
  return Object.create(null);
}

function expectedPrimitive(value) {
  return value == null || (typeof value !== "object" && typeof value !== "function");
}

test("R-673 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-primitive/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-primitive/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-primitive/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-primitive");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/is-primitive");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "3.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 17589);
  for (const expected of [
    "index.js", "package.json", "README.md", "LICENSE", "test.js", "bench.js", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-primitive/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-primitive/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-primitive");
  assert.ok(licence);
  assert.equal(licence.name, "is-primitive 3.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jonschlinkert/is-primitive/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-primitive/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-primitive 3\.0\.1/);
  assert.equal(adapter.IS_PRIMITIVE_PROVENANCE.version, "3.0.1");
  assert.equal(adapter.IS_PRIMITIVE_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_PRIMITIVE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_PRIMITIVE_PROVENANCE.nested, {});
  assert.equal(adapter.default, isPrimitive);
  assert.equal(isPrimitive, raw.default);
});

test("R-673 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-primitive/package.json"));
  assert.equal(upstream.name, "is-primitive");
  assert.equal(upstream.version, "3.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}), ["test"]);
});

test("R-673 adapter: fixed primitives, objects, boxed values and functions", () => {
  for (const value of [
    undefined, null, true, false, 0, -0, 1, NaN, Infinity, -Infinity, 1n, 0n, Symbol("x"), "", "text",
  ]) {
    assert.equal(isPrimitive(value), true, String(value));
  }
  for (const value of [
    {}, [], Object(1), new Number(1), new String("x"), new Boolean(false), new Date(0), /x/,
    Object.create(null), () => 1, function named() {}, class Example {},
  ]) {
    assert.equal(isPrimitive(value), false, Object.prototype.toString.call(value));
  }
});

test("R-673 property: 400 seeded values match raw vendor and preserve the primitive predicate", () => {
  const random = seeded(673);
  for (let i = 0; i < 400; i += 1) {
    const value = randomValue(random);
    const actual = isPrimitive(value);
    const expected = raw.default(value);
    assert.equal(actual, expected, `raw parity ${i} for ${typeof value}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(actual, expectedPrimitive(value), `primitive invariant ${i}`);
    assert.equal(isPrimitive(value), actual, `repeatable result ${i}`);
  }
});

test("R-673 call-site evaluation: no production is-primitive adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-primitive.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-primitive|src\/is-primitive\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-primitive.md"), /0 existing\s+production call sites\s+were changed/);
  assert.match(read("docs/absorb-is-primitive.md"), /nothing can\s+be safely halved/);
});

test("R-673 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-primitive/index.js");
  assert.match(vendor, /module\.exports = function isPrimitive/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-primitive.js");
  assert.match(adapterText, /vendor\/is-primitive\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-primitive.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-primitive.md"), /No browser\s+run was made/);
});

test("R-673 embedded mirror: adapter and vendor CJS check primitives outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-primitive-embedded-"));
  try {
    const manifest = build({ out, revision: "r673-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-primitive.js", "vendor/is-primitive/index.js",
      "vendor/is-primitive/package.json", "vendor/is-primitive/LICENSE",
      "vendor/is-primitive/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-primitive.js")).href);
      assert.equal(embedded.isPrimitive(null), true);
      assert.equal(embedded.default({}), false);
      assert.equal(embedded.IS_PRIMITIVE_PROVENANCE.version, "3.0.1");
      assert.equal(embedded.default, embedded.isPrimitive);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
