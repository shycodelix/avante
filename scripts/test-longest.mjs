#!/usr/bin/env node
/* R-678: whole MIT jonschlinkert/longest 2.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/longest.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/longest/index.js")).href);
const { longest } = adapter;

const PIN = "ac972ba4b20a4eb44ef119b8bc88cf20fa1aef22";
const LICENSE_SHA = "f4a48aa8354a257785aa534bab2ac5ff2c2a98cd59cdf4a637bb68ee185683f7";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "acbcba23ea743094ee973a6d72d91ea192678eb62b94b4bc9ab62e27f17ddb82",
  "index.js": "ad164ca8cc4a261cb282fed663afab9be1c5624594e91ebae384803bbfd23956",
  "package.json": "72338d57d9a949c984975229b1fcc5a71488cc49d299c84b181bbf2ba1da8605",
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

function randomItem(random) {
  const mode = Math.floor(random() * 5);
  if (mode === 0) return null;
  if (mode === 1) return undefined;
  if (mode === 2) return Math.floor(random() * 100000);
  const length = Math.floor(random() * 12);
  return "x".repeat(length);
}

function randomArray(random) {
  const length = 1 + Math.floor(random() * 8);
  const first = random() < 0.5 ? "a".repeat(Math.floor(random() * 6)) : Math.floor(random() * 10000);
  const items = [first];
  for (let i = 1; i < length; i += 1) items.push(randomItem(random));
  return items;
}

function measure(value) {
  if (value == null) return null;
  const text = typeof value === "number" ? String(value) : value;
  return typeof text === "string" ? text : null;
}

test("R-678 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/longest/LICENSE"), true);
  assert.equal(sha256(read("vendor/longest/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/longest/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "longest");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/longest");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 12695);
  for (const expected of [
    "index.js", "package.json", "README.md", "LICENSE", "test.js", "bower.json", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/longest/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/longest/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "longest");
  assert.ok(licence);
  assert.equal(licence.name, "longest 2.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jonschlinkert/longest/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/longest/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /longest 2\.0\.1/);
  assert.equal(adapter.LONGEST_PROVENANCE.version, "2.0.1");
  assert.equal(adapter.LONGEST_PROVENANCE.commit, PIN);
  assert.equal(adapter.LONGEST_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.LONGEST_PROVENANCE.nested, {});
  assert.equal(adapter.default, longest);
  assert.equal(longest, raw.default);
});

test("R-678 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/longest/package.json"));
  assert.equal(upstream.name, "longest");
  assert.equal(upstream.version, "2.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}), ["test"]);
});

test("R-678 adapter: fixed arrays, numbers, nulls, ties, empty and non-array errors", () => {
  assert.equal(longest([]), undefined);
  assert.equal(longest(["a", "bbb", "cc"]), "bbb");
  assert.equal(longest(["a", null, "bbb"]), "bbb");
  assert.equal(longest(["", 12345, "abc"]), "12345");
  assert.equal(longest([0, 12, 345]), "345");
  assert.equal(longest([123, 4]), "123");
  assert.equal(longest(["a", "b"]), "a");
  assert.equal(longest(["longer", undefined, "x"]), "longer");
  assert.equal(longest([123, "abcd"]), "abcd");
  for (const bad of ["x", null, undefined, 4, { length: 1 }]) {
    assert.throws(() => longest(bad), (error) => error instanceof TypeError && error.message === "expected an array");
  }
});

test("R-678 property: 400 seeded arrays match raw vendor and preserve longest-item invariants", () => {
  const random = seeded(678);
  for (let i = 0; i < 400; i += 1) {
    const input = randomArray(random);
    const snapshot = [...input];
    const actual = longest(input);
    const expected = raw.default(input);
    assert.equal(actual, expected, `raw parity ${i} for ${JSON.stringify(input)}`);
    assert.equal(typeof actual, "string", `string result ${i}`);
    assert.deepEqual(input, snapshot, `input unchanged ${i}`);
    const measured = input.map(measure);
    const maxLength = Math.max(...measured.map((item) => (item == null ? -1 : item.length)));
    assert.equal(actual.length, maxLength, `maximum length ${i}`);
    assert.equal(measured.includes(actual), true, `result is a measured item ${i}`);
    assert.equal(measured.indexOf(actual), measured.findIndex((item) => item != null && item.length === maxLength), `first tie wins ${i}`);
    assert.equal(longest(input), actual, `repeatable result ${i}`);
  }
});

test("R-678 call-site evaluation: no production longest adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/longest.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/longest|src\/longest\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-longest.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-longest.md"), /nothing can\s+be safely halved/);
});

test("R-678 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/longest/index.js");
  assert.match(vendor, /module\.exports = function/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/longest.js");
  assert.match(adapterText, /vendor\/longest\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-longest.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-longest.md"), /No browser\s+run was made/);
});

test("R-678 embedded mirror: adapter and vendor CJS pick longest outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-longest-embedded-"));
  try {
    const manifest = build({ out, revision: "r678-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/longest.js", "vendor/longest/index.js",
      "vendor/longest/package.json", "vendor/longest/LICENSE",
      "vendor/longest/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/longest.js")).href);
      assert.equal(embedded.longest(["a", "longer", "bb"]), "longer");
      assert.equal(embedded.default([123, 4567]), "4567");
      assert.equal(embedded.LONGEST_PROVENANCE.version, "2.0.1");
      assert.equal(embedded.default, embedded.longest);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
