#!/usr/bin/env node
/* R-653: whole MIT jonschlinkert/isobject v4.1.1 vendor tree,
   separate Node-only adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/isobject.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/isobject/index.cjs.js")).href);
const { isObject } = adapter;

const PIN = "5095eb3cd1de505ef4ba6924a2d3cef4908902e6";
const LICENSE_SHA = "0ead7e8cd8b0bc66a981ee69acaf1297ffa838cfce1b156a039bb24f997c0a27";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "562a51c00284afac54f136ab94bf0e3f736707e2c6a8d9906cd0d390e7d65785",
  "index.cjs.js": "f155abdee20b2c6f5e8036286b8a27ab3db17279ba3942d8f14ad05bc9d47561",
  "index.d.ts": "6d280ca7f4b91de7d59ef038d626ec1b3eec5cfb690144ae634171f19473f49a",
  "index.js": "bb675c2c98dfc55009fafe3c9518d428374b4d269a92533460020686911c7f5f",
  "package.json": "b53ac8386496d645bfa0e2d0f38c257d113106e316bc6d1b24c4d60dbb964935",
};

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const label = (value) => { try { return String(value); } catch { return Object.prototype.toString.call(value); } };

function walkJs(dir, out = []) {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

function randomValue(random) {
  const kind = Math.floor(random() * 11);
  if (kind === 0) return null;
  if (kind === 1) return undefined;
  if (kind === 2) return random() < 0.5;
  if (kind === 3) return Math.floor(random() * 11) - 5;
  if (kind === 4) return ["", "a", "object"][Math.floor(random() * 3)];
  if (kind === 5) return random() < 0.5 ? 1n : -2n;
  if (kind === 6) return Symbol("s");
  if (kind === 7) return [random() < 0.5, Math.floor(random() * 3)];
  if (kind === 8) return { a: Math.floor(random() * 3), b: "x" };
  if (kind === 9) return random() < 0.5 ? new Date(0) : /a+/g;
  return () => 1;
}

test("R-653 vendor pin: whole repo plus published CJS runtime, licence, registry, notices", () => {
  assert.equal(exists("vendor/isobject/LICENSE"), true);
  assert.equal(sha256(read("vendor/isobject/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/isobject/LICENSE"), /The MIT License \(MIT\)/);
  const entry = readRegistry().repos.find((repo) => repo.name === "isobject");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/isobject");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "4.1.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 9739);
  for (const expected of [
    "index.cjs.js", "index.js", "index.d.ts", "test.js", "package.json", "README.md",
    "SECURITY.md", ".github/workflows/ci.yml", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.cjs.js": "0".repeat(64) } } }), [
    "vendor/isobject/index.cjs.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/isobject/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "isobject");
  assert.ok(licence);
  assert.equal(licence.name, "isobject 4.1.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jonschlinkert/isobject/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/isobject/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /isobject 4\.1\.1/);
  assert.match(entry.note, /published 4\.1\.1 npm tarball/);
  assert.match(read("docs/absorb-isobject.md"), /generated `index\.cjs\.js`/);
  assert.equal(adapter.ISOBJECT_PROVENANCE.version, "4.1.1");
  assert.equal(adapter.ISOBJECT_PROVENANCE.commit, PIN);
  assert.equal(adapter.ISOBJECT_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ISOBJECT_PROVENANCE.nested, {});
  assert.equal(adapter.default, isObject);
  assert.equal(isObject, raw.default);
});

test("R-653 upstream pin: MIT licence, zero runtime deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/isobject/package.json"));
  assert.equal(upstream.name, "isobject");
  assert.equal(upstream.version, "4.1.1");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.main, "index.cjs.js");
  assert.equal(upstream.module, "index.js");
  assert.equal(upstream.type, undefined);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.equal(upstream.scripts.build, "rollup -i index.js -o index.cjs.js -f cjs");
  assert.equal(upstream.scripts.prepublish, "npm run build");
  assert.deepEqual(Object.keys(upstream.devDependencies || {}), ["rollup"]);
});

test("R-653 adapter: fixed object predicate cases", () => {
  class Box {}
  const cases = [
    [{}, true], [{ a: 1 }, true], [new Object(), true], [Object.create(null), true],
    [new Date(0), true], [/a+/g, true], [new Map(), true], [new Set(), true],
    [[], false], [[1], false], [null, false], [undefined, false],
    [0, false], [1, false], [-1, false], [NaN, false],
    ["", false], ["x", false], [true, false], [false, false],
    [1n, false], [Symbol("s"), false], [() => 1, false], [function named() {}, false],
    [new Box(), true],
  ];
  for (const [value, expected] of cases) {
    assert.equal(isObject(value), expected, label(value));
    assert.equal(isObject(value), raw.default(value), `raw parity ${label(value)}`);
  }
});

test("R-653 property: 400 seeded inputs match raw vendor and predicate invariant", () => {
  const random = seeded(653);
  for (let i = 0; i < 400; i += 1) {
    const value = randomValue(random);
    const actual = isObject(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, value != null && typeof value === "object" && Array.isArray(value) === false, `formula invariant ${i}`);
    assert.equal(typeof actual, "boolean");
    if (i % 25 === 0) {
      assert.equal(isObject({ [`k${i}`]: value }), true, "plain object is true");
      assert.equal(isObject([value]), false, "array is false");
      assert.equal(isObject(null), false, "null is false");
      assert.equal(isObject(undefined), false, "undefined is false");
    }
  }
});

test("R-653 call-site evaluation: no production isobject adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/isobject.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/isobject|src\/isobject\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-isobject.md"), /0 existing production call sites\s+were changed/);
  assert.match(read("docs/absorb-isobject.md"), /nothing can be safely halved/);
});

test("R-653 Node-only boundary: vendor main is CommonJS, no browser export, docs claim no browser safety", () => {
  const vendor = read("vendor/isobject/index.cjs.js");
  assert.match(vendor, /module\.exports = isObject/);
  assert.doesNotMatch(vendor, /^\s*export\s/m);
  assert.match(read("vendor/isobject/index.js"), /^\s*export default function isObject/m);
  assert.match(read("vendor/isobject/package.json"), /"main": "index\.cjs\.js"/);
  assert.match(read("vendor/isobject/package.json"), /"module": "index\.js"/);
  assert.doesNotMatch(read("vendor/isobject/package.json"), /"type"\s*:\s*"(?:module|commonjs)"/);
  assert.doesNotMatch(read("vendor/isobject/package.json"), /"browser"\s*:/);
  assert.doesNotMatch(read("vendor/isobject/package.json"), /"exports"\s*:/);
  assert.match(read("packages/avante-engine-sdk/src/isobject.js"), /vendor\/isobject\/index\.cjs\.js/);
  assert.match(read("docs/absorb-isobject.md"), /Node-only/);
  assert.match(read("docs/absorb-isobject.md"), /Browser safety is not\s+claimed/);
});

test("R-653 embedded mirror: adapter and vendor CJS check objects outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-isobject-embedded-"));
  try {
    const manifest = build({ out, revision: "r653-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/isobject.js", "vendor/isobject/index.cjs.js",
      "vendor/isobject/package.json", "vendor/isobject/LICENSE",
      "vendor/isobject/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/isobject.js")).href);
      for (const [value, expected] of [
        [{}, true], [{ a: 1 }, true], [new Date(0), true], [[], false], [null, false],
        [undefined, false], [1, false], ["x", false], [() => 1, false],
      ]) {
        assert.equal(embedded.isObject(value), expected);
      }
      assert.equal(embedded.ISOBJECT_PROVENANCE.version, "4.1.1");
      assert.equal(embedded.default, embedded.isObject);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
