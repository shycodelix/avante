#!/usr/bin/env node
/* R-654: whole MIT jonschlinkert/is-plain-object v5.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-plain-object.js")).href);
const rawEsm = await import(pathToFileURL(join(ROOT, "vendor/is-plain-object/dist/is-plain-object.mjs")).href);
const rawCjsModule = await import(pathToFileURL(join(ROOT, "vendor/is-plain-object/dist/is-plain-object.js")).href);
const rawCjs = rawCjsModule.default.isPlainObject;
const { isPlainObject } = adapter;

const PIN = "74620fdf57c9d2809c6b0d112bb12ceaae3d7308";
const LICENSE_SHA = "4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "3a208d33ee1f573845153ac82c1aff1e36d76100e9f3580bcd5b73eea6c331fd",
  "dist/is-plain-object.js": "082f1a1eee67eba44f6413fccdb61c226a35ca32c4e75bb0a5d41ee1dea57b5f",
  "dist/is-plain-object.mjs": "ba930f668f29f986a803ed543170019ea98abbb6819b751eb9c3c97e704c20c9",
  "is-plain-object.d.ts": "73d60e193751a2530e453e1deeb6939e1d185bbca6da682712f1c423fcf1d420",
  "package.json": "0fe1587ff3b255249a880f58ab02fa29ecb384438adac241724ae28c1434a9ff",
};

class Box {}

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
  const kind = Math.floor(random() * 10);
  if (kind === 0) return { value: {}, expected: true };
  if (kind === 1) return { value: Object.create(null), expected: true };
  if (kind === 2) return { value: Object.create({ inherited: true }), expected: true };
  if (kind === 3) return { value: [random() < 0.5, Math.floor(random() * 4)], expected: false };
  if (kind === 4) return { value: null, expected: false };
  if (kind === 5) return { value: undefined, expected: false };
  if (kind === 6) return { value: ["x", Math.floor(random() * 5) - 2, true][Math.floor(random() * 3)], expected: false };
  if (kind === 7) return { value: new Date(0), expected: false };
  if (kind === 8) return { value: new Box(), expected: false };
  return { value: random() < 0.5 ? /a+/g : () => 1, expected: false };
}

test("R-654 vendor pin: whole repo plus published runtime files, licence, registry, notices", () => {
  assert.equal(exists("vendor/is-plain-object/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-plain-object/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-plain-object/LICENSE"), /The MIT License \(MIT\)/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-plain-object");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/is-plain-object");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "5.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 11954);
  for (const expected of [
    "dist/is-plain-object.js", "dist/is-plain-object.mjs", "is-plain-object.js",
    "is-plain-object.d.ts", "test.js", "package.json", "README.md", "SECURITY.md",
    ".github/workflows/ci.yml", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "dist/is-plain-object.mjs": "0".repeat(64) } } }), [
    "vendor/is-plain-object/dist/is-plain-object.mjs changed after it was vendored",
  ]);
  assert.equal(exists("vendor/is-plain-object/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-plain-object");
  assert.ok(licence);
  assert.equal(licence.name, "is-plain-object 5.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jonschlinkert/is-plain-object/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-plain-object/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-plain-object 5\.1\.0/);
  assert.match(entry.note, /published 5\.1\.0 npm tarball/);
  assert.match(read("docs/absorb-is-plain-object.md"), /generated runtime files/);
  assert.equal(adapter.IS_PLAIN_OBJECT_PROVENANCE.version, "5.1.0");
  assert.equal(adapter.IS_PLAIN_OBJECT_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_PLAIN_OBJECT_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_PLAIN_OBJECT_PROVENANCE.nested, {});
  assert.equal(adapter.default, isPlainObject);
  assert.equal(isPlainObject, rawEsm.isPlainObject);
  assert.equal(isPlainObject({}), rawCjs({}));
  assert.equal(isPlainObject([]), rawCjs([]));
});

test("R-654 upstream pin: MIT licence, zero runtime deps/peers/optional, documented prepare hook not run", () => {
  const upstream = JSON.parse(read("vendor/is-plain-object/package.json"));
  assert.equal(upstream.name, "is-plain-object");
  assert.equal(upstream.version, "5.1.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.main, "dist/is-plain-object.js");
  assert.equal(upstream.module, "dist/is-plain-object.mjs");
  assert.equal(upstream.exports["."].import, "./dist/is-plain-object.mjs");
  assert.equal(upstream.exports["."].require, "./dist/is-plain-object.js");
  assert.equal(upstream.type, undefined);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepack", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.equal(upstream.scripts.prepare, "npm run build");
  assert.match(upstream.scripts.build, /rollup/);
  assert.deepEqual(Object.keys(upstream.devDependencies || {}), ["rollup"]);
  assert.match(read("docs/absorb-is-plain-object.md"), /`prepare` script/);
  assert.match(read("docs/absorb-is-plain-object.md"), /No build hook was run/);
});

test("R-654 adapter: fixed plain-object predicate cases", () => {
  const cases = [
    [{}, true], [new Object(), true], [Object.create(null), true],
    [Object.create({}), true], [{ constructor: undefined }, true],
    [{ a: 1, b: [2] }, true],
    [[], false], [[1], false], [null, false], [undefined, false],
    [0, false], [1, false], [NaN, false], ["", false], ["x", false],
    [true, false], [false, false], [1n, false], [Symbol("s"), false],
    [() => 1, false], [function named() {}, false],
    [new Date(0), false], [/x/, false], [new Map(), false], [new Set(), false],
    [new Number(1), false], [new Box(), false], [Object.assign(new Box(), { a: 1 }), false],
  ];
  for (const [value, expected] of cases) {
    assert.equal(isPlainObject(value), expected);
    assert.equal(isPlainObject(value), rawEsm.isPlainObject(value), "raw ESM parity");
    assert.equal(isPlainObject(value), rawCjs(value), "raw CJS parity");
  }
});

test("R-654 property: 400 seeded inputs match raw vendor and per-kind expected result", () => {
  const random = seeded(654);
  for (let i = 0; i < 400; i += 1) {
    const { value, expected } = randomValue(random);
    const actual = isPlainObject(value);
    assert.equal(actual, rawEsm.isPlainObject(value), `raw ESM parity ${i}`);
    assert.equal(actual, rawCjs(value), `raw CJS parity ${i}`);
    assert.equal(actual, expected, `kind expected ${i}`);
    assert.equal(typeof actual, "boolean");
  }
  for (let i = 0; i < 50; i += 1) {
    assert.equal(isPlainObject({ [`k${i}`]: i }), true, "plain object true");
    assert.equal(isPlainObject(Object.create(null)), true, "null prototype true");
    assert.equal(isPlainObject([i]), false, "array false");
    assert.equal(isPlainObject(new Box()), false, "class instance false");
  }
});

test("R-654 call-site evaluation: no production is-plain-object adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-plain-object.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-plain-object|src\/is-plain-object\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-plain-object.md"), /0 existing production call sites\s+were changed/);
  assert.match(read("docs/absorb-is-plain-object.md"), /nothing can be safely halved/);
});

test("R-654 browser-safe ESM boundary: adapter and MJS runtime use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-plain-object/dist/is-plain-object.mjs");
  assert.match(vendor, /export \{ isPlainObject \}/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-plain-object.js");
  assert.match(adapterText, /vendor\/is-plain-object\/dist\/is-plain-object\.mjs/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("vendor/is-plain-object/package.json"), /"import": "\.\/dist\/is-plain-object\.mjs"/);
  assert.doesNotMatch(read("vendor/is-plain-object/package.json"), /"browser"\s*:/);
  assert.match(read("docs/absorb-is-plain-object.md"), /browser-safe ESM adapter/);
  assert.match(read("docs/absorb-is-plain-object.md"), /No browser\s+run was made/);
});

test("R-654 embedded mirror: adapter and vendor ESM check plain objects outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-plain-object-embedded-"));
  try {
    const manifest = build({ out, revision: "r654-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-plain-object.js", "vendor/is-plain-object/dist/is-plain-object.mjs",
      "vendor/is-plain-object/package.json", "vendor/is-plain-object/LICENSE",
      "vendor/is-plain-object/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-plain-object.js")).href);
      for (const [value, expected] of [
        [{}, true], [{ a: 1 }, true], [Object.create(null), true],
        [[], false], [null, false], [1, false], [new Date(0), false], [new Box(), false],
      ]) {
        assert.equal(embedded.isPlainObject(value), expected);
      }
      assert.equal(embedded.IS_PLAIN_OBJECT_PROVENANCE.version, "5.1.0");
      assert.equal(embedded.default, embedded.isPlainObject);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
