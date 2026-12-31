#!/usr/bin/env node
/* R-750: whole MIT sindresorhus/to-fast-properties 4.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/to-fast-properties.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/to-fast-properties/index.js")).href)).default;
const { toFastProperties } = adapter;

const PIN = "bec19f4a16261c906a2bc1e87bb8ce64cf77d381";
const LICENSE_SHA = "709d7ac04000a8f8efaabd46f5f43697bbd2d750281fda3fa23ddd8a03705883";
const PUBLISHED = {
  "index.d.ts": "62604b9d6e92419e39557fd2be585162788878d26dc7742fddb23e0af514a062",
  "index.js": "0335604dfc2f6c37685deaa4554fe5890d92c7bf0aa722852c53bc3f91500578",
  "license": "709d7ac04000a8f8efaabd46f5f43697bbd2d750281fda3fa23ddd8a03705883",
  "package.json": "fa384fd3a13707a3ad39161ec9b107fdcadc092ff75ba84486b51df880171c9d",
  "readme.md": "371d6a681149647197dd7e83e44573e99e8a6a9107621826604f727942e3938f"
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

test("R-750 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/to-fast-properties/license"), true);
  assert.equal(sha256(read("vendor/to-fast-properties/license")), LICENSE_SHA);
  assert.match(read("vendor/to-fast-properties/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "to-fast-properties");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/to-fast-properties");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 6117);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/to-fast-properties/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/to-fast-properties/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "to-fast-properties");
  assert.ok(licence);
  assert.equal(licence.name, "to-fast-properties 4.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/to-fast-properties/blob/bec19f4a16261c906a2bc1e87bb8ce64cf77d381/license");
  assert.deepEqual(licence.paths, ["vendor/to-fast-properties/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /to-fast-properties 4\.0\.0/);
  assert.equal(adapter.TO_FAST_PROPERTIES_PROVENANCE.version, "4.0.0");
  assert.equal(adapter.TO_FAST_PROPERTIES_PROVENANCE.commit, PIN);
  assert.equal(adapter.TO_FAST_PROPERTIES_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.TO_FAST_PROPERTIES_PROVENANCE.nested, {});
  assert.equal(adapter.default, toFastProperties);
  assert.equal(toFastProperties, raw);
});

test("R-750 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/to-fast-properties/package.json"));
  assert.equal(upstream.name, "to-fast-properties");
  assert.equal(upstream.version, "4.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-750 adapter: fixed plain objects, arrays, null-prototype objects, property keys and nullish inputs", async () => {
  await (function fixedToFastProperties() {
    assert.equal(typeof toFastProperties, "function");
    const object = { a: 1, b: 2 };
    const result = toFastProperties(object);
    assert.deepEqual(result, { a: 1, b: 2 });
    assert.deepEqual(Object.keys(result), ["a", "b"]);
    assert.equal(Object.hasOwn(result, "a"), true);
    assert.equal(Object.getPrototypeOf(result), Object.prototype);
    const array = [1, 2, 3];
    const arrayResult = toFastProperties(array);
    assert.deepEqual(arrayResult, [1, 2, 3]);
    assert.equal(Array.isArray(arrayResult), true);
    const nullProto = Object.create(null);
    nullProto.x = 7;
    const nullProtoResult = toFastProperties(nullProto);
    assert.equal(nullProtoResult.x, 7);
    assert.equal(Object.getPrototypeOf(nullProtoResult), null);
    const withProperty = toFastProperties({ property: "x", a: 1 });
    assert.equal(withProperty.property, "x");
    assert.equal(withProperty.a, 1);
    assert.deepEqual(Object.keys(toFastProperties({})), []);
    const nullResult = toFastProperties(null);
    assert.deepEqual(Object.keys(nullResult), []);
    assert.equal(Object.getPrototypeOf(nullResult), null);
    const undefinedResult = toFastProperties(undefined);
    assert.deepEqual(Object.keys(undefinedResult), []);
    assert.equal(Object.getPrototypeOf(undefinedResult), null);
  })();
});

test("R-750 property: 400 seeded inputs match raw vendor and explicit property-copy model", async () => {
  await (function propertyToFastProperties() {
    function copyValue(input) {
      if (input == null) return Object.create(null);
      if (Array.isArray(input)) return input.slice();
      const out = Object.getPrototypeOf(input) === null ? Object.create(null) : {};
      for (const key of Object.keys(input)) out[key] = input[key];
      return out;
    }
    const random = seeded(750);
    const keyPool = ["a", "b", "c", "property", "toString", "x", "y", "0"];
    for (let i = 0; i < 400; i += 1) {
      let input;
      const kind = i % 5;
      if (i % 20 === 19) input = null;
      else if (i % 20 === 18) input = undefined;
      else if (kind === 0) {
        input = {};
        const count = 1 + Math.floor(random() * 5);
        for (let j = 0; j < count; j += 1) input[keyPool[Math.floor(random() * keyPool.length)]] = Math.floor(random() * 100);
      } else if (kind === 1) {
        input = Object.create(null);
        const count = 1 + Math.floor(random() * 4);
        for (let j = 0; j < count; j += 1) input[keyPool[Math.floor(random() * keyPool.length)]] = "v" + Math.floor(random() * 20);
      } else if (kind === 2) {
        input = [Math.floor(random() * 20), "x" + (i % 7), null];
      } else if (kind === 3) {
        input = { property: i % 2 === 0 ? "yes" : "", a: Math.floor(random() * 50) };
      } else {
        input = {};
        const count = 1 + Math.floor(random() * 4);
        for (let j = 0; j < count; j += 1) input["k" + Math.floor(random() * 15)] = Math.floor(random() * 1000);
      }
      const expected = copyValue(input);
      const actual = toFastProperties(input);
      assert.deepEqual(actual, expected, "model parity " + i);
      assert.deepEqual(actual, raw(input), "raw parity " + i);
      if (input != null) {
        assert.deepEqual(Object.keys(actual), Object.keys(input), "keys " + i);
        assert.equal(Object.getPrototypeOf(actual), Object.getPrototypeOf(input), "prototype " + i);
      } else {
        assert.equal(Object.getPrototypeOf(actual), null, "nullish prototype " + i);
      }
    }
  })();
});

test("R-750 call-site evaluation: no production to-fast-properties adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/to-fast-properties.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/to-fast-properties|src\/to-fast-properties\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-to-fast-properties.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-to-fast-properties.md"), /nothing can\s+be safely halved/);
});

test("R-750 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/to-fast-properties/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/to-fast-properties.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/to-fast-properties/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-to-fast-properties.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-to-fast-properties.md"), /No browser\s+run was made/);
});

test("R-750 embedded mirror: adapter and vendor V8 fast properties outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-to-fast-properties-embedded-"));
  try {
    const manifest = build({ out, revision: "r750-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/to-fast-properties.js",
      "vendor/to-fast-properties/index.js",
      "vendor/to-fast-properties/package.json",
      "vendor/to-fast-properties/license",
      "vendor/to-fast-properties/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/to-fast-properties.js")).href);
      await (function embeddedToFastProperties(embedded) {
    const object = { a: 1, b: 2 };
    const result = embedded.toFastProperties(object);
    assert.equal(result.a, 1);
    assert.equal(result.b, 2);
    assert.deepEqual(Object.keys(result), ["a", "b"]);
    assert.equal(embedded.default, embedded.toFastProperties);
    assert.equal(embedded.TO_FAST_PROPERTIES_PROVENANCE.version, "4.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
