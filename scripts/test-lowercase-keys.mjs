#!/usr/bin/env node
/* R-660: whole MIT sindresorhus/lowercase-keys v4.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/lowercase-keys.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/lowercase-keys/index.js")).href);
const { lowercaseKeys } = adapter;

const PIN = "ad1f8f14777d2f27d516005d62f88e918eb656e5";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "8aba76b8347f7db0555a38d3c401750e76d94ad120462eb3c140ef43e0b19ce6",
  "index.js": "00b39354af334cf1a8d00257cc000f0378c050313d70eb44944d18bde6e54c68",
  "license": LICENSE_SHA,
  "package.json": "60034a6df2d95932d1ae1bfec2b8f52a43e97ea14c0caa0dcd048d970603eb4c",
  "readme.md": "5d8c8a64618aa1bd701b04d13f85e74d44c9c0a756725e2894e98f29fcf555c2",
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

function randomKey(random, alphabet) {
  const length = 1 + Math.floor(random() * 5);
  return Array.from({ length }, () => alphabet[Math.floor(random() * alphabet.length)]).join("");
}

test("R-660 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/lowercase-keys/license"), true);
  assert.equal(sha256(read("vendor/lowercase-keys/license")), LICENSE_SHA);
  assert.match(read("vendor/lowercase-keys/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "lowercase-keys");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/lowercase-keys");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 9750);
  for (const expected of [
    "index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", "readme.md",
    ".github/workflows/main.yml", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/lowercase-keys/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/lowercase-keys/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "lowercase-keys");
  assert.ok(licence);
  assert.equal(licence.name, "lowercase-keys 4.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/lowercase-keys/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/lowercase-keys/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /lowercase-keys 4\.0\.1/);
  assert.equal(adapter.LOWERCASE_KEYS_PROVENANCE.version, "4.0.1");
  assert.equal(adapter.LOWERCASE_KEYS_PROVENANCE.commit, PIN);
  assert.equal(adapter.LOWERCASE_KEYS_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.LOWERCASE_KEYS_PROVENANCE.nested, {});
  assert.equal(adapter.default, lowercaseKeys);
  assert.equal(lowercaseKeys, raw.default);
});

test("R-660 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/lowercase-keys/package.json"));
  assert.equal(upstream.name, "lowercase-keys");
  assert.equal(upstream.version, "4.0.1");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.deepEqual(upstream.exports, { types: "./index.d.ts", default: "./index.js" });
  assert.equal(upstream.sideEffects, false);
  assert.deepEqual(upstream.files, ["index.js", "index.d.ts"]);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}), ["test"]);
});

test("R-660 adapter: fixed lowercase, conflict, ordering, error and prototype cases", () => {
  assert.deepEqual(lowercaseKeys({}), {});
  assert.deepEqual(lowercaseKeys({ Foo: 1, BAR: 2, mixedCase: 3 }), { foo: 1, bar: 2, mixedcase: 3 });
  assert.deepEqual(lowercaseKeys({ A: 1, a: 2 }), { a: 2 });
  assert.deepEqual(lowercaseKeys({ a: 1, A: 2 }), { a: 2 });
  const calls = [];
  assert.deepEqual(lowercaseKeys({ a: 1, A: 2, B: 3 }, {
    onConflict(info) {
      calls.push(info);
      return info.existingValue;
    },
  }), { a: 1, b: 3 });
  assert.deepEqual(calls, [{ key: "a", newValue: 2, existingValue: 1 }]);
  assert.deepEqual(lowercaseKeys({ a: 1, A: 2 }, { onConflict: ({ newValue }) => newValue + 10 }), { a: 12 });
  assert.deepEqual(lowercaseKeys({ a: 1, A: 2 }, { onConflict: () => undefined }), { a: undefined });
  assert.deepEqual(lowercaseKeys({ "É": "e", "I": 2 }), { "é": "e", i: 2 });
  const nested = { keep: 1 };
  assert.equal(lowercaseKeys({ KEY: nested }).key, nested);
  const sparse = { a: 1 };
  Object.defineProperty(sparse, "HIDDEN", { value: 2, enumerable: false });
  sparse[Symbol("S")] = 3;
  assert.deepEqual(lowercaseKeys(sparse), { a: 1 });
  const protoInput = JSON.parse('{"__PROTO__":{"polluted":true}}');
  const protoResult = lowercaseKeys(protoInput);
  assert.equal(Object.getPrototypeOf(protoResult), Object.prototype);
  assert.equal(Object.hasOwn(protoResult, "__proto__"), true);
  assert.deepEqual(protoResult["__proto__"], { polluted: true });
  assert.equal(({}).polluted, undefined);
  assert.deepEqual(lowercaseKeys(["X", "Y"]), { 0: "X", 1: "Y" });
  for (const bad of [null, undefined, 1, "x", true, () => {}]) assert.throws(() => lowercaseKeys(bad), TypeError);
});

test("R-660 property: 400 seeded objects match raw vendor and key/conflict invariants", () => {
  const random = seeded(660);
  const alphabet = ["a", "A", "b", "B", "é", "É", "i", "I", "_", "0"];
  for (let i = 0; i < 400; i += 1) {
    const input = {};
    const count = Math.floor(random() * 7);
    for (let j = 0; j < count; j += 1) {
      input[randomKey(random, alphabet)] = Math.floor(random() * 1000);
    }
    const mode = Math.floor(random() * 3);
    let conflicts = 0;
    const makeOptions = (counter) => mode === 0 ? undefined : {
      onConflict(info) {
        counter.count += 1;
        if (counter.primary) conflicts += 1;
        assert.equal(typeof info.key, "string", `conflict key type ${i}`);
        assert.equal(info.key, info.key.toLowerCase(), `conflict key lowercase ${i}`);
        assert.equal(Object.keys(input).some((k) => k.toLowerCase() === info.key), true, `conflict key origin ${i}`);
        return mode === 1 ? info.existingValue : info.newValue;
      },
    };
    const options = makeOptions({ count: 0, primary: true });
    const actual = lowercaseKeys(input, options);
    const expected = raw.default(input, makeOptions({ count: 0, primary: false }));
    assert.deepEqual(actual, expected, `raw parity ${i}`);
    assert.deepEqual(Object.keys(actual), Object.keys(expected), `key order ${i}`);
    for (const key of Object.keys(actual)) {
      assert.equal(key, key.toLowerCase(), `lowercase key ${i}`);
      assert.equal(Object.keys(input).some((k) => k.toLowerCase() === key), true, `key origin ${i}`);
    }
    const uniqueLower = new Set(Object.keys(input).map((k) => k.toLowerCase()));
    assert.equal(Object.keys(actual).length, uniqueLower.size, `unique keys ${i}`);
    const expectedConflicts = Object.keys(input).length - uniqueLower.size;
    if (mode !== 0) assert.equal(conflicts, expectedConflicts, `conflict callback count ${i}`);
    if (!options) {
      const last = {};
      for (const [key, value] of Object.entries(input)) last[key.toLowerCase()] = value;
      for (const [key, value] of Object.entries(last)) assert.equal(actual[key], value, `last wins ${i}`);
    }
    assert.equal(Object.getPrototypeOf(actual), Object.prototype, `plain prototype ${i}`);
  }
});

test("R-660 call-site evaluation: no production lowercase-keys adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/lowercase-keys.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/lowercase-keys|src\/lowercase-keys\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-lowercase-keys.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-lowercase-keys.md"), /nothing can\s+be safely halved/);
});

test("R-660 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/lowercase-keys/index.js");
  assert.match(vendor, /export default function lowercaseKeys/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/lowercase-keys.js");
  assert.match(adapterText, /vendor\/lowercase-keys\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("vendor/lowercase-keys/package.json"), /"type": "module"/);
  assert.match(read("docs/absorb-lowercase-keys.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-lowercase-keys.md"), /No browser\s+run was made/);
});

test("R-660 embedded mirror: adapter and vendor ESM lowercase keys outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-lowercase-keys-embedded-"));
  try {
    const manifest = build({ out, revision: "r660-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/lowercase-keys.js", "vendor/lowercase-keys/index.js", "vendor/lowercase-keys/package.json",
      "vendor/lowercase-keys/license", "vendor/lowercase-keys/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/lowercase-keys.js")).href);
      assert.deepEqual(embedded.lowercaseKeys({ Foo: 1, BAR: 2 }), { foo: 1, bar: 2 });
      assert.deepEqual(embedded.lowercaseKeys({ A: 1, a: 2 }, { onConflict: ({ existingValue }) => existingValue }), { a: 1 });
      assert.equal(embedded.LOWERCASE_KEYS_PROVENANCE.version, "4.0.1");
      assert.equal(embedded.default, embedded.lowercaseKeys);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
