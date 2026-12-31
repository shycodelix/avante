#!/usr/bin/env node
/* R-738: whole MIT chalk/ansi-styles 7.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/ansi-styles.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/ansi-styles/index.js")).href)).default;
const { ansiStyles } = adapter;

const PIN = "c1c3dd4e017a2938807aaff0d361f46d086aeab7";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "09ec9006e2cea3d5ed9eb1129d3fdcce68a25dcfec953b02cef8c42c00987ee9",
  "index.js": "3e1556c01c17b95070535b48557145f34def2a6bc9ea08dcf084b65ae4b94779",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "92a894fcb47437489c71bbf2a8a62783644fea46819be4a8325261e8534873bc",
  "readme.md": "1574d382f0a386ab2deaf58c99ff42424f872bfae68f87afc4186412231fb003"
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

test("R-738 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/ansi-styles/license"), true);
  assert.equal(sha256(read("vendor/ansi-styles/license")), LICENSE_SHA);
  assert.match(read("vendor/ansi-styles/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "ansi-styles");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/chalk/ansi-styles");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "7.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 17);
  assert.equal(entry.bytes, 273881);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/ansi-styles/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/ansi-styles/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "ansi-styles");
  assert.ok(licence);
  assert.equal(licence.name, "ansi-styles 7.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/chalk/ansi-styles/blob/c1c3dd4e017a2938807aaff0d361f46d086aeab7/license");
  assert.deepEqual(licence.paths, ["vendor/ansi-styles/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /ansi-styles 7\.0\.0/);
  assert.equal(adapter.ANSI_STYLES_PROVENANCE.version, "7.0.0");
  assert.equal(adapter.ANSI_STYLES_PROVENANCE.commit, PIN);
  assert.equal(adapter.ANSI_STYLES_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ANSI_STYLES_PROVENANCE.nested, {});
  assert.equal(adapter.default, ansiStyles);
  assert.equal(ansiStyles, raw);
});

test("R-738 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/ansi-styles/package.json"));
  assert.equal(upstream.name, "ansi-styles");
  assert.equal(upstream.version, "7.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["screenshot","test"]);
});

test("R-738 adapter: fixed style codes, aliases, underline colors and color conversions", async () => {
  await (function fixedAnsiStyles() {
    assert.equal(ansiStyles.reset.open, "\u001B[0m");
    assert.equal(ansiStyles.reset.close, "\u001B[0m");
    assert.equal(ansiStyles.bold.open, "\u001B[1m");
    assert.equal(ansiStyles.bold.close, "\u001B[22m");
    assert.equal(ansiStyles.red.open, "\u001B[31m");
    assert.equal(ansiStyles.red.close, "\u001B[39m");
    assert.equal(ansiStyles.bgBlue.open, "\u001B[44m");
    assert.equal(ansiStyles.bgBlue.close, "\u001B[49m");
    assert.equal(ansiStyles.gray.open, ansiStyles.blackBright.open);
    assert.equal(ansiStyles.gray.close, ansiStyles.blackBright.close);
    assert.equal(ansiStyles.underlineDouble.open, "\u001B[4:2m");
    assert.equal(ansiStyles.underlineDouble.close, "\u001B[24m");
    assert.equal(ansiStyles.underlineRed.open, "\u001B[58;5;1m");
    assert.equal(ansiStyles.underlineRed.close, "\u001B[59m");
    assert.equal(ansiStyles.rgbToAnsi256(255, 0, 0), 196);
    assert.equal(ansiStyles.ansi256ToAnsi(196), 91);
    assert.deepEqual(ansiStyles.hexToRgb("#ff8000"), [255, 128, 0]);
    assert.equal(ansiStyles.rgbToAnsi(255, 0, 0), 91);
    assert.equal(ansiStyles.hexToAnsi("#ff0000"), 91);
    assert.equal(Object.keys(ansiStyles).includes("red"), true);
    assert.equal(Object.keys(ansiStyles).includes("color"), false);
    assert.equal(ansiStyles.red.open + "x" + ansiStyles.red.close, "\u001B[31mx\u001B[39m");
  })();
});

test("R-738 property: 400 seeded style lookups match raw vendor and explicit SGR model", async () => {
  await (function propertyAnsiStyles() {
    const table = {
      reset: [0, 0], bold: [1, 22], dim: [2, 22], italic: [3, 23], underline: [4, 24],
      overline: [53, 55], inverse: [7, 27], hidden: [8, 28], strikethrough: [9, 29],
      black: [30, 39], red: [31, 39], green: [32, 39], yellow: [33, 39],
      blue: [34, 39], magenta: [35, 39], cyan: [36, 39], white: [37, 39],
      blackBright: [90, 39], redBright: [91, 39], greenBright: [92, 39], yellowBright: [93, 39],
      blueBright: [94, 39], magentaBright: [95, 39], cyanBright: [96, 39], whiteBright: [97, 39],
      bgBlack: [40, 49], bgRed: [41, 49], bgGreen: [42, 49], bgYellow: [43, 49],
      bgBlue: [44, 49], bgMagenta: [45, 49], bgCyan: [46, 49], bgWhite: [47, 49],
      bgBlackBright: [100, 49], bgRedBright: [101, 49], bgGreenBright: [102, 49], bgYellowBright: [103, 49],
      bgBlueBright: [104, 49], bgMagentaBright: [105, 49], bgCyanBright: [106, 49], bgWhiteBright: [107, 49],
      underlineBlack: ["58;5;0", 59], underlineRed: ["58;5;1", 59], underlineGreen: ["58;5;2", 59],
      underlineYellow: ["58;5;3", 59], underlineBlue: ["58;5;4", 59], underlineMagenta: ["58;5;5", 59],
      underlineCyan: ["58;5;6", 59], underlineWhite: ["58;5;7", 59], underlineBlackBright: ["58;5;8", 59],
      underlineRedBright: ["58;5;9", 59], underlineGreenBright: ["58;5;10", 59], underlineYellowBright: ["58;5;11", 59],
      underlineBlueBright: ["58;5;12", 59], underlineMagentaBright: ["58;5;13", 59], underlineCyanBright: ["58;5;14", 59],
      underlineWhiteBright: ["58;5;15", 59]
    };
    const names = Object.keys(table);
    const random = seeded(738);
    for (let i = 0; i < 400; i += 1) {
      const name = names[Math.floor(random() * names.length)];
      const [openCode, closeCode] = table[name];
      const model = { open: "\u001B[" + openCode + "m", close: "\u001B[" + closeCode + "m" };
      assert.deepEqual(ansiStyles[name], raw[name], "raw parity " + i + " " + name);
      assert.deepEqual(ansiStyles[name], model, "model parity " + i + " " + name);
      const text = "s" + i;
      assert.equal(ansiStyles[name].open + text + ansiStyles[name].close, model.open + text + model.close, "wrap " + i);
    }
  })();
});

test("R-738 call-site evaluation: no production ansi-styles adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/ansi-styles.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/ansi-styles|src\/ansi-styles\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-ansi-styles.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-ansi-styles.md"), /nothing can\s+be safely halved/);
});

test("R-738 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/ansi-styles/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/ansi-styles.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/ansi-styles/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-ansi-styles.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-ansi-styles.md"), /No browser\s+run was made/);
});

test("R-738 embedded mirror: adapter and vendor ANSI style lookup outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-ansi-styles-embedded-"));
  try {
    const manifest = build({ out, revision: "r738-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/ansi-styles.js",
      "vendor/ansi-styles/index.js",
      "vendor/ansi-styles/package.json",
      "vendor/ansi-styles/license",
      "vendor/ansi-styles/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/ansi-styles.js")).href);
      await (function embeddedAnsiStyles(embedded) {
    assert.equal(embedded.ansiStyles.red.open, "\u001B[31m");
    assert.equal(embedded.ansiStyles.bgBlue.open, "\u001B[44m");
    assert.equal(embedded.default, embedded.ansiStyles);
    assert.equal(embedded.ANSI_STYLES_PROVENANCE.version, "7.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
