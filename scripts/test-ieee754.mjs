#!/usr/bin/env node
/* R-734: whole BSD-3-Clause feross/ieee754 1.2.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/ieee754.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/ieee754/index.js")).href)).default;
const { ieee754 } = adapter;

const PIN = "b60d148be9cad718f9ff007c211c2427cdc180a4";
const LICENSE_SHA = "18d45466ba3253deae04667e267a91ea8de8548f18c1125264d1c9db28194cc1";
const PUBLISHED = {
  "LICENSE": "18d45466ba3253deae04667e267a91ea8de8548f18c1125264d1c9db28194cc1",
  "README.md": "27827383727dcc6bb9f6f591e4b9204e35b6389bfba60df7a400371dac23b3ed",
  "index.d.ts": "1eb4db5f83679b3b6f8683611c93938948aa2d5d5e3988755f9e3a289388b75e",
  "index.js": "fe3e2b20c1ebb57c3b390c8f685ad1e04e6f493517fa7e432f4351bb77a1a4d0",
  "package.json": "a8004b9c8dffe2e1b01a058ecf968a5d50beabcabc43cc98c655184ba6afc050"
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

test("R-734 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/ieee754/LICENSE"), true);
  assert.equal(sha256(read("vendor/ieee754/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/ieee754/LICENSE"), /Redistribution and use in source and binary forms/);
  const entry = readRegistry().repos.find((repo) => repo.name === "ieee754");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/feross/ieee754");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.2.1");
  assert.equal(entry.licence, "BSD-3-Clause");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 9245);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/ieee754/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/ieee754/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "ieee754");
  assert.ok(licence);
  assert.equal(licence.name, "ieee754 1.2.1");
  assert.equal(licence.licence, "BSD-3-Clause");
  assert.equal(licence.licenceUrl, "https://github.com/feross/ieee754/blob/b60d148be9cad718f9ff007c211c2427cdc180a4/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/ieee754/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /ieee754 1\.2\.1/);
  assert.equal(adapter.IEEE754_PROVENANCE.version, "1.2.1");
  assert.equal(adapter.IEEE754_PROVENANCE.commit, PIN);
  assert.equal(adapter.IEEE754_PROVENANCE.licence, "BSD-3-Clause");
  assert.deepEqual(adapter.IEEE754_PROVENANCE.nested, {});
  assert.equal(adapter.default, ieee754);
  assert.equal(ieee754, raw);
});

test("R-734 upstream pin: BSD-3-Clause licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/ieee754/package.json"));
  assert.equal(upstream.name, "ieee754");
  assert.equal(upstream.version, "1.2.1");
  assert.equal(upstream.license, "BSD-3-Clause");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test","test-browser","test-browser-local","test-node"]);
});

test("R-734 adapter: fixed float64, float32, endian, NaN and Infinity cases", async () => {
  await (function fixedIeee754() {
    const { read, write } = ieee754;
    for (const [mLen, nBytes, value] of [[52, 8, Math.PI], [52, 8, -1234.5], [23, 4, 1.5], [23, 4, -0.25]]) {
      for (const isLE of [true, false]) {
        const buf = new Uint8Array(nBytes);
        write(buf, value, 0, isLE, mLen, nBytes);
        const got = read(buf, 0, isLE, mLen, nBytes);
        assert.ok(Object.is(got, value), "round trip " + value + " " + isLE);
      }
    }
    const buf = new Uint8Array(8);
    write(buf, Infinity, 0, true, 52, 8);
    assert.equal(read(buf, 0, true, 52, 8), Infinity);
    write(buf, NaN, 0, true, 52, 8);
    assert.ok(Number.isNaN(read(buf, 0, true, 52, 8)));
    write(buf, -Infinity, 0, false, 52, 8);
    assert.equal(read(buf, 0, false, 52, 8), -Infinity);
    const known = Uint8Array.from([0x3f, 0xf0, 0, 0, 0, 0, 0, 0]);
    assert.equal(read(known, 0, false, 52, 8), 1);
  })();
});

test("R-734 property: 400 seeded float codecs match raw vendor and explicit DataView model", async () => {
  await (function propertyIeee754() {
    function scenario(fn, seed, kind) {
      const mLen = kind === "f32" ? 23 : 52;
      const nBytes = kind === "f32" ? 4 : 8;
      let value = (seed % 2 ? -1 : 1) * (((seed * 2654435761) % 1000000) / 1000 + 1) * Math.pow(2, (seed % 30) - 15);
      if (kind === "f32") value = Math.fround(value);
      const isLE = seed % 2 === 0;
      const buf = new Uint8Array(nBytes);
      fn.write(buf, value, 0, isLE, mLen, nBytes);
      const view = new DataView(buf.buffer);
      const explicit = kind === "f32" ? view.getFloat32(0, isLE) : view.getFloat64(0, isLE);
      const back = fn.read(buf, 0, isLE, mLen, nBytes);
      const modelBuf = new Uint8Array(nBytes);
      const modelView = new DataView(modelBuf.buffer);
      if (kind === "f32") modelView.setFloat32(0, value, isLE); else modelView.setFloat64(0, value, isLE);
      return {
        bytes: Array.from(buf).join(","),
        modelBytes: Array.from(modelBuf).join(","),
        backMatches: Object.is(back, explicit),
        isLE,
        kind,
      };
    }
    const random = seeded(734);
    for (let i = 0; i < 400; i += 1) {
      const seed = i + Math.floor(random() * 100000);
      const kind = i % 2 === 0 ? "f64" : "f32";
      const a = scenario(ieee754, seed, kind);
      const r = scenario(raw, seed, kind);
      assert.deepEqual(a, r, "raw parity " + i);
      assert.equal(a.bytes, a.modelBytes, "byte parity " + i);
      assert.equal(a.backMatches, true, "read parity " + i);
    }
  })();
});

test("R-734 call-site evaluation: no production ieee754 adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/ieee754.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/ieee754|src\/ieee754\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-ieee754.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-ieee754.md"), /nothing can\s+be safely halved/);
});

test("R-734 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/ieee754/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/ieee754.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/ieee754\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-ieee754.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-ieee754.md"), /No browser\s+run was made/);
});

test("R-734 embedded mirror: adapter and vendor floating-point codec handling outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-ieee754-embedded-"));
  try {
    const manifest = build({ out, revision: "r734-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/ieee754.js", "vendor/ieee754/index.js",
      "vendor/ieee754/package.json", "vendor/ieee754/LICENSE",
      "vendor/ieee754/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/ieee754.js")).href);
      await (function embeddedIeee754(embedded) {
    const buf = new Uint8Array(8);
    embedded.write(buf, 6.25, 0, true, 52, 8);
    assert.equal(embedded.read(buf, 0, true, 52, 8), 6.25);
    assert.equal(embedded.default, embedded.ieee754);
    assert.equal(embedded.IEEE754_PROVENANCE.version, "1.2.1");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
