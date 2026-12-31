#!/usr/bin/env node
/* R-751: whole MIT sindresorhus/has-own-prop 3.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/has-own-prop.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/has-own-prop/index.js")).href)).default;
const { hasOwnProperty } = adapter;

const PIN = "b71c34da65e95fdab6ca1e1d9399fbdd11cc2a63";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "0579e47e51587bfca9d18009ccab4ff853376ce4b92087067b2c2de090c4f26f",
  "index.js": "7a84423a2ea7ae87b07404a8b5e9938c75b0ea35e58ae06b7a70026657c89e1f",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "7df26ad42171b219afe4e2d8f95c800860d8f9272696766bd8d49fcf2c992957",
  "readme.md": "e6c7de278f21d5c4e95cd667ae3e548356a2516d29be3f3adf38787212b9547e"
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

test("R-751 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/has-own-prop/license"), true);
  assert.equal(sha256(read("vendor/has-own-prop/license")), LICENSE_SHA);
  assert.match(read("vendor/has-own-prop/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "has-own-prop");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/has-own-prop");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 4854);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/has-own-prop/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/has-own-prop/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "has-own-prop");
  assert.ok(licence);
  assert.equal(licence.name, "has-own-prop 3.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/has-own-prop/blob/b71c34da65e95fdab6ca1e1d9399fbdd11cc2a63/license");
  assert.deepEqual(licence.paths, ["vendor/has-own-prop/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /has-own-prop 3\.1\.0/);
  assert.equal(adapter.HAS_OWN_PROP_PROVENANCE.version, "3.1.0");
  assert.equal(adapter.HAS_OWN_PROP_PROVENANCE.commit, PIN);
  assert.equal(adapter.HAS_OWN_PROP_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.HAS_OWN_PROP_PROVENANCE.nested, {});
  assert.equal(adapter.default, hasOwnProperty);
  assert.equal(hasOwnProperty, raw);
});

test("R-751 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/has-own-prop/package.json"));
  assert.equal(upstream.name, "has-own-prop");
  assert.equal(upstream.version, "3.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-751 adapter: fixed own keys, inherited keys, null-prototype objects, arrays, strings and errors", async () => {
  await (function fixedHasOwnProperty() {
    assert.equal(hasOwnProperty({ a: 1 }, "a"), true);
    assert.equal(hasOwnProperty({ a: 1 }, "b"), false);
    assert.equal(hasOwnProperty({}, "toString"), false);
    assert.equal(hasOwnProperty({ toString: 1 }, "toString"), true);
    const proto = { a: 1 };
    const child = Object.create(proto);
    child.b = 2;
    assert.equal(hasOwnProperty(child, "a"), false);
    assert.equal(hasOwnProperty(child, "b"), true);
    assert.equal(hasOwnProperty(Object.create(null), "a"), false);
    const nullProto = Object.create(null);
    nullProto.x = 1;
    assert.equal(hasOwnProperty(nullProto, "x"), true);
    assert.equal(hasOwnProperty([1, 2], "0"), true);
    assert.equal(hasOwnProperty([1, 2], "length"), true);
    assert.equal(hasOwnProperty("abc", "0"), true);
    assert.equal(hasOwnProperty("abc", "length"), true);
    assert.equal(hasOwnProperty({ a: undefined }, "a"), true);
    assert.throws(() => hasOwnProperty(null, "a"), TypeError);
    assert.throws(() => hasOwnProperty(undefined, "a"), TypeError);
  })();
});

test("R-751 property: 400 seeded object, array and string probes match raw vendor and explicit model", async () => {
  await (function propertyHasOwnProperty() {
    const random = seeded(751);
    const keys = ["a", "b", "c", "toString", "hasOwnProperty", "0", "1", "length", "x"];
    for (let i = 0; i < 400; i += 1) {
      let target;
      let property = keys[Math.floor(random() * keys.length)];
      const kind = i % 5;
      if (kind === 0) {
        target = {};
        const count = 1 + Math.floor(random() * 4);
        for (let j = 0; j < count; j += 1) target[keys[Math.floor(random() * keys.length)]] = Math.floor(random() * 20);
      } else if (kind === 1) {
        const proto = {};
        proto[keys[Math.floor(random() * keys.length)]] = "p" + Math.floor(random() * 10);
        target = Object.create(proto);
        const count = 1 + Math.floor(random() * 3);
        for (let j = 0; j < count; j += 1) target[keys[Math.floor(random() * keys.length)]] = "o" + Math.floor(random() * 10);
      } else if (kind === 2) {
        target = Object.create(null);
        target[keys[Math.floor(random() * 5)]] = Math.floor(random() * 50);
      } else if (kind === 3) {
        target = [Math.floor(random() * 20), "v" + (i % 7), null];
        property = ["0", "1", "2", "length", "3"][Math.floor(random() * 5)];
      } else {
        target = "abc" + (i % 3);
        property = ["0", "1", "2", "length", "a"][Math.floor(random() * 5)];
      }
      const expected = Object.prototype.hasOwnProperty.call(target, property);
      const actual = hasOwnProperty(target, property);
      assert.equal(actual, raw(target, property), "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
    }
  })();
});

test("R-751 call-site evaluation: no production has-own-prop adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/has-own-prop.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/has-own-prop|src\/has-own-prop\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-has-own-prop.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-has-own-prop.md"), /nothing can\s+be safely halved/);
});

test("R-751 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/has-own-prop/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/has-own-prop.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/has-own-prop/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-has-own-prop.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-has-own-prop.md"), /No browser\s+run was made/);
});

test("R-751 embedded mirror: adapter and vendor own-property checks outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-has-own-prop-embedded-"));
  try {
    const manifest = build({ out, revision: "r751-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/has-own-prop.js",
      "vendor/has-own-prop/index.js",
      "vendor/has-own-prop/package.json",
      "vendor/has-own-prop/license",
      "vendor/has-own-prop/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/has-own-prop.js")).href);
      await (function embeddedHasOwnProperty(embedded) {
    assert.equal(embedded.hasOwnProperty({ a: 1 }, "a"), true);
    assert.equal(embedded.hasOwnProperty({ a: 1 }, "b"), false);
    const nullProto = Object.create(null);
    nullProto.x = 1;
    assert.equal(embedded.hasOwnProperty(nullProto, "x"), true);
    assert.equal(embedded.default, embedded.hasOwnProperty);
    assert.equal(embedded.HAS_OWN_PROP_PROVENANCE.version, "3.1.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
