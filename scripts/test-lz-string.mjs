#!/usr/bin/env node
/* R-777: whole MIT pieroxy/lz-string 1.5.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/lz-string.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/lz-string/libs/lz-string.js")).href)).default;
const { LZString } = adapter;

const PIN = "4a94308c1e684fb98866f7ba1288f3db6d9f8801";
const LICENSE_SHA = "433fc9dfe659dbfb1e91eed8351f13651e97bfa3ac6d03394c3d63f61d4bbc80";
const PUBLISHED = {
  "LICENSE": "433fc9dfe659dbfb1e91eed8351f13651e97bfa3ac6d03394c3d63f61d4bbc80",
  "README.md": "988044a35f016b11421d3594a1fd907e225ead55122570c8fe3d0f8b838c8693",
  "bin/bin.js": "a946c536e6b1c1636f8fb8998db63fb9a33dee20b1f1781bd646acbbb4114059",
  "bower.json": "379110ee03421e3bd2e9cfa826a861b4a95034b09c8915aaadeb5139cf60ab39",
  "libs/base64-string.js": "9340c43ff68a797305248bbc168aaee71b4460c0b0ea91192064f4d2685453cf",
  "libs/lz-string.js": "550034b821027008776cb9bcd1700bb5d31e8b3de224cb130fc966a75dab0e5e",
  "libs/lz-string.min.js": "95f4d1cbf099f57161b664bc048426ec3df92637801a4c79116e83315aa787e7",
  "package.json": "f0990a8fd6c347d66c1469d18918f5460d372c6b3af8a0a5737dfd34c809e20d",
  "reference/lz-string-1.0.2.js": "58a7a887090cd33e763d470bd9558f177f4b2c52de99e01fabf0339a44c9f150",
  "tests/SpecRunner.html": "7add4d122f3d0c01c8084f39c3b0ff006ee9c098dbe7650cfc1489db8c14a561",
  "tests/lib/jasmine-1.3.1/MIT.LICENSE": "4980fbf7a066767fb0fe963464cbb1b8c566fb46c55848fcf940143fdca68046",
  "tests/lib/jasmine-1.3.1/jasmine-html.js": "658b04c10eaaac49f7238474a65d4a4032c7252618fc379d5480089011aa2240",
  "tests/lib/jasmine-1.3.1/jasmine.css": "cae030ef34b5e90cf6aa4fad7a7bc10035b400470d14961557306a9d46676193",
  "tests/lib/jasmine-1.3.1/jasmine.js": "44067ae5f28d8e9668cdc014cbfc26c273297d83a4f862c406c34ea747169c4d",
  "tests/lz-string-spec.js": "f0f880e814fa656b962f26987eed832f86e75fcbe616b571b49244a590fce188",
  "typings/lz-string.d.ts": "5a9ffc0682aeb335925a4a676d0a15130ae678f198aac62d8436bdfd9c266bf8"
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

test("R-777 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/lz-string/LICENSE"), true);
  assert.equal(sha256(read("vendor/lz-string/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/lz-string/LICENSE"), /MIT License/i);
  const entry = readRegistry().repos.find((repo) => repo.name === "lz-string");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/pieroxy/lz-string");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.5.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 17);
  assert.equal(entry.bytes, 176473);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/lz-string/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "libs/lz-string.js": "0".repeat(64) } } }), [
    "vendor/lz-string/libs/lz-string.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "lz-string");
  assert.ok(licence);
  assert.equal(licence.name, "lz-string 1.5.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/pieroxy/lz-string/blob/4a94308c1e684fb98866f7ba1288f3db6d9f8801/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/lz-string/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /lz-string 1\.5\.0/);
  assert.equal(adapter.LZ_STRING_PROVENANCE.version, "1.5.0");
  assert.equal(adapter.LZ_STRING_PROVENANCE.commit, PIN);
  assert.equal(adapter.LZ_STRING_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.LZ_STRING_PROVENANCE.nested, {});
  assert.equal(adapter.default, LZString);
  assert.equal(LZString, raw);
});

test("R-777 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/lz-string/package.json"));
  assert.equal(upstream.name, "lz-string");
  assert.equal(upstream.version, "1.5.0");
  assert.equal(typeof upstream.license === "string" ? upstream.license : upstream.license?.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), []);
});

test("R-777 adapter: fixed round trips for plain, base64, URI, UTF16 and byte forms, empty and null handling and invalid input", async () => {
  await (function fixedLzString() {
    const text = "hello hello hello";
    assert.equal(LZString.decompress(LZString.compress(text)), text);
    assert.equal(LZString.compressToBase64(text), "BYUwNmD2AEoTcpA=");
    assert.equal(LZString.decompressFromBase64("BYUwNmD2AEoTcpA="), text);
    assert.equal(LZString.compressToEncodedURIComponent(text), "BYUwNmD2AEoTcpA");
    assert.equal(LZString.decompressFromEncodedURIComponent("BYUwNmD2AEoTcpA"), text);
    assert.equal(LZString.decompressFromUTF16(LZString.compressToUTF16(text)), text);
    const bytes = LZString.compressToUint8Array(text);
    assert.ok(bytes instanceof Uint8Array);
    assert.equal(LZString.decompressFromUint8Array(bytes), text);
    assert.equal(LZString.decompress(LZString.compress("")), "");
    assert.equal(LZString.compress(null), "");
    assert.equal(LZString.decompress(""), null);
    assert.equal(LZString.decompress("!!!bad"), null);
    assert.equal(LZString.decompressFromBase64(""), null);
    assert.equal(LZString.decompressFromEncodedURIComponent(""), null);
  })();
});

test("R-777 property: 400 seeded texts round-trip through all codecs and match raw vendor compressed outputs and identity model", async () => {
  await (function propertyLzString() {
    function model(input) {
      return input;
    }
    const random = seeded(777);
    const chars = ["a", "b", "c", " ", "\n", "\t", "0", "1", "~", "é", "中", "😀"];
    for (let i = 0; i < 400; i += 1) {
      const length = Math.floor(random() * 80);
      let input = "";
      for (let j = 0; j < length; j += 1) input += chars[Math.floor(random() * chars.length)];
      const expected = model(input);
      const rawPacked = raw.compress(input);
      const actPacked = LZString.compress(input);
      assert.equal(actPacked, rawPacked, "raw compress " + i);
      assert.equal(LZString.decompress(actPacked), expected, "compress roundtrip " + i);
      assert.equal(raw.decompress(rawPacked), expected, "raw compress roundtrip " + i);
      const rawBase64 = raw.compressToBase64(input);
      const actBase64 = LZString.compressToBase64(input);
      assert.equal(actBase64, rawBase64, "raw base64 " + i);
      assert.equal(LZString.decompressFromBase64(actBase64), expected, "base64 roundtrip " + i);
      const rawUri = raw.compressToEncodedURIComponent(input);
      const actUri = LZString.compressToEncodedURIComponent(input);
      assert.equal(actUri, rawUri, "raw uri " + i);
      assert.equal(LZString.decompressFromEncodedURIComponent(actUri), expected, "uri roundtrip " + i);
      const rawUtf16 = raw.compressToUTF16(input);
      const actUtf16 = LZString.compressToUTF16(input);
      assert.equal(actUtf16, rawUtf16, "raw utf16 " + i);
      assert.equal(LZString.decompressFromUTF16(actUtf16), expected, "utf16 roundtrip " + i);
      const rawBytes = Array.from(raw.compressToUint8Array(input));
      const actBytes = Array.from(LZString.compressToUint8Array(input));
      assert.deepEqual(actBytes, rawBytes, "raw bytes " + i);
      assert.equal(LZString.decompressFromUint8Array(Uint8Array.from(actBytes)), expected, "bytes roundtrip " + i);
    }
  })();
});

test("R-777 call-site wiring: ai-cli.js imports the lz-string adapter for agent session storage", () => {
  const source = read("packages/avante-engine-sdk/src/ai-cli.js");
  assert.match(source, /import \{ LZString \} from "\.\/lz-string\.js";/);
  assert.match(source, /LZString\.compressToBase64\(/);
  assert.match(source, /LZString\.decompressFromBase64\(/);
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/lz-string.js" || rel.startsWith("scripts/test-")) continue;
    if (/vendor\/lz-string|src\/lz-string\.js|["']\.\/lz-string\.js["']/.test(read(rel))) refs += 1;
  }
  assert.equal(refs, 1, "one production JavaScript imports the adapter");
  assert.match(read("docs/absorb-lz-string.md"), /1 existing production call site was changed/);
  assert.match(read("docs/absorb-lz-string.md"), /nothing can\s+be safely halved/);
});

test("R-777 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/lz-string/libs/lz-string.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/lz-string.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/lz-string/libs/lz-string.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-lz-string.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-lz-string.md"), /No browser\s+run was made/);
});

test("R-777 embedded mirror: adapter and vendor lossless text compression outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-lz-string-embedded-"));
  try {
    const manifest = build({ out, revision: "r777-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/lz-string.js",
      "vendor/lz-string/libs/lz-string.js",
      "vendor/lz-string/package.json",
      "vendor/lz-string/LICENSE",
      "vendor/lz-string/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/lz-string.js")).href);
      await (function embeddedLzString(embedded) {
    assert.equal(embedded.LZString.decompress(embedded.LZString.compress("hello hello hello")), "hello hello hello");
    assert.equal(embedded.LZString.compressToBase64("hello hello hello"), "BYUwNmD2AEoTcpA=");
    assert.equal(embedded.LZString.decompressFromEncodedURIComponent("BYUwNmD2AEoTcpA"), "hello hello hello");
    assert.equal(embedded.LZString.decompress(""), null);
    assert.equal(embedded.default, embedded.LZString);
    assert.equal(embedded.LZ_STRING_PROVENANCE.version, "1.5.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
