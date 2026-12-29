#!/usr/bin/env node
/* R-639: whole MIT sindresorhus/uint8array-extras v1.6.0 vendor tree,
   separate browser-safe adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/uint8array-extras.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/uint8array-extras/index.js")).href);
const {
  isUint8Array, assertUint8Array, assertUint8ArrayOrArrayBuffer, toUint8Array,
  concatUint8Arrays, areUint8ArraysEqual, compareUint8Arrays, uint8ArrayToString,
  stringToUint8Array, uint8ArrayToBase64, base64ToUint8Array, stringToBase64,
  base64ToString, uint8ArrayToHex, hexToUint8Array, getUintBE, indexOf, includes,
} = adapter;

const PIN = "339e05832ab40e45f505980524f053405276702f";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "e2bf879e02be0fb6c8e7ba45a7114edf73d183c33333972cd27fa6d842902fbc",
  "package.json": "883937367ce5be56870e5bb6b064c55c9ce758af40b7dd884d5a7a3261d93013",
  "index.js": "1b241cb1c4a96ef7fcedd11687db6bf7fbf1cab5029977bd942e9af5c3345f1b",
  "index.d.ts": "65e92c29d02a1e3d3921dfeeaee396dea3f49d96ae353c1aab959a0b0a787fa0",
};
const NAMES = [
  "isUint8Array", "assertUint8Array", "assertUint8ArrayOrArrayBuffer", "toUint8Array",
  "concatUint8Arrays", "areUint8ArraysEqual", "compareUint8Arrays", "uint8ArrayToString",
  "stringToUint8Array", "uint8ArrayToBase64", "base64ToUint8Array", "stringToBase64",
  "base64ToString", "uint8ArrayToHex", "hexToUint8Array", "getUintBE", "indexOf", "includes",
];

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function randomBytes(random, max = 80) {
  const length = Math.floor(random() * (max + 1));
  const out = new Uint8Array(length);
  for (let i = 0; i < length; i += 1) out[i] = Math.floor(random() * 256);
  return out;
}

function randomText(random) {
  const alphabet = ["a", "Z", "0", " ", "\n", "é", "Ā", "文", "🦄", "?"];
  const length = Math.floor(random() * 25);
  let out = "";
  for (let i = 0; i < length; i += 1) out += alphabet[Math.floor(random() * alphabet.length)];
  return out;
}

function walkJs(dir, out = []) {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (/\.(?:m?js|cjs)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

test("R-639 vendor: whole pinned MIT uint8array-extras repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/uint8array-extras/license"), true);
  assert.equal(sha256(read("vendor/uint8array-extras/license")), LICENSE_SHA);
  assert.match(read("vendor/uint8array-extras/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "uint8array-extras");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/uint8array-extras");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "1.6.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 47315);
  for (const expected of ["index.js", "index.d.ts", "test.js", "benchmark.mjs", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/uint8array-extras/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/uint8array-extras/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "uint8array-extras");
  assert.ok(licence);
  assert.equal(licence.name, "uint8array-extras 1.6.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/uint8array-extras/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/uint8array-extras/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /uint8array-extras 1\.6\.0/);
  assert.equal(adapter.UINT8ARRAY_EXTRAS_PROVENANCE.version, "1.6.0");
  assert.equal(adapter.UINT8ARRAY_EXTRAS_PROVENANCE.commit, PIN);
  assert.equal(adapter.UINT8ARRAY_EXTRAS_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.UINT8ARRAY_EXTRAS_PROVENANCE.nested, {});
  for (const name of NAMES) assert.equal(typeof adapter[name], "function", `${name} exported`);
});

test("R-639 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/uint8array-extras/package.json"));
  assert.equal(upstream.name, "uint8array-extras");
  assert.equal(upstream.version, "1.6.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.sideEffects, false);
  assert.deepEqual(upstream.exports, { types: "./index.d.ts", default: "./index.js" });
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-639 adapter: fixed byte, encoding, comparison and search behavior", () => {
  assert.equal(isUint8Array(new Uint8Array()), true);
  assert.equal(isUint8Array(new Uint16Array()), false);
  assert.throws(() => assertUint8Array(1), TypeError);
  assertUint8ArrayOrArrayBuffer(new Uint8Array(0));
  assertUint8ArrayOrArrayBuffer(new ArrayBuffer(0));
  assert.throws(() => assertUint8ArrayOrArrayBuffer(null), TypeError);
  assert.equal(Object.getPrototypeOf(toUint8Array(new Float32Array(1))), Uint8Array.prototype);
  assert.equal(Object.getPrototypeOf(toUint8Array(new ArrayBuffer(1))), Uint8Array.prototype);
  assert.equal(Object.getPrototypeOf(toUint8Array(new DataView(new ArrayBuffer(1)))), Uint8Array.prototype);
  assert.throws(() => toUint8Array(123), TypeError);
  assert.deepEqual(concatUint8Arrays([new Uint8Array([1, 2, 3]), new Uint8Array([4, 5, 6]).buffer, new Uint8Array([7])]), new Uint8Array([1, 2, 3, 4, 5, 6, 7]));
  assert.deepEqual(concatUint8Arrays([]), new Uint8Array(0));
  assert.throws(() => concatUint8Arrays([123]), TypeError);
  assert.equal(areUint8ArraysEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3]).buffer), true);
  assert.equal(areUint8ArraysEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4])), false);
  assert.equal(compareUint8Arrays(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3])), 0);
  assert.equal(compareUint8Arrays(new Uint8Array([1, 2, 3]), new Uint8Array([1, 1, 3])), 1);
  assert.equal(compareUint8Arrays(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3, 4])), -1);
  assert.equal(compareUint8Arrays(new Uint8Array([1, 2, 3, 4]), new Uint8Array([1, 2, 3])), 1);
  assert.deepEqual(stringToUint8Array("Hello"), new Uint8Array([72, 101, 108, 108, 111]));
  assert.equal(uint8ArrayToString(new Uint8Array([72, 101, 108, 108, 111])), "Hello");
  assert.equal(uint8ArrayToString(new Uint8Array([72, 101, 108, 108, 111]).buffer), "Hello");
  assert.equal(uint8ArrayToString(new Uint8Array([207, 240, 232, 226, 229, 242, 44, 32, 236, 232, 240, 33]), "windows-1251"), "Привет, мир!");
  assert.equal(uint8ArrayToBase64(stringToUint8Array("Hello")), "SGVsbG8=");
  assert.deepEqual(base64ToUint8Array("SGVsbG8="), stringToUint8Array("Hello"));
  assert.equal(uint8ArrayToBase64(new Uint8Array([251, 255]).buffer, { urlSafe: true }), "-_8");
  assert.equal(base64ToString("Zm9vYmFy"), "foobar");
  assert.equal(stringToBase64("subjects?_d=1 🦄", { urlSafe: true }), "c3ViamVjdHM_X2Q9MSDwn6aE");
  assert.equal(uint8ArrayToHex(new Uint8Array([0, 15, 16, 255]).buffer), "000f10ff");
  assert.deepEqual(hexToUint8Array("000f10ff"), new Uint8Array([0, 15, 16, 255]));
  assert.throws(() => hexToUint8Array("abc"), /Invalid Hex string length/);
  assert.throws(() => hexToUint8Array("zz"), /Invalid Hex character/);
  assert.equal(getUintBE(new DataView(new Uint8Array([0x12, 0x34, 0x56, 0x78]).buffer)), 0x12345678);
  assert.equal(getUintBE(new DataView(new Uint8Array([1, 2, 3, 4, 5, 6]).buffer)), 0x010203040506);
  const haystack = new Uint8Array([0x12, 0x34, 0x56, 0x78, 0x90, 0xab, 0xcd, 0xef]);
  assert.equal(indexOf(haystack, new Uint8Array([0x56, 0x78])), 2);
  assert.equal(indexOf(haystack.buffer, new Uint8Array([0x56, 0x78])), 2);
  assert.equal(indexOf(haystack, new Uint8Array([])), -1);
  assert.equal(indexOf(new Uint8Array([]), new Uint8Array([1])), -1);
  assert.equal(includes(haystack, new Uint8Array([0x78, 0x90])), true);
  assert.equal(includes(haystack, new Uint8Array([0x90, 0x78])), false);
});

test("R-639 property: 400 seeded inputs match raw vendor and byte/encoding invariants", () => {
  const random = seeded(639);
  for (let i = 0; i < 400; i += 1) {
    const bytes = randomBytes(random);
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    assert.equal(isUint8Array(bytes), true);
    assert.equal(isUint8Array(buffer), false);
    assert.deepEqual(toUint8Array(buffer), bytes);
    assert.equal(areUint8ArraysEqual(bytes, buffer), true);
    assert.equal(compareUint8Arrays(bytes, buffer), 0);

    const split = bytes.length === 0 ? 0 : Math.floor(random() * (bytes.length + 1));
    const chunks = [bytes.subarray(0, split), bytes.subarray(split)];
    assert.deepEqual(concatUint8Arrays(chunks), bytes);
    assert.equal(concatUint8Arrays(chunks).length, bytes.length);

    const hex = uint8ArrayToHex(bytes);
    assert.equal(hex, raw.uint8ArrayToHex(bytes));
    assert.deepEqual(hexToUint8Array(hex), bytes);
    for (const urlSafe of [false, true]) {
      const encoded = uint8ArrayToBase64(bytes, { urlSafe });
      assert.equal(encoded, raw.uint8ArrayToBase64(bytes, { urlSafe }));
      assert.deepEqual(base64ToUint8Array(encoded), bytes);
    }

    const text = randomText(random);
    const textBytes = stringToUint8Array(text);
    assert.equal(uint8ArrayToString(textBytes), text);
    assert.equal(base64ToString(stringToBase64(text)), text);
    assert.equal(base64ToString(stringToBase64(text, { urlSafe: true }), { urlSafe: true }), text);

    const other = randomBytes(random);
    assert.equal(areUint8ArraysEqual(bytes, other), raw.areUint8ArraysEqual(bytes, other));
    assert.equal(areUint8ArraysEqual(bytes, other), bytes.length === other.length && bytes.every((value, index) => value === other[index]));
    assert.equal(compareUint8Arrays(bytes, other), raw.compareUint8Arrays(bytes, other));
    if (!areUint8ArraysEqual(bytes, other)) assert.equal(compareUint8Arrays(bytes, other), -compareUint8Arrays(other, bytes));

    const needle = bytes.length > 1 ? bytes.subarray(Math.floor(random() * (bytes.length - 1)), Math.floor(random() * bytes.length)) : new Uint8Array([]);
    const position = indexOf(bytes, needle);
    assert.equal(position, raw.indexOf(bytes, needle));
    assert.equal(includes(bytes, needle), raw.includes(bytes, needle));
    assert.equal(includes(bytes, needle), position !== -1);
    if (needle.length > 0 && position !== -1) assert.deepEqual(bytes.subarray(position, position + needle.length), needle);
    if (needle.length === 0) assert.equal(position, -1);

    const viewBytes = randomBytes(random, 6);
    if (viewBytes.length > 0) {
      const view = new DataView(viewBytes.buffer, viewBytes.byteOffset, viewBytes.byteLength);
      assert.equal(getUintBE(view), raw.getUintBE(view));
    }
  }
});

test("R-639 call-site evaluation: no production byte-helper adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/uint8array-extras.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/uint8array-extras|src\/uint8array-extras\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-uint8array-extras.md"), /0\s+existing production\s+call sites were changed/);
  assert.match(read("docs/absorb-uint8array-extras.md"), /nothing can be safely\s+halved/);
});

test("R-639 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  for (const rel of ["packages/avante-engine-sdk/src/uint8array-extras.js", "vendor/uint8array-extras/index.js"]) {
    const source = read(rel).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/, rel);
  }
  assert.match(read("vendor/uint8array-extras/index.js"), /export function isUint8Array/);
  assert.match(read("vendor/uint8array-extras/index.js"), /export function includes/);
  assert.match(read("docs/absorb-uint8array-extras.md"), /No browser build or browser run was made here/);
});

test("R-639 embedded mirror: adapter and vendor ESM encode bytes outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-uint8array-extras-embedded-"));
  try {
    const manifest = build({ out, revision: "r639-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/uint8array-extras.js", "vendor/uint8array-extras/index.js", "vendor/uint8array-extras/package.json",
      "vendor/uint8array-extras/license", "vendor/uint8array-extras/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/uint8array-extras.js")).href);
      assert.equal(embedded.uint8ArrayToBase64(embedded.stringToUint8Array("Hello")), "SGVsbG8=");
      assert.deepEqual(embedded.hexToUint8Array("000f10ff"), new Uint8Array([0, 15, 16, 255]));
      assert.equal(embedded.UINT8ARRAY_EXTRAS_PROVENANCE.version, "1.6.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
