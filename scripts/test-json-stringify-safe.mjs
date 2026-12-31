#!/usr/bin/env node
/* R-744: whole ISC isaacs/json-stringify-safe 5.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/json-stringify-safe.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/json-stringify-safe/stringify.js")).href)).default;
const { stringify } = adapter;

const PIN = "3890dceab3ad14f8701e38ca74f38276abc76de5";
const LICENSE_SHA = "4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b";
const PUBLISHED = {
  ".npmignore": "d5cc148e9c2c9304f746b10cec504e3d563f690986e8d0e7a80e3678a95c701e",
  "CHANGELOG.md": "1335afdbf4478a9a55507ef8b3e363278ba4daf8077255def89b70c2dda5fc4d",
  "LICENSE": "4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b",
  "Makefile": "e481a830c3d610798ed39280657719f59057f008b9756431d53b4a227e031edb",
  "README.md": "5155feb3756676087a364203a3a64d6118598f875482732c94077f3b55dd2324",
  "package.json": "6622222846385e97eccb23d565553009037ee5e185392361f9677b58cdf29bf3",
  "stringify.js": "952ffb7fc912b6168d6b9afb92cd12d4a01a4c55fe2eb82a9abce4def0a207c5",
  "test/mocha.opts": "e071fd136e45c3f98746f7c7e535703d28a246159b9582cbdb0ec05df55bce6c",
  "test/stringify_test.js": "54adbef6b39534734933475698a7b914de5d2e8698daecea99875d2343ba8000"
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

test("R-744 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/json-stringify-safe/LICENSE"), true);
  assert.equal(sha256(read("vendor/json-stringify-safe/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/json-stringify-safe/LICENSE"), /The ISC License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "json-stringify-safe");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/isaacs/json-stringify-safe");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "5.0.1");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 13410);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/json-stringify-safe/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "stringify.js": "0".repeat(64) } } }), [
    "vendor/json-stringify-safe/stringify.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "json-stringify-safe");
  assert.ok(licence);
  assert.equal(licence.name, "json-stringify-safe 5.0.1");
  assert.equal(licence.licence, "ISC");
  assert.equal(licence.licenceUrl, "https://github.com/isaacs/json-stringify-safe/blob/3890dceab3ad14f8701e38ca74f38276abc76de5/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/json-stringify-safe/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /json-stringify-safe 5\.0\.1/);
  assert.equal(adapter.JSON_STRINGIFY_SAFE_PROVENANCE.version, "5.0.1");
  assert.equal(adapter.JSON_STRINGIFY_SAFE_PROVENANCE.commit, PIN);
  assert.equal(adapter.JSON_STRINGIFY_SAFE_PROVENANCE.licence, "ISC");
  assert.deepEqual(adapter.JSON_STRINGIFY_SAFE_PROVENANCE.nested, {});
  assert.equal(adapter.default, stringify);
  assert.equal(stringify, raw);
});

test("R-744 upstream pin: ISC licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/json-stringify-safe/package.json"));
  assert.equal(upstream.name, "json-stringify-safe");
  assert.equal(upstream.version, "5.0.1");
  assert.equal(upstream.license, "ISC");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-744 adapter: fixed objects, arrays, replacers, indent, cycles, undefined and BigInt errors", async () => {
  await (function fixedJsonStringifySafe() {
    assert.equal(stringify({ a: 1 }), '{"a":1}');
    assert.equal(stringify({ a: 1 }, null, 2), '{\n  "a": 1\n}');
    assert.equal(stringify({ a: 1, b: 2 }, (key, value) => (key === "b" ? undefined : value)), '{"a":1}');
    assert.equal(stringify({ a: 1 }, (key, value) => (typeof value === "number" ? value + 1 : value)), '{"a":2}');
    assert.equal(stringify(undefined), undefined);
    assert.equal(stringify({ a: undefined }), "{}");
    const cyclic = { name: "root" };
    cyclic.self = cyclic;
    assert.equal(stringify(cyclic), '{"name":"root","self":"[Circular ~]"}');
    assert.equal(stringify(cyclic, null, 2, (key, value) => (value === cyclic ? "[Circular]" : value)), '{\n  "name": "root",\n  "self": "[Circular]"\n}');
    const array = [1];
    array.push(array);
    assert.equal(stringify(array), '[1,"[Circular ~]"]');
    assert.equal(typeof stringify.getSerialize, "function");
    assert.throws(() => stringify({ a: 1n }), TypeError);
  })();
});

test("R-744 property: 400 seeded values match raw vendor and explicit JSON stringify model", async () => {
  await (function propertyJsonStringifySafe() {
    const random = seeded(744);
    for (let i = 0; i < 400; i += 1) {
      const n = Math.floor(random() * 10000);
      const text = "v" + Math.floor(random() * 1000);
      if (i % 4 === 0) {
        const object = { id: n, label: text, list: [n % 7, "x" + (i % 5), null] };
        assert.equal(stringify(object), raw(object), "raw object " + i);
        assert.equal(stringify(object), JSON.stringify(object), "model object " + i);
      } else if (i % 4 === 1) {
        const array = [n, [1, [2]], { ok: true, text }];
        assert.equal(stringify(array), raw(array), "raw array " + i);
        assert.equal(stringify(array), JSON.stringify(array), "model array " + i);
      } else if (i % 4 === 2) {
        const object = { a: n, b: text };
        assert.equal(stringify(object, null, 2), raw(object, null, 2), "raw indent " + i);
        assert.equal(stringify(object, null, 2), JSON.stringify(object, null, 2), "model indent " + i);
      } else {
        const object = { id: n };
        object.self = object;
        const model = JSON.stringify({ id: n, self: "[Circular ~]" });
        assert.equal(stringify(object), raw(object), "raw cycle " + i);
        assert.equal(stringify(object), model, "model cycle " + i);
      }
    }
  })();
});

test("R-744 call-site evaluation: no production json-stringify-safe adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/json-stringify-safe.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/json-stringify-safe|src\/json-stringify-safe\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-json-stringify-safe.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-json-stringify-safe.md"), /nothing can\s+be safely halved/);
});

test("R-744 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/json-stringify-safe/stringify.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/json-stringify-safe.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/json-stringify-safe/stringify.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-json-stringify-safe.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-json-stringify-safe.md"), /No browser\s+run was made/);
});

test("R-744 embedded mirror: adapter and vendor cycle-safe JSON stringify outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-json-stringify-safe-embedded-"));
  try {
    const manifest = build({ out, revision: "r744-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/json-stringify-safe.js",
      "vendor/json-stringify-safe/stringify.js",
      "vendor/json-stringify-safe/package.json",
      "vendor/json-stringify-safe/LICENSE",
      "vendor/json-stringify-safe/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/json-stringify-safe.js")).href);
      await (function embeddedJsonStringifySafe(embedded) {
    assert.equal(embedded.stringify({ a: 1 }), '{"a":1}');
    const cyclic = { id: 1 };
    cyclic.self = cyclic;
    assert.equal(embedded.stringify(cyclic), '{"id":1,"self":"[Circular ~]"}');
    assert.equal(embedded.default, embedded.stringify);
    assert.equal(embedded.JSON_STRINGIFY_SAFE_PROVENANCE.version, "5.0.1");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
