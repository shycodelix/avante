#!/usr/bin/env node
/* R-635: whole MIT sindresorhus/is-obj v3.0.0 vendor tree,
   separate browser-safe adapter, is-plain-obj separation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-obj.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-obj/index.js")).href);
const plain = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-plain-obj.js")).href);
const isObject = adapter.isObject;

const PIN = "ff6a675e0f51f7e200374b22c3558cb60dbe302a";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "3b757a2d5535de23ad0816f87dc705f5837c63684659db508fc5f61fa9e4d90e",
  "package.json": "f73d7cb329c930224048a897ee29701ad94457764dc9735f2a478c47816bd599",
  "index.js": "60ba05619aa3b81623f2afecfbf3f06dcf9282e13e37dd0a24698ade6b71acc4",
  "index.d.ts": "039e132f194973863aa496270c020e54fca7fd235b22d260f9a17f160fa40e41",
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
    else if (/\.(?:m?js|cjs)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

test("R-635 vendor: whole pinned MIT is-obj repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/is-obj/license"), true);
  assert.equal(sha256(read("vendor/is-obj/license")), LICENSE_SHA);
  assert.match(read("vendor/is-obj/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-obj");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-obj");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 5679);
  for (const expected of ["index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-obj/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/is-obj/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-obj");
  assert.ok(licence);
  assert.equal(licence.name, "is-obj 3.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-obj/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-obj/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-obj 3\.0\.0/);
  assert.equal(adapter.IS_OBJ_PROVENANCE.version, "3.0.0");
  assert.equal(adapter.IS_OBJ_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_OBJ_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_OBJ_PROVENANCE.nested, {});
});

test("R-635 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/is-obj/package.json"));
  assert.equal(upstream.name, "is-obj");
  assert.equal(upstream.version, "3.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports, "./index.js");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-635 adapter: fixed object checks and separation from is-plain-obj", () => {
  assert.equal(isObject({}), true);
  assert.equal(isObject(new Object()), true);
  assert.equal(isObject(new Date()), true);
  assert.equal(isObject(new RegExp()), true);
  assert.equal(isObject(Object.create(null)), true);
  assert.equal(isObject({ foo: true }), true);
  assert.equal(isObject([]), true);
  assert.equal(isObject(["foo", "bar"]), true);
  assert.equal(isObject(() => {}), true);
  assert.equal(isObject(/./), true);
  assert.equal(isObject(new Map()), true);
  assert.equal(isObject(new Set()), true);
  assert.equal(isObject(new Object(0)), true);
  assert.equal(isObject(new Object("foo")), true);
  assert.equal(isObject(new Object(false)), true);
  assert.equal(isObject(null), false);
  assert.equal(isObject(undefined), false);
  assert.equal(isObject(Number.NaN), false);
  assert.equal(isObject(""), false);
  assert.equal(isObject(0), false);
  assert.equal(isObject(false), false);
  assert.equal(isObject(Symbol("x")), false);
  assert.equal(plain.isPlainObject([]), false);
  assert.equal(plain.isPlainObject(() => {}), false);
  assert.equal(plain.isPlainObject({}), true);
  assert.equal(isObject([]) !== plain.isPlainObject([]), true);
  assert.equal(isObject(() => {}) !== plain.isPlainObject(() => {}), true);
  assert.match(read("docs/absorb-is-obj.md"), /stays separate from the existing/);
  assert.match(read("docs/absorb-is-obj.md"), /not\s+merged into one helper/);
});

test("R-635 property: 400 seeded values match raw vendor output and invariants", () => {
  const random = seeded(635);
  const factories = [
    () => null, () => undefined, () => true, () => false, () => 0, () => 1, () => NaN,
    () => "", () => "x", () => Symbol("s"), () => 1n, () => {}, () => [], () => () => {},
    () => new Date(), () => /x/, () => new Map(), () => new Set(), () => Object.create(null),
    () => new Number(1), () => new String("s"), () => new Boolean(false), () => class {},
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = factories[Math.floor(random() * factories.length)]();
    const actual = isObject(value);
    assert.equal(actual, raw.default(value));
    const type = typeof value;
    assert.equal(actual, value !== null && (type === "object" || type === "function"));
    if (actual) assert.equal(value !== null, true);
    if (!actual) assert.ok(value === null || (type !== "object" && type !== "function"));
  }
});

test("R-635 call-site evaluation: production plain-object checks stay on is-plain-obj", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-obj.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-obj\/|src\/is-obj\.js|\bisObject\s*\(/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript uses is-obj");
  assert.match(read("packages/avante-engine-sdk/src/plugin-manifest.js"), /is-plain-obj\.js/);
  assert.match(read("docs/absorb-is-obj.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-obj.md"), /nothing can be\s+safely halved/);
});

test("R-635 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/is-obj.js").replace(/\/\*[\s\S]*?\*\//g, ""), /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  const source = read("vendor/is-obj/index.js");
  assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  assert.match(source, /export default function isObject/);
  assert.match(read("docs/absorb-is-obj.md"), /No\s+browser build or browser run was made here/);
});

test("R-635 embedded mirror: adapter and vendor ESM check values outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-obj-embedded-"));
  try {
    const manifest = build({ out, revision: "r635-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-obj.js", "vendor/is-obj/index.js", "vendor/is-obj/package.json",
      "vendor/is-obj/license", "vendor/is-obj/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-obj.js")).href);
      assert.equal(embedded.isObject({}), true);
      assert.equal(embedded.isObject([]), true);
      assert.equal(embedded.isObject(null), false);
      assert.equal(embedded.IS_OBJ_PROVENANCE.version, "3.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
