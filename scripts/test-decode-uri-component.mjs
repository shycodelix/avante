#!/usr/bin/env node
/* R-670: whole MIT SamVerschueren/decode-uri-component v0.5.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/decode-uri-component.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/decode-uri-component/index.js")).href);
const { decodeUriComponent } = adapter;

const PIN = "58ed85f5adc7cfaee5e49e4d52b067f172d0bcb6";
const LICENSE_SHA = "ed7a9a0f74e43951b2520efe1a4349cb9ed5f3dff0b0f268e2e51a4d38df7ea4";
const PUBLISHED = {
  "index.d.ts": "f7f52a51b25daac3448d6b455a89738dfa1f004eccaca168318834093a315ba2",
  "index.js": "6a86ac891edf15c5efa0841ebb31935e3669d58b98318b57d7b08a4530317cb0",
  "license": LICENSE_SHA,
  "package.json": "8822236f8ec0fc7c8f540812dda32b81797bec92e51bd567fbb196fda04a7f13",
  "readme.md": "4c341a0e19d537e679a680504b1ae1537d3698d81ae64e8c431a84b964d15046",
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

function randomEncoded(random) {
  const pieces = ["%20", "%E4%BD%A0", "%C2", "%G1", "%", "%25", "%2f", "+", "a", "Z", "한", "%FF", "%FE%FF", "%ED%A0%80", "%E4%B8"];
  const length = Math.floor(random() * 7);
  let text = "";
  for (let i = 0; i < length; i += 1) text += pieces[Math.floor(random() * pieces.length)];
  return text;
}

test("R-670 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/decode-uri-component/license"), true);
  assert.equal(sha256(read("vendor/decode-uri-component/license")), LICENSE_SHA);
  assert.match(read("vendor/decode-uri-component/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "decode-uri-component");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/SamVerschueren/decode-uri-component");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "0.5.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 18699);
  for (const expected of [
    "index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", "readme.md",
    ".github/workflows/main.yaml", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/decode-uri-component/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/decode-uri-component/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "decode-uri-component");
  assert.ok(licence);
  assert.equal(licence.name, "decode-uri-component 0.5.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/SamVerschueren/decode-uri-component/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/decode-uri-component/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /decode-uri-component 0\.5\.1/);
  assert.equal(adapter.DECODE_URI_COMPONENT_PROVENANCE.version, "0.5.1");
  assert.equal(adapter.DECODE_URI_COMPONENT_PROVENANCE.commit, PIN);
  assert.equal(adapter.DECODE_URI_COMPONENT_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.DECODE_URI_COMPONENT_PROVENANCE.nested, {});
  assert.equal(adapter.default, decodeUriComponent);
  assert.equal(decodeUriComponent, raw.default);
});

test("R-670 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/decode-uri-component/package.json"));
  assert.equal(upstream.name, "decode-uri-component");
  assert.equal(upstream.version, "0.5.1");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.deepEqual(upstream.exports, { types: "./index.d.ts", default: "./index.js" });
  assert.deepEqual(upstream.files, ["index.js", "index.d.ts"]);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["coveralls", "test"]);
});

test("R-670 adapter: fixed valid, malformed, double-encoded and error cases", () => {
  assert.equal(decodeUriComponent("hello%20world"), "hello world");
  assert.equal(decodeUriComponent("%E4%BD%A0%E5%A5%BD"), "你好");
  assert.equal(decodeUriComponent("a+b"), "a+b");
  assert.equal(decodeUriComponent("100%25"), "100%");
  assert.equal(decodeUriComponent("%"), "%");
  assert.equal(decodeUriComponent("%G1"), "%G1");
  assert.equal(decodeUriComponent("%C2"), "\uFFFD");
  assert.equal(decodeUriComponent("%E4%B8"), "%E4%B8");
  assert.equal(decodeUriComponent("%FE%FF"), "\uFFFD\uFFFD");
  assert.equal(decodeUriComponent("%ED%A0%80"), "%ED%A0%80");
  assert.equal(decodeUriComponent("%2f%2F"), "//");
  assert.equal(decodeUriComponent("x%2520y"), "x%20y");
  assert.equal(decodeUriComponent("%E4%BD%A0%ZZ"), "你%ZZ");
  assert.equal(decodeUriComponent(""), "");
  for (const bad of [null, undefined, 1, {}, new String("a%20b"), ["a"]]) {
    assert.throws(() => decodeUriComponent(bad), (error) => error instanceof TypeError && /Expected `encodedURI` to be of type `string`/.test(error.message));
  }
});

test("R-670 property: 400 seeded percent inputs match raw vendor and preserve string invariants", () => {
  const random = seeded(670);
  for (let i = 0; i < 400; i += 1) {
    const input = randomEncoded(random);
    const actual = decodeUriComponent(input);
    const expected = raw.default(input);
    assert.equal(actual, expected, `raw parity ${i} for ${JSON.stringify(input)}`);
    assert.equal(typeof actual, "string", `string result ${i}`);
    assert.equal(actual.includes("%25"), false, `decoded output is not rescanned ${i}`);
    const roundTrip = decodeUriComponent(actual);
    assert.equal(roundTrip, raw.default(actual), `idempotent parity with raw ${i}`);
  }
});

test("R-670 call-site evaluation: no production decode-uri-component adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/decode-uri-component.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/decode-uri-component|src\/decode-uri-component\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-decode-uri-component.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-decode-uri-component.md"), /nothing can\s+be safely halved/);
});

test("R-670 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/decode-uri-component/index.js");
  assert.match(vendor, /export default function decodeUriComponent/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/decode-uri-component.js");
  assert.match(adapterText, /vendor\/decode-uri-component\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("vendor/decode-uri-component/package.json"), /"type": "module"/);
  assert.match(read("docs/absorb-decode-uri-component.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-decode-uri-component.md"), /No browser\s+run was made/);
});

test("R-670 embedded mirror: adapter and vendor ESM decode outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-decode-uri-component-embedded-"));
  try {
    const manifest = build({ out, revision: "r670-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/decode-uri-component.js", "vendor/decode-uri-component/index.js",
      "vendor/decode-uri-component/package.json", "vendor/decode-uri-component/license",
      "vendor/decode-uri-component/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/decode-uri-component.js")).href);
      assert.equal(embedded.decodeUriComponent("a%20b%2"), "a b%2");
      assert.equal(embedded.default("x%2520y"), "x%20y");
      assert.equal(embedded.DECODE_URI_COMPONENT_PROVENANCE.version, "0.5.1");
      assert.equal(embedded.default, embedded.decodeUriComponent);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
