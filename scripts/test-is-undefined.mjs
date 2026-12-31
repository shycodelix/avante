#!/usr/bin/env node
/* R-761: whole MIT IonicaBizau/is-undefined 1.0.13 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-undefined.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-undefined/lib/index.js")).href)).default;
const { isUndefined } = adapter;

const PIN = "12c6bf0bad59157f87aa0c573b9783e6bde43177";
const LICENSE_SHA = "5ba3ec22a45526d85143fc4de9a1b653c970b3fd472888494847361d11f0b489";
const PUBLISHED = {
  "LICENSE": "5ba3ec22a45526d85143fc4de9a1b653c970b3fd472888494847361d11f0b489",
  "README.md": "f5f9b475b6a48d11991fca05b8f98cc79389238c3735d4f0f30dce42486e8d2b",
  "lib/index.js": "54cc2530d6fc656f99dc6134ec847580791d2c7c0299b3720bf9537e991e4a64",
  "package.json": "02167a5ecd4ee803735d4e60c30941284e2590d565b9470f930052f430aed40b"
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
    const rel = dir + "/" + entry.name;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

test("R-761 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-undefined/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-undefined/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-undefined/LICENSE"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-undefined");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/IonicaBizau/is-undefined");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.13");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 9532);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-undefined/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "lib/index.js": "0".repeat(64) } } }), [
    "vendor/is-undefined/lib/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-undefined");
  assert.ok(licence);
  assert.equal(licence.name, "is-undefined 1.0.13");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/IonicaBizau/is-undefined/blob/12c6bf0bad59157f87aa0c573b9783e6bde43177/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/is-undefined/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-undefined 1\.0\.13/);
  assert.equal(adapter.IS_UNDEFINED_PROVENANCE.version, "1.0.13");
  assert.equal(adapter.IS_UNDEFINED_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_UNDEFINED_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_UNDEFINED_PROVENANCE.nested, {});
  assert.equal(adapter.default, isUndefined);
  assert.equal(isUndefined, raw);
});

test("R-761 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-undefined/package.json"));
  assert.equal(upstream.name, "is-undefined");
  assert.equal(upstream.version, "1.0.13");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-761 adapter: fixed undefined, void, null, falsy primitives, NaN, objects, arrays and functions", async () => {
  await (function fixedIsUndefined() {
    assert.equal(isUndefined(undefined), true);
    assert.equal(isUndefined(void 0), true);
    let unset;
    assert.equal(isUndefined(unset), true);
    assert.equal(isUndefined(null), false);
    assert.equal(isUndefined(0), false);
    assert.equal(isUndefined(false), false);
    assert.equal(isUndefined(""), false);
    assert.equal(isUndefined(NaN), false);
    assert.equal(isUndefined({}), false);
    assert.equal(isUndefined([]), false);
    assert.equal(isUndefined(() => {}), false);
  })();
});

test("R-761 property: 400 seeded values match raw vendor and explicit strict undefined model", async () => {
  await (function propertyIsUndefined() {
    const random = seeded(761);
    for (let i = 0; i < 400; i += 1) {
      let value;
      const kind = i % 10;
      if (kind === 0) value = undefined;
      else if (kind === 1) value = null;
      else if (kind === 2) value = Math.floor(random() * 100) - 50;
      else if (kind === 3) value = "v" + Math.floor(random() * 100);
      else if (kind === 4) value = i % 2 === 0;
      else if (kind === 5) value = NaN;
      else if (kind === 6) value = { id: i };
      else if (kind === 7) value = [i, "x"];
      else if (kind === 8) value = () => i;
      else value = void 0;
      const expected = value === undefined;
      const actual = isUndefined(value);
      assert.equal(actual, raw(value), "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
      assert.equal(typeof actual, "boolean", "boolean " + i);
    }
  })();
});

test("R-761 call-site evaluation: no production is-undefined adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-undefined.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-undefined|src\/is-undefined\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-undefined.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-undefined.md"), /nothing can\s+be safely halved/);
});

test("R-761 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-undefined/lib/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-undefined.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/is-undefined/lib/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-undefined.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-undefined.md"), /No browser\s+run was made/);
});

test("R-761 embedded mirror: adapter and vendor undefined checks outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-undefined-embedded-"));
  try {
    const manifest = build({ out, revision: "r761-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-undefined.js",
      "vendor/is-undefined/lib/index.js",
      "vendor/is-undefined/package.json",
      "vendor/is-undefined/LICENSE",
      "vendor/is-undefined/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-undefined.js")).href);
      await (function embeddedIsUndefined(embedded) {
    assert.equal(embedded.isUndefined(undefined), true);
    assert.equal(embedded.isUndefined(null), false);
    assert.equal(embedded.isUndefined(0), false);
    assert.equal(embedded.isUndefined(""), false);
    assert.equal(embedded.default, embedded.isUndefined);
    assert.equal(embedded.IS_UNDEFINED_PROVENANCE.version, "1.0.13");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
