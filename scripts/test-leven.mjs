#!/usr/bin/env node
/* R-658: whole MIT sindresorhus/leven v4.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/leven.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/leven/index.js")).href);
const { leven, closestMatch } = adapter;

const PIN = "235e7758c8ec95fc3a30ef32528ce1fa409c040a";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "48b0891376f2a8687928b9b17bca4a6a059ceeea1c5c63047fd6b26ef03591c3",
  "index.js": "5ac05fb8f8cefd0dba12c21863ff917e93af8dc2a8f781d57bee15bb84b8d2f1",
  "license": LICENSE_SHA,
  "package.json": "6fb3e25043bb2111315da5444045acf6f339b03f9d1cc7c2d858cd05e20dbbf5",
  "readme.md": "ef5cfcbd1f3c858b2bce2af09bb708798122c8aecd563ce73ce70b27d96f5bec",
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

function randomString(random, alphabet) {
  const length = Math.floor(random() * 8);
  return Array.from({ length }, () => alphabet[Math.floor(random() * alphabet.length)]).join("");
}

test("R-658 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/leven/license"), true);
  assert.equal(sha256(read("vendor/leven/license")), LICENSE_SHA);
  assert.match(read("vendor/leven/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "leven");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/leven");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 20568);
  for (const expected of [
    "index.js", "index.d.ts", "test.js", "bench.js", "package.json", "readme.md",
    ".github/workflows/main.yml", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/leven/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/leven/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "leven");
  assert.ok(licence);
  assert.equal(licence.name, "leven 4.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/leven/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/leven/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /leven 4\.1\.0/);
  assert.equal(adapter.LEVEN_PROVENANCE.version, "4.1.0");
  assert.equal(adapter.LEVEN_PROVENANCE.commit, PIN);
  assert.equal(adapter.LEVEN_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.LEVEN_PROVENANCE.nested, {});
  assert.equal(adapter.default, leven);
  assert.equal(leven, raw.default);
  assert.equal(closestMatch, raw.closestMatch);
});

test("R-658 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/leven/package.json"));
  assert.equal(upstream.name, "leven");
  assert.equal(upstream.version, "4.1.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports, "./index.js");
  assert.deepEqual(upstream.files, ["index.js", "index.d.ts"]);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["bench", "test"]);
});

test("R-658 adapter: fixed edit distance and closest match cases", () => {
  const fixed = [
    ["", "", 0], ["a", "", 1], ["", "a", 1], ["a", "a", 0],
    ["kitten", "sitting", 3], ["saturday", "sunday", 3], ["flaw", "lawn", 2],
    ["abc", "abc", 0], ["A", "a", 1], ["12345", "123", 2],
  ];
  for (const [a, b, expected] of fixed) {
    assert.equal(leven(a, b), expected, `${a} vs ${b}`);
    assert.equal(leven(a, b), raw.default(a, b), `raw parity ${a} vs ${b}`);
    assert.equal(leven(a, b), leven(b, a), `symmetry ${a} vs ${b}`);
  }
  assert.equal(leven("kitten", "sitting", { maxDistance: 2 }), 2);
  assert.equal(leven("kitten", "sitting", { maxDistance: 10 }), 3);
  assert.equal(leven("abc", "abd", { maxDistance: 1 }), 1);
  assert.equal(closestMatch("kitten", ["sitting", "mitten", "kitchen"]), "mitten");
  assert.equal(closestMatch("kitten", ["sitting"], { maxDistance: 1 }), undefined);
  assert.equal(closestMatch("same", ["other", "same", "same"]), "same");
  assert.equal(closestMatch("same", []), undefined);
  assert.equal(closestMatch("same", ["other"], { maxDistance: 0 }), undefined);
  assert.equal(closestMatch("same", ["other", "same"], { maxDistance: 0 }), "same");
});

test("R-658 property: 400 seeded pairs match raw vendor and edit-distance invariants", () => {
  const random = seeded(658);
  const alphabet = ["a", "b", "c", "A", " ", "é", "😀"];
  for (let i = 0; i < 400; i += 1) {
    const a = randomString(random, alphabet);
    const b = randomString(random, alphabet);
    const c = randomString(random, alphabet);
    const actual = leven(a, b);
    assert.equal(actual, raw.default(a, b), `raw parity ${i}`);
    assert.equal(Number.isInteger(actual) && actual >= 0, true, `non-negative integer ${i}`);
    assert.equal(leven(a, a), 0, `identity ${i}`);
    assert.equal(actual, leven(b, a), `symmetry ${i}`);
    assert.ok(actual <= leven(a, c) + leven(c, b), `triangle ${i}`);
    const cap = Math.floor(random() * 4);
    const capped = leven(a, b, { maxDistance: cap });
    assert.equal(capped, raw.default(a, b, { maxDistance: cap }), `raw parity cap ${i}`);
    assert.equal(capped, Math.min(actual, cap), `maxDistance cap ${i}`);
    const candidates = [c, b, a];
    const chosen = closestMatch(a, candidates, { maxDistance: cap });
    assert.equal(chosen, raw.closestMatch(a, candidates, { maxDistance: cap }), `raw parity closest ${i}`);
    if (cap === 0) assert.equal(chosen, candidates.includes(a) ? a : undefined);
  }
});

test("R-658 call-site evaluation: no production leven adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/leven.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/leven|src\/leven\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-leven.md"), /0 existing production call sites\s+were changed/);
  assert.match(read("docs/absorb-leven.md"), /nothing can be safely halved/);
});

test("R-658 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/leven/index.js");
  assert.match(vendor, /export default function leven/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/leven.js");
  assert.match(adapterText, /vendor\/leven\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("vendor/leven/package.json"), /"type": "module"/);
  assert.match(read("docs/absorb-leven.md"), /browser-safe ESM\s+adapter/);
  assert.match(read("docs/absorb-leven.md"), /No browser run was made/);
});

test("R-658 embedded mirror: adapter and vendor ESM measure distance outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-leven-embedded-"));
  try {
    const manifest = build({ out, revision: "r658-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/leven.js", "vendor/leven/index.js", "vendor/leven/package.json",
      "vendor/leven/license", "vendor/leven/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/leven.js")).href);
      for (const [a, b, expected] of [["kitten", "sitting", 3], ["", "", 0], ["abc", "abc", 0]]) {
        assert.equal(embedded.leven(a, b), expected);
      }
      assert.equal(embedded.closestMatch("kitten", ["sitting", "mitten"]), "mitten");
      assert.equal(embedded.LEVEN_PROVENANCE.version, "4.1.0");
      assert.equal(embedded.default, embedded.leven);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
