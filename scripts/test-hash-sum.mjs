#!/usr/bin/env node
/* R-745: whole MIT bevacqua/hash-sum 2.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/hash-sum.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/hash-sum/hash-sum.js")).href)).default;
const { hashSum } = adapter;

const PIN = "6b528bacaa7e1c9031cd649c718f4106a17e827d";
const LICENSE_SHA = "8e07dd904e9341d592acf2a11b34ee64ef559773bc77e89a51f509eae654a6cc";
const PUBLISHED = {
  ".editorconfig": "495a3cab4c9f9a6a63f4b90ef9b02606f057e2b212e830617456f3eb29de7281",
  ".jshintignore": "16d30e4462189fb14dd611bdb708c510630c576a1f35b9383e89a4352da36c97",
  ".jshintrc": "ef4b4cdfcbf5c66d609feff86cd7baa0c1f2625c81dd5c6bfdc78f787ac5e0fc",
  "changelog.markdown": "719afc409c60e8cd45ee307dabee7144033988006b510385c4d08c508bedc867",
  "hash-sum.js": "65864885ec40d747a8d8be777d2785636bab4c180d668da9e2b64d580af02e7f",
  "license": "8e07dd904e9341d592acf2a11b34ee64ef559773bc77e89a51f509eae654a6cc",
  "package.json": "98143ac87fd952cd97b99503d8786637c99d6daf8d0d65c669c0b64b7861dee7",
  "readme.md": "1ee2932a4a7b78fc326a0386d5808dd668e5dd8f1579f5b87ce44af6868863d3",
  "test.js": "8e8de09a48696e0c464b4ca3164a8aa5c097c0f3e90bdd4087c3fc501cfa44ec"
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

test("R-745 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/hash-sum/license"), true);
  assert.equal(sha256(read("vendor/hash-sum/license")), LICENSE_SHA);
  assert.match(read("vendor/hash-sum/license"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "hash-sum");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/bevacqua/hash-sum");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 20615);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/hash-sum/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "hash-sum.js": "0".repeat(64) } } }), [
    "vendor/hash-sum/hash-sum.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "hash-sum");
  assert.ok(licence);
  assert.equal(licence.name, "hash-sum 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/bevacqua/hash-sum/blob/6b528bacaa7e1c9031cd649c718f4106a17e827d/license");
  assert.deepEqual(licence.paths, ["vendor/hash-sum/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /hash-sum 2\.0\.0/);
  assert.equal(adapter.HASH_SUM_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.HASH_SUM_PROVENANCE.commit, PIN);
  assert.equal(adapter.HASH_SUM_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.HASH_SUM_PROVENANCE.nested, {});
  assert.equal(adapter.default, hashSum);
  assert.equal(hashSum, raw);
});

test("R-745 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/hash-sum/package.json"));
  assert.equal(upstream.name, "hash-sum");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-745 adapter: fixed strings, objects, key order, primitives, arrays and circular values", async () => {
  await (function fixedHashSum() {
    assert.equal(hashSum(""), "bba68bf6");
    assert.equal(hashSum("hello"), "7769969c");
    assert.equal(hashSum({ a: 1 }), "0a1ded50");
    assert.equal(hashSum({ b: 2, a: 1 }), "32179f90");
    assert.equal(hashSum({ a: 1, b: 2 }), hashSum({ b: 2, a: 1 }));
    assert.equal(hashSum(null), "9b7df12e");
    assert.equal(hashSum(undefined), "29172c1a");
    assert.equal(hashSum(true), "01e34ba8");
    assert.equal(hashSum(123), "64a57068");
    assert.equal(hashSum([1, 2]), "0c607448");
    assert.match(hashSum("anything"), /^[0-9a-f]{8}$/);
    const cyclic = {};
    cyclic.self = cyclic;
    assert.match(hashSum(cyclic), /^[0-9a-f]{8}$/);
  })();
});

test("R-745 property: 400 seeded values match raw vendor and explicit hash model", async () => {
  await (function propertyHashSum() {
    function modelHash(o) {
      function pad(hash, len) { while (hash.length < len) hash = "0" + hash; return hash; }
      function fold(hash, text) {
        if (text.length === 0) return hash;
        let h = hash;
        for (let i = 0; i < text.length; i += 1) {
          h = ((h << 5) - h) + text.charCodeAt(i);
          h |= 0;
        }
        return h < 0 ? h * -2 : h;
      }
      function foldObject(hash, o, seen) {
        return Object.keys(o).sort().reduce((h, key) => foldValue(h, o[key], key, seen), hash);
      }
      function foldValue(input, value, key, seen) {
        let hash = fold(fold(fold(input, key), Object.prototype.toString.call(value)), typeof value);
        if (value === null) return fold(hash, "null");
        if (value === undefined) return fold(hash, "undefined");
        if (typeof value === "object" || typeof value === "function") {
          if (seen.indexOf(value) !== -1) return fold(hash, "[Circular]" + key);
          seen.push(value);
          const objHash = foldObject(hash, value, seen);
          if (!("valueOf" in value) || typeof value.valueOf !== "function") return objHash;
          try { return fold(objHash, String(value.valueOf())); }
          catch (error) { return fold(objHash, "[valueOf exception]" + (error.stack || error.message)); }
        }
        return fold(hash, value.toString());
      }
      return pad(foldValue(0, o, "", []).toString(16), 8);
    }
    const random = seeded(745);
    for (let i = 0; i < 400; i += 1) {
      const n = Math.floor(random() * 100000);
      const text = "v" + Math.floor(random() * 1000);
      let value;
      if (i % 6 === 0) value = text;
      else if (i % 6 === 1) value = n;
      else if (i % 6 === 2) value = [n, text, { k: i % 5 }];
      else if (i % 6 === 3) value = { b: text, a: n, nested: { v: i % 7 } };
      else if (i % 6 === 4) value = i % 12 === 4 ? null : i % 12 === 10 ? undefined : true;
      else { value = { id: n }; value.self = value; }
      const expected = modelHash(value);
      const actual = hashSum(value);
      assert.match(actual, /^[0-9a-f]{8}$/, "hex shape " + i);
      assert.equal(actual, raw(value), "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
    }
  })();
});

test("R-745 call-site evaluation: no production hash-sum adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/hash-sum.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/hash-sum|src\/hash-sum\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-hash-sum.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-hash-sum.md"), /nothing can\s+be safely halved/);
});

test("R-745 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/hash-sum/hash-sum.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/hash-sum.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/hash-sum/hash-sum.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-hash-sum.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-hash-sum.md"), /No browser\s+run was made/);
});

test("R-745 embedded mirror: adapter and vendor value hashing outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-hash-sum-embedded-"));
  try {
    const manifest = build({ out, revision: "r745-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/hash-sum.js",
      "vendor/hash-sum/hash-sum.js",
      "vendor/hash-sum/package.json",
      "vendor/hash-sum/license",
      "vendor/hash-sum/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/hash-sum.js")).href);
      await (function embeddedHashSum(embedded) {
    assert.equal(embedded.hashSum("hello"), "7769969c");
    assert.equal(embedded.hashSum({ a: 1 }), "0a1ded50");
    assert.equal(embedded.default, embedded.hashSum);
    assert.equal(embedded.HASH_SUM_PROVENANCE.version, "2.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
