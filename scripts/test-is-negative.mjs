#!/usr/bin/env node
/* R-715: whole MIT kevva/is-negative 2.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-negative.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-negative/index.js")).href)).default;
const { isNegative } = adapter;

const PIN = "54355c870aab5b671fc7abe261d004b326a2592d";
const LICENSE_SHA = "e6fdf7ac2af533b4436d99aa75df32aa78690510f7d68a3e73e8576967298d2f";
const PUBLISHED = {
  "index.js": "fc46897ff49f091279ccbe833fb085956cf552416a84b48f2acdfbc2611cf5a3",
  "license": LICENSE_SHA,
  "package.json": "008a45ded6298c05e7bc3a208395b211b4ec24cdc28db1d018486aec064dd5a1",
  "readme.md": "17e228826a2743a220b92480ea4c43598f72036a444aa32a3967e1fdc9ff96c3",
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

function explicitMatch(value) {
  return Object.prototype.toString.call(value) === "[object Number]" && value < 0;
}

test("R-715 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-negative/license"), true);
  assert.equal(sha256(read("vendor/is-negative/license")), LICENSE_SHA);
  assert.match(read("vendor/is-negative/license"), /The MIT License \(MIT\)/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-negative");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/kevva/is-negative");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 3702);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-negative/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-negative/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-negative");
  assert.ok(licence);
  assert.equal(licence.name, "is-negative 2.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/kevva/is-negative/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-negative/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-negative 2\.1\.0/);
  assert.equal(adapter.IS_NEGATIVE_PROVENANCE.version, "2.1.0");
  assert.equal(adapter.IS_NEGATIVE_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_NEGATIVE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_NEGATIVE_PROVENANCE.nested, {});
  assert.equal(adapter.default, isNegative);
  assert.equal(isNegative, raw);
});

test("R-715 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-negative/package.json"));
  assert.equal(upstream.name, "is-negative");
  assert.equal(upstream.version, "2.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-715 adapter: fixed negative-number kinds and rejection", () => {
  for (const value of [-1, -2, -0.5, -Infinity, new Number(-1), new Number(-2.5)]) {
    assert.equal(isNegative(value), true, Object.prototype.toString.call(value));
  }
  for (const value of [-0, 0, 1, 2, 0.5, Infinity, NaN, new Number(1), new Number(0), "-1", " -1 ", true, false, null, undefined, [], {}, /x/, Symbol("x")]) {
    assert.equal(isNegative(value), false, Object.prototype.toString.call(value));
  }
});

test("R-715 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(715);
  const values = [
    -1, -2, -0.5, -0, 0, 1, 2, 0.5, Infinity, -Infinity, NaN,
    new Number(-1), new Number(1), new Number(0), Number(-7),
    "-1", " -1 ", "1", "abc", "", true, false, null, undefined,
    [], [1], {}, /x/, new Date(0), Symbol("x"), 1n, -1n,
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const before = value;
    const actual = isNegative(value);
    assert.equal(actual, raw(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isNegative(value), actual, `repeatable result ${i}`);
    assert.equal(value, before, `input not mutated ${i}`);
  }
});

test("R-715 call-site evaluation: no production is-negative adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-negative.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-negative|src\/is-negative\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-negative.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-negative.md"), /nothing can\s+be safely halved/);
});

test("R-715 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-negative/index.js");
  assert.match(vendor, /toString\.call\(n\) === '\[object Number\]' && n < 0/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-negative.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/is-negative\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-negative.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-negative.md"), /No browser\s+run was made/);
});

test("R-715 embedded mirror: adapter and vendor check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-negative-embedded-"));
  try {
    const manifest = build({ out, revision: "r715-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-negative.js", "vendor/is-negative/index.js",
      "vendor/is-negative/package.json", "vendor/is-negative/license",
      "vendor/is-negative/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-negative.js")).href);
      assert.equal(embedded.isNegative(-1), true);
      assert.equal(embedded.default(1), false);
      assert.equal(embedded.IS_NEGATIVE_PROVENANCE.version, "2.1.0");
      assert.equal(embedded.default, embedded.isNegative);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
