#!/usr/bin/env node
/* R-732: whole MIT sindresorhus/pify 6.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/pify.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/pify/index.js")).href)).default;
const { pify } = adapter;

const PIN = "749ba6ad3a5bf746dd9a780d914013764515e554";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "a8757ae01907d4323804e116aa9143c1760aa5fdef894f3706de84fda3c16746",
  "index.js": "8f6afb020b2a1b9e96ea8aa5759a18645884a14f81e572ceac7203b04d097679",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "ad8fcc7e0f73327b3d527a9ab4cabd2aac9022d7c873ae92e656974dde1f2b92",
  "readme.md": "530d4065734971a7b552991e48438778fb358e06280f05c6be55d6274e8d798d"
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

test("R-732 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/pify/license"), true);
  assert.equal(sha256(read("vendor/pify/license")), LICENSE_SHA);
  assert.match(read("vendor/pify/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "pify");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/pify");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "6.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 16);
  assert.equal(entry.bytes, 31758);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/pify/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/pify/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "pify");
  assert.ok(licence);
  assert.equal(licence.name, "pify 6.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/pify/blob/749ba6ad3a5bf746dd9a780d914013764515e554/license");
  assert.deepEqual(licence.paths, ["vendor/pify/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /pify 6\.1\.0/);
  assert.equal(adapter.PIFY_PROVENANCE.version, "6.1.0");
  assert.equal(adapter.PIFY_PROVENANCE.commit, PIN);
  assert.equal(adapter.PIFY_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.PIFY_PROVENANCE.nested, {});
  assert.equal(adapter.default, pify);
  assert.equal(pify, raw);
});

test("R-732 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/pify/package.json"));
  assert.equal(upstream.name, "pify");
  assert.equal(upstream.version, "6.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["optimization-test","test"]);
});

test("R-732 adapter: fixed error-first, success, error, multiArgs and object cases", async () => {
  await (async function fixedPify() {
    const twice = pify((value, callback) => callback(null, value * 2));
    assert.equal(await twice(3), 6);
    const error = new Error("boom");
    const failing = pify((callback) => callback(error));
    await assert.rejects(failing(), (caught) => caught === error);
    const multi = pify((value, callback) => callback(null, value, value + 1), { multiArgs: true });
    assert.deepEqual(await multi(4), [4, 5]);
    const plain = pify((value, callback) => callback(value + 1), { errorFirst: false });
    assert.equal(await plain(9), 10);
    const api = pify({
      read(callback) { callback(null, "ok"); },
      readSync() { return "sync"; },
    });
    assert.equal(await api.read(), "ok");
    assert.equal(api.readSync(), "sync");
    const original = { value: 1 };
    const get = pify(function (add, callback) { callback(null, this.value + add); });
    assert.equal(await get.call(original, 2), 3);
    assert.throws(() => pify(null), /Expected .*input.* to be a .*Function.* or .*Object/);
  })();
});

test("R-732 property: 400 seeded callback cases match raw vendor and explicit model", async () => {
  await (async function propertyPify() {
    const random = seeded(732);
    for (let i = 0; i < 400; i += 1) {
      const value = Math.floor(random() * 10000);
      const factor = 2 + (i % 5);
      const adapterResult = await pify((x, callback) => callback(null, x * factor))(value);
      const rawResult = await raw((x, callback) => callback(null, x * factor))(value);
      const modelResult = await Promise.resolve(value * factor);
      assert.equal(adapterResult, rawResult, "raw parity " + i);
      assert.equal(adapterResult, modelResult, "model parity " + i);
      if (i % 2 === 0) {
        const error = new Error("e" + i);
        const caughtAdapter = await pify((callback) => callback(error))().then(() => null, (caught) => caught);
        const caughtRaw = await raw((callback) => callback(error))().then(() => null, (caught) => caught);
        assert.equal(caughtAdapter, error, "error adapter " + i);
        assert.equal(caughtRaw, error, "error raw " + i);
      } else {
        const multiAdapter = await pify((x, callback) => callback(null, x, x + 1), { multiArgs: true })(value);
        const multiRaw = await raw((x, callback) => callback(null, x, x + 1), { multiArgs: true })(value);
        assert.deepEqual(multiAdapter, [value, value + 1], "multi adapter " + i);
        assert.deepEqual(multiAdapter, multiRaw, "multi raw " + i);
      }
    }
  })();
});

test("R-732 call-site evaluation: no production pify adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/pify.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/pify|src\/pify\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-pify.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-pify.md"), /nothing can\s+be safely halved/);
});

test("R-732 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/pify/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/pify.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/pify\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-pify.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-pify.md"), /No browser\s+run was made/);
});

test("R-732 embedded mirror: adapter and vendor promise wrapping outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-pify-embedded-"));
  try {
    const manifest = build({ out, revision: "r732-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/pify.js", "vendor/pify/index.js",
      "vendor/pify/package.json", "vendor/pify/license",
      "vendor/pify/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/pify.js")).href);
      await (async function embeddedPify(embedded) {
    const fn = embedded.pify((value, callback) => callback(null, value + 1));
    assert.equal(await fn(41), 42);
    assert.equal(embedded.default, embedded.pify);
    assert.equal(embedded.PIFY_PROVENANCE.version, "6.1.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
