#!/usr/bin/env node
/* R-714: whole MIT miguelmota/is-class 0.0.9 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-class.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-class/is-class.js")).href)).default;
const { isClass } = adapter;

const PIN = "d38ee85cba43bc9f14838a05c24d6d7a3f52ce26";
const LICENSE_SHA = "c7d7fd924636995d6460aa11341f8055de124ff8931c14073ddd3a2474ad5ebe";
const PUBLISHED = {
  ".editorconfig": "f38fcf37cbe74c88457fdfe9ef79f5474a2a689fea325e4a79c00cfefafd9e3f",
  ".gitattributes": "3e9a3df1d86abd1baa13b36af1cd9df1bf7ae520d370e5263201d1a4d5299f09",
  "CHANGELOG.md": "0b07268a97b251e897618757ce18460333c4900b639963d79550fe7450da17e8",
  "LICENSE": LICENSE_SHA,
  "README.md": "423e958c4f3c5fa86b4d4da66f2979b108cb26dc269fa376db741f6b40506a36",
  "example/index.html": "281e7f47207d243a8b4b6699cd3ca2845225ce5d3b11a6c8f1de362bc0dcd230",
  "index.d.ts": "d83967be87f57d881c46f4d2b3cdcb7f476b03f68e0cb1d1dfc43da3e7c0c1e7",
  "is-class.js": "d413d3d00d6aaf9d77357faff34878e983a31e7f10ce45dd81a8be2faafeb217",
  "package.json": "fde4376e12bfbeb14e82c2370eeb632ed4804667a77de055b20d5714c7196bd9",
  "scripts/gen_babel.js": "99eca4e4ed6456e3cd47790547672e6b2bf3fec00ffb6c3e9b700a2755264a24",
  "test/babel-class.js": "18a0c3a554bac76c9ccbdd1260c798c0e47e6a02f53974bfaf90cbb9596ad1da",
  "test/is-class.js": "58b4463a59a9a4702e06055080375e30e977cb4a860c727a5870a8a23d32bfa9",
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

function explicitMatch(fn) {
  if (typeof fn !== "function") return false;
  const source = Function.prototype.toString.call(fn);
  if (/^class[\s{]/.test(source)) return true;
  const body = source.replace(/^[^{]*{\s*/, "").replace(/\s*}[^}]*$/, "");
  return /classCallCheck\(/.test(body) || /TypeError\("Cannot call a class as a function"\)/.test(body);
}

test("R-714 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-class/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-class/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-class/LICENSE"), /MIT license/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-class");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/miguelmota/is-class");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "0.0.9");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 8669);
  for (const expected of ["is-class.js", "package.json", "README.md", "LICENSE", "scripts/gen_babel.js", "test/is-class.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-class/.git"), false);
  assert.equal(exists("vendor/is-class/.gitignore"), true);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "is-class.js": "0".repeat(64) } } }), [
    "vendor/is-class/is-class.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-class");
  assert.ok(licence);
  assert.equal(licence.name, "is-class 0.0.9");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/miguelmota/is-class/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-class/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-class 0\.0\.9/);
  assert.equal(adapter.IS_CLASS_PROVENANCE.version, "0.0.9");
  assert.equal(adapter.IS_CLASS_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_CLASS_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_CLASS_PROVENANCE.nested, {});
  assert.equal(adapter.default, isClass);
  assert.equal(isClass, raw);
});

test("R-714 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-class/package.json"));
  assert.equal(upstream.name, "is-class");
  assert.equal(upstream.version, "0.0.9");
  assert.equal(typeof upstream.license === "string" ? upstream.license : upstream.license?.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["lint", "test"]);
});

test("R-714 adapter: fixed class kinds and non-class rejection", () => {
  class Base {}
  class Child extends Base {}
  class Expr {}
  function Legacy() { _classCallCheck(this, Legacy); }
  function LegacyThrow() { throw new TypeError("Cannot call a class as a function"); }
  for (const value of [Base, Child, Expr, Legacy, LegacyThrow]) assert.equal(isClass(value), true, String(value));
  for (const value of [function () {}, () => {}, async () => {}, function* gen() {}, Base.bind(null), "class C {}", 1, 0, true, false, null, undefined, {}, [], /x/, new Date(), Symbol("x")]) {
    assert.equal(isClass(value), false, Object.prototype.toString.call(value));
  }
});

test("R-714 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(714);
  class Base {}
  class Child extends Base {}
  function Legacy() { _classCallCheck(this, Legacy); }
  function LegacyThrow() { throw new TypeError("Cannot call a class as a function"); }
  const values = [
    Base, Child, Legacy, LegacyThrow,
    function () {}, () => {}, async () => {}, function* gen() {}, async function* asyncGen() {},
    Base.bind(null), "class C {}", 1, 0, true, false, null, undefined, {}, [], /x/, new Date(), Symbol("x"),
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const before = typeof value === "function" ? Function.prototype.toString.call(value) : value;
    const actual = isClass(value);
    assert.equal(actual, raw(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isClass(value), actual, `repeatable result ${i}`);
    const after = typeof value === "function" ? Function.prototype.toString.call(value) : value;
    assert.equal(after, before, `input not mutated ${i}`);
  }
});

test("R-714 call-site evaluation: no production is-class adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-class.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-class|src\/is-class\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-class.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-class.md"), /nothing can\s+be safely halved/);
});

test("R-714 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-class/is-class.js");
  assert.match(vendor, /Function\.prototype\.toString/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-class.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/is-class\/is-class\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-class.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-class.md"), /No browser\s+run was made/);
});

test("R-714 embedded mirror: adapter and vendor check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-class-embedded-"));
  try {
    const manifest = build({ out, revision: "r714-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-class.js", "vendor/is-class/is-class.js",
      "vendor/is-class/package.json", "vendor/is-class/LICENSE",
      "vendor/is-class/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-class.js")).href);
      assert.equal(embedded.isClass(class C {}), true);
      assert.equal(embedded.default(function normal() {}), false);
      assert.equal(embedded.IS_CLASS_PROVENANCE.version, "0.0.9");
      assert.equal(embedded.default, embedded.isClass);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
