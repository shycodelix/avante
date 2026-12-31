#!/usr/bin/env node
/* R-719: whole MIT miguelmota/is-numeric 0.0.9 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-numeric.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-numeric/is-numeric.js")).href)).default;
const { isNumeric } = adapter;

const PIN = "0e4d69bd2f1a05d5cfd3d0920be7a370beae6313";
const LICENSE_SHA = "defeef50f92084933084afb33482f105809ed9f282c89bdd0e28022679e2b11d";
const PUBLISHED = {
  "CHANGELOG.md": "cd0b2837cfac7e9f28ca40f24e2c6ed7f8cf9dc51a88ea9399754e32314931eb",
  "LICENSE.md": LICENSE_SHA,
  "README.md": "01da069ca9cdd8a09956b8e4a7fe932f55fac8b0ad84d19b17195372dc75306b",
  "is-numeric.js": "9d895c83632a60059f61197df651b87aeb6701dbbfe6c01b9b97f01255b98b75",
  "package.json": "576342ac75dfdb06902c1eea533838ec33d9620659a738df86f3db5a2fa23b7c",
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

function explicitMatch(value, opts) {
  if (!(opts instanceof Object)) opts = { trim: true };
  if (typeof value === "number" && !isNaN(value)) return true;
  value = (value || "").toString();
  if ("trim" in opts && !opts.trim) return !/\s/.test(value);
  value = value.trim();
  if (!value) return false;
  return !isNaN(value);
}

test("R-719 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-numeric/LICENSE.md"), true);
  assert.equal(sha256(read("vendor/is-numeric/LICENSE.md")), LICENSE_SHA);
  assert.match(read("vendor/is-numeric/LICENSE.md"), /MIT license/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-numeric");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/miguelmota/is-numeric");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "0.0.9");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE.md");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 11927);
  for (const expected of ["is-numeric.js", "package.json", "README.md", "LICENSE.md", "CHANGELOG.md", "package-lock.json", "test/is-numeric.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-numeric/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "is-numeric.js": "0".repeat(64) } } }), [
    "vendor/is-numeric/is-numeric.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-numeric");
  assert.ok(licence);
  assert.equal(licence.name, "is-numeric 0.0.9");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/miguelmota/is-numeric/blob/${PIN}/LICENSE.md`);
  assert.deepEqual(licence.paths, ["vendor/is-numeric/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-numeric 0\.0\.9/);
  assert.equal(adapter.IS_NUMERIC_PROVENANCE.version, "0.0.9");
  assert.equal(adapter.IS_NUMERIC_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_NUMERIC_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_NUMERIC_PROVENANCE.nested, {});
  assert.equal(adapter.default, isNumeric);
  assert.equal(isNumeric, raw);
});

test("R-719 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-numeric/package.json"));
  assert.equal(upstream.name, "is-numeric");
  assert.equal(upstream.version, "0.0.9");
  assert.equal(typeof upstream.license === "string" ? upstream.license : upstream.license?.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-719 adapter: fixed numeric-string kinds, options and rejection", () => {
  for (const value of [1, -1, 0, Infinity, -Infinity, "1", "1.5", " 1 ", [1], new Number(1)]) {
    assert.equal(isNumeric(value), true, JSON.stringify(value));
  }
  for (const value of [NaN, "", " ", "abc", true, false, null, undefined, [], {}, [1, 2], new Number(NaN)]) {
    assert.equal(isNumeric(value), false, JSON.stringify(value));
  }
  assert.equal(isNumeric("1", { trim: false }), true);
  assert.equal(isNumeric(" 1 ", { trim: false }), false);
  assert.equal(isNumeric(" ", { trim: false }), false);
  assert.equal(isNumeric("", { trim: false }), true);
  assert.equal(isNumeric(" 1 ", { trim: true }), true);
  assert.equal(isNumeric(" 1 ", {}), true);
  assert.equal(isNumeric(" 1 ", null), true);
});

test("R-719 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(719);
  const values = [
    1, -1, 0, Infinity, -Infinity, NaN, "1", "1.5", " 1 ", "", " ", "abc", " 1 ",
    true, false, null, undefined, [], [1], [1, 2], {}, /x/, new Number(1), new Number(NaN),
  ];
  const optionValues = [undefined, { trim: true }, { trim: false }, {}, null, "not an object"];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const opts = optionValues[Math.floor(random() * optionValues.length)];
    const optsBefore = opts && typeof opts === "object" ? { ...opts } : opts;
    const actual = isNumeric(value, opts);
    assert.equal(actual, raw(value, opts), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value, opts), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isNumeric(value, opts), actual, `repeatable result ${i}`);
    if (opts && typeof opts === "object") assert.deepEqual(opts, optsBefore, `options not mutated ${i}`);
  }
});

test("R-719 call-site evaluation: no production is-numeric adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-numeric.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-numeric|src\/is-numeric\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-numeric.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-numeric.md"), /nothing can\s+be safely halved/);
});

test("R-719 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-numeric/is-numeric.js");
  assert.match(vendor, /function isNumeric/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-numeric.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/is-numeric\/is-numeric\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-numeric.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-numeric.md"), /No browser\s+run was made/);
});

test("R-719 embedded mirror: adapter and vendor check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-numeric-embedded-"));
  try {
    const manifest = build({ out, revision: "r719-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-numeric.js", "vendor/is-numeric/is-numeric.js",
      "vendor/is-numeric/package.json", "vendor/is-numeric/LICENSE.md",
      "vendor/is-numeric/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-numeric.js")).href);
      assert.equal(embedded.isNumeric("1"), true);
      assert.equal(embedded.default("abc"), false);
      assert.equal(embedded.IS_NUMERIC_PROVENANCE.version, "0.0.9");
      assert.equal(embedded.default, embedded.isNumeric);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
