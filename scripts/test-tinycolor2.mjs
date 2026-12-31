#!/usr/bin/env node
/* R-774: whole MIT bgrins/TinyColor 1.4.2 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/tinycolor2.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/tinycolor2/tinycolor.js")).href)).default;
const { tinycolor } = adapter;

const PIN = "ff16c083d0598612cff9d1f98a3a06e8d9c82112";
const LICENSE_SHA = "c6cb470a9ba0a50d57611aeec1f31da609c5aefdbee8eac7f289bcb0e30625fa";
const PUBLISHED = {
  ".travis.yml": "63ac961c1ee38407b00dc9a8dc3b118822a8f3ada4cbd392f24a1185964935ab",
  "Gruntfile.js": "3340233d0a3d8096cf145fc0e17c958282623f8a5611279b5ea085dab7967f30",
  "LICENSE": "c6cb470a9ba0a50d57611aeec1f31da609c5aefdbee8eac7f289bcb0e30625fa",
  "README.md": "6fb17257041f86e0d30072e3e2bf4e8b72ccc50509bfe95d70446b3b55b2e347",
  "bower.json": "4b4b87b6d4908a082c3faf3916b4272aab330963e0bdd67766f5bf5686cfdc10",
  "demo/demo.css": "95fc33685bc3c4df734703b9d71a9ecb03c6369980a8deb72f0334ef7a8cfb11",
  "dist/tinycolor-min.js": "74431ec6417717130fd27d14ffc7b14d8d297b9c90b866f386c520414e650d95",
  "docs/docco.css": "8b1c90082aef9726e2ef7e501da5725ef47c5e77bb45db0c52c9fa4740cf9f95",
  "docs/tinycolor.html": "1b45360b9e02f9d0db79341943b87e2b3083a3d16be4e9f3a6d894f5f4dd5960",
  "index.html": "f778f2bc52c0074bf999a81b0678e44f11e98c63504aba5f4582a2bf094ee36f",
  "package.json": "7a6baa8f9023cf2ab110aa4c16430d4f8aba0a80789b6c65635de85ac36b33d0",
  "test/index.html": "25daf224d2861053c1c3df5fc34b0a86846cdb1661c56c9e8a6a90a527463970",
  "test/qunit.css": "2f65f4be7e2db06d4a121fc095eb1ed5c86e418144455941e41652794df4564d",
  "test/qunit.js": "cea47f4fbfdf75b65d97ee533e91da9cee0a04aaaf29b3b0e3b302afa2695d8c",
  "test/test.js": "579b40572acc17d51d6e9c18b894bc92924b76eb7511753b6ddf78e537408524",
  "tinycolor.js": "96bd415c3b74b6f3944d303288e2caf981d8a99a2b5896bd9bc73014116a1fb0"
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

test("R-774 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/tinycolor2/LICENSE"), true);
  assert.equal(sha256(read("vendor/tinycolor2/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/tinycolor2/LICENSE"), /Permission is hereby granted/i);
  const entry = readRegistry().repos.find((repo) => repo.name === "tinycolor2");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/bgrins/TinyColor");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.4.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 18);
  assert.equal(entry.bytes, 415131);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/tinycolor2/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "tinycolor.js": "0".repeat(64) } } }), [
    "vendor/tinycolor2/tinycolor.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "tinycolor2");
  assert.ok(licence);
  assert.equal(licence.name, "tinycolor2 1.4.2");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/bgrins/TinyColor/blob/ff16c083d0598612cff9d1f98a3a06e8d9c82112/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/tinycolor2/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /tinycolor2 1\.4\.2/);
  assert.equal(adapter.TINYCOLOR2_PROVENANCE.version, "1.4.2");
  assert.equal(adapter.TINYCOLOR2_PROVENANCE.commit, PIN);
  assert.equal(adapter.TINYCOLOR2_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.TINYCOLOR2_PROVENANCE.nested, {});
  assert.equal(adapter.default, tinycolor);
  assert.equal(tinycolor, raw);
});

test("R-774 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/tinycolor2/package.json"));
  assert.equal(upstream.name, "tinycolor2");
  assert.equal(upstream.version, "1.4.2");
  assert.equal(typeof upstream.license === "string" ? upstream.license : upstream.license?.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), []);
});

test("R-774 adapter: fixed hex, rgb, hsl, named colours, alpha, invalid input, mixing, WCAG contrast and readability", async () => {
  await (function fixedTinycolor() {
    assert.equal(tinycolor("#ff0000").toHexString(), "#ff0000");
    assert.equal(tinycolor("rgb(255, 0, 0)").toHexString(), "#ff0000");
    assert.equal(tinycolor("hsl(120, 100%, 50%)").toHexString(), "#00ff00");
    assert.deepEqual(tinycolor("#000000").toRgb(), {r: 0, g: 0, b: 0, a: 1});
    assert.deepEqual(tinycolor("rgba(255, 0, 0, 0.5)").toRgb(), {r: 255, g: 0, b: 0, a: 0.5});
    assert.equal(tinycolor("red").toName(), "red");
    assert.equal(tinycolor("notacolor").isValid(), false);
    assert.equal(tinycolor("notacolor").toHexString(), "#000000");
    assert.equal(tinycolor("#fff").toHexString(), "#ffffff");
    assert.equal(tinycolor("#abc").toHexString(), "#aabbcc");
    assert.equal(tinycolor.equals("red", "ff0000"), true);
    assert.equal(tinycolor.equals("red", "blue"), false);
    assert.equal(tinycolor.fromRatio({r: 1, g: 0, b: 0}).toHexString(), "#ff0000");
    assert.equal(tinycolor.mix("#ff0000", "#0000ff", 50).toHexString(), "#800080");
    assert.equal(tinycolor({h: 0, s: 1, v: 1}).toHexString(), "#ff0000");
    assert.ok(Math.abs(tinycolor.readability("#000000", "#ffffff") - 21) < 1e-12);
    assert.equal(tinycolor.isReadable("#000000", "#ffffff"), true);
    assert.equal(tinycolor.isReadable("#777777", "#ffffff", {level: "AAA", size: "small"}), false);
    assert.equal(tinycolor.isReadable("#000000", "#111111"), false);
    assert.equal(tinycolor.mostReadable("#000000", ["#111111", "#ffffff"]).toHexString(), "#ffffff");
  })();
});

test("R-774 property: 400 seeded colours match raw vendor and explicit hex, rgb, luminance and contrast models", async () => {
  await (function propertyTinycolor() {
    function toHex(r, g, b) {
      return "#" + [r, g, b].map((value) => value.toString(16).padStart(2, "0")).join("");
    }
    function luminance(r, g, b) {
      function linear(channel) {
        const value = channel / 255;
        return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
      }
      return (0.2126 * linear(r)) + (0.7152 * linear(g)) + (0.0722 * linear(b));
    }
    const random = seeded(774);
    for (let i = 0; i < 400; i += 1) {
      const r = Math.floor(random() * 256);
      const g = Math.floor(random() * 256);
      const b = Math.floor(random() * 256);
      const kind = i % 4;
      const hex = toHex(r, g, b);
      const input = kind === 0 ? {r, g, b} : kind === 1 ? hex : kind === 2 ? `rgb(${r}, ${g}, ${b})` : hex.toUpperCase();
      const r2 = Math.floor(random() * 256);
      const g2 = Math.floor(random() * 256);
      const b2 = Math.floor(random() * 256);
      const second = toHex(r2, g2, b2);
      const actual = tinycolor(input);
      const rawColor = raw(input);
      assert.equal(actual.isValid(), true, "valid " + i);
      assert.equal(actual.toHexString(), hex, "hex model " + i);
      assert.deepEqual(actual.toRgb(), {r, g, b, a: 1}, "rgb model " + i);
      assert.deepEqual(actual.toRgb(), rawColor.toRgb(), "raw rgb " + i);
      assert.deepEqual(actual.toHsl(), rawColor.toHsl(), "raw hsl " + i);
      assert.deepEqual(actual.toHsv(), rawColor.toHsv(), "raw hsv " + i);
      assert.equal(actual.toRgbString(), rawColor.toRgbString(), "raw rgb string " + i);
      const lum = luminance(r, g, b);
      assert.ok(Math.abs(actual.getLuminance() - lum) < 1e-12, "luminance model " + i);
      assert.ok(Math.abs(rawColor.getLuminance() - lum) < 1e-12, "raw luminance " + i);
      assert.ok(Math.abs(actual.getBrightness() - ((299 * r) + (587 * g) + (114 * b)) / 1000) < 1e-12, "brightness model " + i);
      const otherLum = luminance(r2, g2, b2);
      const ratio = (Math.max(lum, otherLum) + 0.05) / (Math.min(lum, otherLum) + 0.05);
      assert.ok(Math.abs(tinycolor.readability(input, second) - ratio) < 1e-9, "readability model " + i);
      assert.ok(Math.abs(raw.readability(input, second) - ratio) < 1e-9, "raw readability " + i);
      const level = i % 2 === 0 ? "AA" : "AAA";
      const size = i % 3 === 0 ? "large" : "small";
      const threshold = level === "AAA" ? (size === "small" ? 7 : 4.5) : (size === "small" ? 4.5 : 3);
      assert.equal(tinycolor.isReadable(input, second, {level, size}), ratio >= threshold, "isReadable " + i);
      assert.equal(tinycolor.equals(input, second), hex === second, "equals " + i);
      assert.equal(raw.equals(input, second), hex === second, "raw equals " + i);
    }
  })();
});

test("R-774 call-site wiring: render.js imports the tinycolor2 adapter for luminance and contrast", () => {
  const source = read("packages/avante-engine-sdk/src/render.js");
  assert.match(source, /import \{ tinycolor \} from "\.\/tinycolor2\.js";/);
  assert.match(source, /tinycolor\(hex\)/);
  assert.match(source, /tinycolor\.readability\(a, b\)/);
  assert.doesNotMatch(source, /channelLuminance|hex-rgb\.js/);
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/tinycolor2.js" || rel.startsWith("scripts/test-")) continue;
    if (/vendor\/tinycolor2|src\/tinycolor2\.js|["']\.\/tinycolor2\.js["']/.test(read(rel))) refs += 1;
  }
  assert.equal(refs, 2, "two production JavaScript files import the adapter");
  const captions = read("packages/avante-engine-sdk/src/captions.js");
  assert.match(captions, /import \{ tinycolor \} from "\.\/tinycolor2\.js";/);
  assert.match(captions, /tinycolor\.readability\(/);
  assert.doesNotMatch(captions, /function luminance/);
  assert.match(read("docs/absorb-tinycolor2.md"), /2 existing production call sites were changed/);
  assert.match(read("docs/absorb-tinycolor2.md"), /nothing can\s+be safely halved/);
});

test("R-774 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/tinycolor2/tinycolor.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/tinycolor2.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/tinycolor2/tinycolor.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-tinycolor2.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-tinycolor2.md"), /No browser\s+run was made/);
});

test("R-774 embedded mirror: adapter and vendor colour conversion and WCAG contrast outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-tinycolor2-embedded-"));
  try {
    const manifest = build({ out, revision: "r774-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/tinycolor2.js",
      "vendor/tinycolor2/tinycolor.js",
      "vendor/tinycolor2/package.json",
      "vendor/tinycolor2/LICENSE",
      "vendor/tinycolor2/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/tinycolor2.js")).href);
      await (function embeddedTinycolor(embedded) {
    assert.equal(embedded.tinycolor("#ff0000").toHexString(), "#ff0000");
    assert.equal(embedded.tinycolor("hsl(120, 100%, 50%)").toHexString(), "#00ff00");
    assert.deepEqual(embedded.tinycolor("rgba(255, 0, 0, 0.5)").toRgb(), {r: 255, g: 0, b: 0, a: 0.5});
    assert.ok(Math.abs(embedded.tinycolor.readability("#000000", "#ffffff") - 21) < 1e-12);
    assert.equal(embedded.default, embedded.tinycolor);
    assert.equal(embedded.TINYCOLOR2_PROVENANCE.version, "1.4.2");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
