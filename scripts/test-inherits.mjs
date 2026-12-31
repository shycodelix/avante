#!/usr/bin/env node
/* R-729: whole ISC isaacs/inherits 2.0.4 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/inherits.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/inherits/inherits_browser.js")).href)).default;
const { inherits } = adapter;

const PIN = "9a2c29400c6d491e0b7beefe0c32efa3b462545d";
const LICENSE_SHA = "5ffe28e7ade7d8f10d85d5337a73fd793dac5c462fb9a28fbf8c5046c7fbca3b";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "b33c8be1ca837d9e4c9b0e04a550feacbc101556164d3cdbb875aed6ccbb8a29",
  "inherits.js": "bb380f32bef5feb18678f0f45f88073fed5d7a0069a309132cb2080cd553d5c7",
  "inherits_browser.js": "ad322a7b1dec60f3d2ebda2091816469efb55b567d241cf3cf0fa4c5a4afe500",
  "package.json": "be645800bc94fd8de29c8ae91690549b316cc437100108aeea7b2f347693cc80",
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

function pairScenario(inheritFn, i) {
  function Super() {}
  Super.prototype[`method${i}`] = function () { return i; };
  const superKeysBefore = Object.getOwnPropertyNames(Super.prototype).slice().sort();
  function Sub() {}
  const ret = inheritFn(Sub, Super);
  const descriptor = Object.getOwnPropertyDescriptor(Sub.prototype, "constructor");
  const instance = new Sub();
  return {
    ret: typeof ret,
    superLink: Sub.super_ === Super,
    protoLink: Object.getPrototypeOf(Sub.prototype) === Super.prototype,
    ownConstructor: Object.prototype.hasOwnProperty.call(Sub.prototype, "constructor"),
    descriptor: {
      value: descriptor.value === Sub,
      enumerable: descriptor.enumerable,
      writable: descriptor.writable,
      configurable: descriptor.configurable,
    },
    instanceOfSub: instance instanceof Sub,
    instanceOfSuper: instance instanceof Super,
    methodValue: instance[`method${i}`](),
    superKeysBefore: JSON.stringify(superKeysBefore),
    superKeysAfter: JSON.stringify(Object.getOwnPropertyNames(Super.prototype).sort()),
  };
}

test("R-729 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/inherits/LICENSE"), true);
  assert.equal(sha256(read("vendor/inherits/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/inherits/LICENSE"), /ISC License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "inherits");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/isaacs/inherits");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "2.0.4");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 127171);
  for (const expected of ["inherits.js", "inherits_browser.js", "package.json", "README.md", "LICENSE", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/inherits/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "inherits_browser.js": "0".repeat(64) } } }), [
    "vendor/inherits/inherits_browser.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "inherits");
  assert.ok(licence);
  assert.equal(licence.name, "inherits 2.0.4");
  assert.equal(licence.licence, "ISC");
  assert.equal(licence.licenceUrl, `https://github.com/isaacs/inherits/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/inherits/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /inherits 2\.0\.4/);
  assert.equal(adapter.INHERITS_PROVENANCE.version, "2.0.4");
  assert.equal(adapter.INHERITS_PROVENANCE.commit, PIN);
  assert.equal(adapter.INHERITS_PROVENANCE.licence, "ISC");
  assert.deepEqual(adapter.INHERITS_PROVENANCE.nested, {});
  assert.equal(adapter.default, inherits);
  assert.equal(inherits, raw);
});

test("R-729 upstream pin: ISC licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/inherits/package.json"));
  assert.equal(upstream.name, "inherits");
  assert.equal(upstream.version, "2.0.4");
  assert.equal(upstream.license, "ISC");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-729 adapter: fixed inheritance, descriptor and falsy super constructor", () => {
  function Super() {}
  Super.prototype.greet = function () { return "hi"; };
  function Sub() {}
  assert.equal(inherits(Sub, Super), undefined);
  assert.equal(Sub.super_, Super);
  assert.equal(Object.getPrototypeOf(Sub.prototype), Super.prototype);
  assert.equal(Sub.prototype.constructor, Sub);
  const descriptor = Object.getOwnPropertyDescriptor(Sub.prototype, "constructor");
  assert.deepEqual({ enumerable: descriptor.enumerable, writable: descriptor.writable, configurable: descriptor.configurable }, { enumerable: false, writable: true, configurable: true });
  const instance = new Sub();
  assert.ok(instance instanceof Sub);
  assert.ok(instance instanceof Super);
  assert.equal(instance.greet(), "hi");
  function Alone() {}
  assert.equal(inherits(Alone, null), undefined);
  assert.equal(Alone.super_, undefined);
  assert.equal(Object.getPrototypeOf(Alone.prototype), Object.prototype);
  function AloneTwo() {}
  assert.equal(inherits(AloneTwo, undefined), undefined);
  assert.equal(AloneTwo.super_, undefined);
});

test("R-729 property: 400 seeded constructor pairs match raw vendor and explicit model", () => {
  const random = seeded(729);
  for (let i = 0; i < 400; i += 1) {
    const seed = i + Math.floor(random() * 100000);
    assert.deepEqual(pairScenario(inherits, seed), pairScenario(raw, seed), `raw parity ${i}`);
    const result = pairScenario(inherits, seed);
    assert.equal(result.ret, "undefined", `return type ${i}`);
    assert.equal(result.superLink, true, `super link ${i}`);
    assert.equal(result.protoLink, true, `prototype link ${i}`);
    assert.equal(result.ownConstructor, true, `own constructor ${i}`);
    assert.deepEqual(result.descriptor, { value: true, enumerable: false, writable: true, configurable: true }, `descriptor ${i}`);
    assert.equal(result.instanceOfSub, true, `instanceof sub ${i}`);
    assert.equal(result.instanceOfSuper, true, `instanceof super ${i}`);
    assert.equal(result.methodValue, seed, `inherited method ${i}`);
    assert.equal(result.superKeysBefore, result.superKeysAfter, `super prototype unchanged ${i}`);
  }
});

test("R-729 call-site evaluation: no production inherits adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/inherits.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/inherits|src\/inherits\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-inherits.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-inherits.md"), /nothing can\s+be safely halved/);
});

test("R-729 browser-safe ESM boundary: imported browser path uses no Node API, no browser run claimed", () => {
  const vendor = read("vendor/inherits/inherits_browser.js");
  assert.match(vendor, /module\.exports = function inherits/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("vendor/inherits/inherits.js"), /require\('util'\)/);
  const adapterText = read("packages/avante-engine-sdk/src/inherits.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/inherits\/inherits_browser\.js/);
  assert.doesNotMatch(adapterText, /vendor\/inherits\/inherits\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-inherits.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-inherits.md"), /No browser\s+run was made/);
  assert.match(read("docs/absorb-inherits.md"), /`inherits\.js` uses\s+`require\('util'\)` and is not imported/);
});

test("R-729 embedded mirror: adapter and vendor inherit outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-inherits-embedded-"));
  try {
    const manifest = build({ out, revision: "r729-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/inherits.js", "vendor/inherits/inherits_browser.js",
      "vendor/inherits/package.json", "vendor/inherits/LICENSE",
      "vendor/inherits/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/inherits.js")).href);
      function Super() {}
      Super.prototype.value = function () { return 7; };
      function Sub() {}
      embedded.inherits(Sub, Super);
      assert.equal(new Sub().value(), 7);
      assert.equal(embedded.default, embedded.inherits);
      assert.equal(embedded.INHERITS_PROVENANCE.version, "2.0.4");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
