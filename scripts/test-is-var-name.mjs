#!/usr/bin/env node
/* R-711: whole ISC shinnn/is-var-name 2.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-var-name.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-var-name/index.js")).href);
const rawEsm = await import(pathToFileURL(join(ROOT, "vendor/is-var-name/index.mjs")).href);
const { isVarName } = adapter;

const PIN = "f84d226305ae3c0653b7d6b78b7059ccc901cb46";
const LICENSE_SHA = "cf6736fe27dabec2eb1d2abfe94c30fbf56e8a590af74ba3c352b94bdeb0ae83";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "f50cbbca0e6eefb9fd368d728c2b2b322fd61e77e4ce3e26d55cc23a13fe3699",
  "index.js": "818eb65ffd2b20a6e7d83f52ac380eef078e865fc2f611fdd688590b71ea7d1b",
  "index.mjs": "67c37c0f199167c6b59eefe88f38e6bcab991e84de88d59a23c7895f4450dff7",
  "package.json": "d7b03fa099837c3d7ddeacc5f1f98f312e5497773820b0792560d6315d060884",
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
  if (typeof value !== "string") return false;
  if (value.trim() !== value) return false;
  try {
    new Function(value, "var " + value);
    return true;
  } catch {
    return false;
  }
}

test("R-711 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-var-name/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-var-name/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-var-name/LICENSE"), /Permission to use, copy, modify/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-var-name");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/shinnn/is-var-name");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 83794);
  for (const expected of ["index.js", "index.mjs", "package.json", "README.md", "LICENSE", "package-lock.json", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-var-name/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-var-name/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-var-name");
  assert.ok(licence);
  assert.equal(licence.name, "is-var-name 2.0.0");
  assert.equal(licence.licence, "ISC");
  assert.equal(licence.licenceUrl, `https://github.com/shinnn/is-var-name/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-var-name/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-var-name 2\.0\.0/);
  assert.equal(adapter.IS_VAR_NAME_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.IS_VAR_NAME_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_VAR_NAME_PROVENANCE.licence, "ISC");
  assert.deepEqual(adapter.IS_VAR_NAME_PROVENANCE.nested, {});
  assert.equal(adapter.default, isVarName);
  assert.equal(isVarName, raw.default);
});

test("R-711 upstream pin: ISC licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-var-name/package.json"));
  assert.equal(upstream.name, "is-var-name");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "ISC");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build", "prebuild", "pretest", "test"]);
});

test("R-711 adapter: fixed names, whitespace rejection and non-string rejection", () => {
  for (const value of ["a", "foo", "_x", "$x", "a1", "foo_bar", "a,b", "a=1", "é"]) {
    assert.equal(isVarName(value), true, value);
  }
  for (const value of ["1a", "if", "var", "class", "a b", "a-b", "a.b", " a", "a ", "", 1, null, undefined, true, {}, [], () => {}, Symbol("x")]) {
    assert.equal(isVarName(value), false, Object.prototype.toString.call(value));
  }
});

test("R-711 property: 400 seeded values match raw CJS/ESM vendor and explicit parse predicate", () => {
  const random = seeded(711);
  const values = [
    "a", "foo", "_x", "$x", "a1", "foo_bar", "a,b", "a=1", "é", "1a", "if", "var", "class",
    "a b", "a-b", "a.b", " a", "a ", "", "let", "yield", "arguments", "eval",
    1, 0, null, undefined, true, false, {}, [], () => {}, Symbol("x"),
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const actual = isVarName(value);
    assert.equal(actual, raw.default(value), `raw cjs parity ${i}`);
    assert.equal(actual, rawEsm.default(value), `raw esm parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isVarName(value), actual, `repeatable result ${i}`);
  }
});

test("R-711 call-site evaluation: no production is-var-name adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-var-name.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-var-name|src\/is-var-name\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-var-name.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-var-name.md"), /nothing can\s+be safely halved/);
});

test("R-711 browser-safe ESM boundary: adapter and both vendor entries use no Node API, no browser run claimed", () => {
  const vendorCjs = read("vendor/is-var-name/index.js");
  const vendorEsm = read("vendor/is-var-name/index.mjs");
  assert.match(vendorCjs, /module\.exports = isVarName/);
  assert.match(vendorEsm, /export default function isVarName/);
  for (const vendor of [vendorCjs, vendorEsm]) {
    assert.doesNotMatch(vendor, /(?:require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  }
  const adapterText = read("packages/avante-engine-sdk/src/is-var-name.js");
  assert.match(adapterText, /vendor\/is-var-name\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-var-name.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-var-name.md"), /No browser\s+run was made/);
});

test("R-711 embedded mirror: adapter and vendor CJS check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-var-name-embedded-"));
  try {
    const manifest = build({ out, revision: "r711-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-var-name.js", "vendor/is-var-name/index.js",
      "vendor/is-var-name/package.json", "vendor/is-var-name/LICENSE",
      "vendor/is-var-name/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-var-name.js")).href);
      assert.equal(embedded.isVarName("a"), true);
      assert.equal(embedded.default("a "), false);
      assert.equal(embedded.IS_VAR_NAME_PROVENANCE.version, "2.0.0");
      assert.equal(embedded.default, embedded.isVarName);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
