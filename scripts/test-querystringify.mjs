#!/usr/bin/env node
/* R-778: whole MIT unshiftio/querystringify 2.2.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/querystringify.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/querystringify/index.js")).href)).default;
const { querystringify } = adapter;

const PIN = "73db95a504f988dce3f790e174e298ceb2b46a8e";
const LICENSE_SHA = "3b2a6a268aa815dec121d614245e03b5c68db1f044d5b525e36db7d5dc7fb9c3";
const PUBLISHED = {
  "LICENSE": "3b2a6a268aa815dec121d614245e03b5c68db1f044d5b525e36db7d5dc7fb9c3",
  "README.md": "6cc5bede0aa399657ae4cb76f0bea5d4051e3a8299f469ec2dd3870acdc1121d",
  "index.js": "f7154ff748b206631dd5d5ca12059f103770be321e016c48e675c57b7b9c6918",
  "package.json": "52a9fb122bf39ca64b3724f8d419273b0500918a186333a3a0c0f2db28f05073"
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

test("R-778 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/querystringify/LICENSE"), true);
  assert.equal(sha256(read("vendor/querystringify/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/querystringify/LICENSE"), /MIT License/i);
  const entry = readRegistry().repos.find((repo) => repo.name === "querystringify");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/unshiftio/querystringify");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.2.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 11619);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/querystringify/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/querystringify/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "querystringify");
  assert.ok(licence);
  assert.equal(licence.name, "querystringify 2.2.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/unshiftio/querystringify/blob/73db95a504f988dce3f790e174e298ceb2b46a8e/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/querystringify/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /querystringify 2\.2\.0/);
  assert.equal(adapter.QUERYSTRINGIFY_PROVENANCE.version, "2.2.0");
  assert.equal(adapter.QUERYSTRINGIFY_PROVENANCE.commit, PIN);
  assert.equal(adapter.QUERYSTRINGIFY_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.QUERYSTRINGIFY_PROVENANCE.nested, {});
  assert.equal(adapter.default, querystringify);
  assert.equal(querystringify, raw);
});

test("R-778 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/querystringify/package.json"));
  assert.equal(upstream.name, "querystringify");
  assert.equal(upstream.version, "2.2.0");
  assert.equal(typeof upstream.license === "string" ? upstream.license : upstream.license?.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test","watch"]);
});

test("R-778 adapter: fixed query parsing, duplicate and malformed fields, plus decoding, prefixes, encoding and edge values", async () => {
  await (function fixedQuerystringify() {
    assert.equal(querystringify.stringify({foo: "bar", baz: "qux"}), "foo=bar&baz=qux");
    assert.equal(querystringify.stringify({a: 1, b: null, c: undefined, d: NaN}), "a=1&b=&c=&d=");
    assert.equal(querystringify.stringify({a: 1}, "&"), "&a=1");
    assert.equal(querystringify.stringify({a: 1}, "?"), "?a=1");
    assert.equal(querystringify.stringify({a: 1}, ""), "a=1");
    assert.equal(querystringify.stringify({a: 1}, 5), "?a=1");
    assert.equal(querystringify.stringify({a: "x y", b: "a+b", c: "é", d: "'"}), "a=x%20y&b=a%2Bb&c=%C3%A9&d='");
    assert.equal(querystringify.stringify({a: "\uD800", b: 1}), "b=1");
    assert.equal(querystringify.stringify({a: false, b: 0, c: ""}), "a=false&b=0&c=");
    assert.equal(querystringify.stringify({}), "");
    assert.deepEqual(querystringify.parse("?foo=bar&baz=qux"), {foo: "bar", baz: "qux"});
    assert.deepEqual(querystringify.parse("foo=bar&baz=qux"), {foo: "bar", baz: "qux"});
    assert.deepEqual(querystringify.parse("a=1&a=2"), {a: "1"});
    assert.deepEqual(querystringify.parse("a=1&&b=2"), {a: "1", b: "2"});
    assert.deepEqual(querystringify.parse("a"), {a: ""});
    assert.deepEqual(querystringify.parse("a="), {a: ""});
    assert.deepEqual(querystringify.parse("?a=%E0%A4%A&b=2"), {b: "2"});
    assert.deepEqual(querystringify.parse("a=x+y&b=%2B"), {a: "x y", b: "+"});
    assert.deepEqual(querystringify.parse("toString=x&a=1"), {a: "1"});
    assert.deepEqual(querystringify.parse("__proto__=x&a=1"), {a: "1"});
    assert.deepEqual(querystringify.parse("a=1#b=2"), {a: "1#b=2"});
    assert.deepEqual(querystringify.parse("a=1?b=2"), {a: "1?b=2"});
    assert.deepEqual(querystringify.parse("%61=1"), {a: "1"});
  })();
});

test("R-778 property: 400 seeded query strings and objects match raw vendor and explicit query models", async () => {
  await (function propertyQuerystringify() {
    function decode(input) {
      try { return decodeURIComponent(input.replace(/\+/g, " ")); } catch (e) { return null; }
    }
    function encode(input) {
      try { return encodeURIComponent(input); } catch (e) { return null; }
    }
    function modelParse(query) {
      const parser = /([^=?#&]+)=?([^&]*)/g;
      const result = {};
      let part;
      while ((part = parser.exec(query))) {
        const key = decode(part[1]);
        const value = decode(part[2]);
        if (key === null || value === null || key in result) continue;
        result[key] = value;
      }
      return result;
    }
    function modelStringify(obj, prefix) {
      prefix = prefix || "";
      if (typeof prefix !== "string") prefix = "?";
      const pairs = [];
      for (const key of Object.keys(obj)) {
        let value = obj[key];
        if (!value && (value === null || value === undefined || isNaN(value))) value = "";
        const encodedKey = encode(key);
        const encodedValue = encode(value);
        if (encodedKey === null || encodedValue === null) continue;
        pairs.push(encodedKey + "=" + encodedValue);
      }
      return pairs.length ? prefix + pairs.join("&") : "";
    }
    const random = seeded(778);
    const keys = ["a", "b", "key", "sp ace", "é", "0", "x", "toString"];
    const values = ["", "x", "a b", "a+b", "é", "'", null, undefined, NaN, 0, false, 1, true, "😀", "\uD800"];
    const prefixes = [undefined, "", "?", "&", "!", 5, "pre="];
    const chars = ["a", "b", "=", "&", "?", "+", "%20", "%2B", "%E0%A4%A", "%C3%A9", "#", "0", " "];
    for (let i = 0; i < 400; i += 1) {
      const obj = {};
      const count = Math.floor(random() * 6);
      for (let j = 0; j < count; j += 1) {
        const key = keys[Math.floor(random() * keys.length)];
        if (key in obj) continue;
        obj[key] = values[Math.floor(random() * values.length)];
      }
      const prefix = prefixes[Math.floor(random() * prefixes.length)];
      const expectedString = modelStringify(obj, prefix);
      const rawString = raw.stringify(obj, prefix);
      const actString = querystringify.stringify(obj, prefix);
      assert.equal(actString, rawString, "raw stringify " + i);
      assert.equal(actString, expectedString, "stringify model " + i);
      const expectedObject = modelParse(actString);
      assert.deepEqual(querystringify.parse(actString), expectedObject, "parse own model " + i);
      assert.deepEqual(raw.parse(actString), expectedObject, "raw parse own " + i);
      if (i % 4 === 0) {
        let query = "";
        const parts = Math.floor(random() * 6);
        for (let j = 0; j < parts; j += 1) query += chars[Math.floor(random() * chars.length)];
        const expectedQuery = modelParse(query);
        assert.deepEqual(querystringify.parse(query), expectedQuery, "parse raw model " + i);
        assert.deepEqual(raw.parse(query), expectedQuery, "raw parse raw " + i);
      }
    }
  })();
});

test("R-778 call-site wiring: apps-providers.js imports the querystringify adapter for tool query strings", () => {
  const source = read("packages/avante-engine-sdk/src/apps-providers.js");
  assert.match(source, /import \{ querystringify \} from "\.\/querystringify\.js";/);
  assert.match(source, /querystringify\.stringify\(/);
  assert.doesNotMatch(source, /new URLSearchParams/);
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/querystringify.js" || rel.startsWith("scripts/test-")) continue;
    if (/vendor\/querystringify|src\/querystringify\.js|["']\.\/querystringify\.js["']/.test(read(rel))) refs += 1;
  }
  assert.equal(refs, 1, "one production JavaScript imports the adapter");
  assert.match(read("docs/absorb-querystringify.md"), /1 existing production call site was changed/);
  assert.match(read("docs/absorb-querystringify.md"), /nothing can\s+be safely halved/);
});

test("R-778 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/querystringify/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/querystringify.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/querystringify/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-querystringify.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-querystringify.md"), /No browser\s+run was made/);
});

test("R-778 embedded mirror: adapter and vendor URL query parsing and stringifying outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-querystringify-embedded-"));
  try {
    const manifest = build({ out, revision: "r778-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/querystringify.js",
      "vendor/querystringify/index.js",
      "vendor/querystringify/package.json",
      "vendor/querystringify/LICENSE",
      "vendor/querystringify/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/querystringify.js")).href);
      await (function embeddedQuerystringify(embedded) {
    assert.equal(embedded.querystringify.stringify({foo: "bar", baz: "qux"}), "foo=bar&baz=qux");
    assert.equal(embedded.querystringify.stringify({a: "x y"}, "?"), "?a=x%20y");
    assert.deepEqual(embedded.querystringify.parse("a=x+y&b=%2B"), {a: "x y", b: "+"});
    assert.deepEqual(embedded.querystringify.parse("__proto__=x&a=1"), {a: "1"});
    assert.equal(embedded.default, embedded.querystringify);
    assert.equal(embedded.QUERYSTRINGIFY_PROVENANCE.version, "2.2.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
