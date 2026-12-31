#!/usr/bin/env node
/* R-740: whole MIT sindresorhus/cli-boxes 4.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/cli-boxes.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/cli-boxes/index.js")).href)).default;
const { cliBoxes } = adapter;

const PIN = "2ec47ff9e5cdb7792939073af98d47896c643609";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "boxes.json": "506331849736795807ef217fa3cb7e9cfd9437e5500e605f946b19b899ecf8b1",
  "index.d.ts": "5556c27f9dbe69e6630122e2381a2b4207ba0f2c7d6cd70208714146ec953a43",
  "index.js": "f34bfc2b997515fe300ee1b615eb6c07f4b75caa44f6223534ee13c6ae9515d3",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "e828a190ada82d3c813b82fed435db4161d57661d99548fb645d7272e5d5f16b",
  "readme.md": "947c179cb6ae0f76be815083deea64e819aa1c0235833c0cadf92d1936f7ec14"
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

test("R-740 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/cli-boxes/license"), true);
  assert.equal(sha256(read("vendor/cli-boxes/license")), LICENSE_SHA);
  assert.match(read("vendor/cli-boxes/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "cli-boxes");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/cli-boxes");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 8221);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/cli-boxes/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/cli-boxes/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "cli-boxes");
  assert.ok(licence);
  assert.equal(licence.name, "cli-boxes 4.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/cli-boxes/blob/2ec47ff9e5cdb7792939073af98d47896c643609/license");
  assert.deepEqual(licence.paths, ["vendor/cli-boxes/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /cli-boxes 4\.0\.1/);
  assert.equal(adapter.CLI_BOXES_PROVENANCE.version, "4.0.1");
  assert.equal(adapter.CLI_BOXES_PROVENANCE.commit, PIN);
  assert.equal(adapter.CLI_BOXES_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.CLI_BOXES_PROVENANCE.nested, {});
  assert.equal(adapter.default, cliBoxes);
  assert.equal(cliBoxes, raw);
});

test("R-740 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/cli-boxes/package.json"));
  assert.equal(upstream.name, "cli-boxes");
  assert.equal(upstream.version, "4.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["//test","test"]);
});

test("R-740 adapter: fixed box style keys, glyph sides and classic and arrow styles", async () => {
  await (function fixedCliBoxes() {
    assert.deepEqual(Object.keys(cliBoxes).sort(), ["arrow", "bold", "classic", "double", "doubleSingle", "round", "single", "singleDouble"]);
    assert.deepEqual(Object.keys(cliBoxes.round).sort(), ["bottom", "bottomLeft", "bottomRight", "left", "right", "top", "topLeft", "topRight"]);
    assert.equal(cliBoxes.single.topLeft, "┌");
    assert.equal(cliBoxes.single.topRight, "┐");
    assert.equal(cliBoxes.single.bottomRight, "┘");
    assert.equal(cliBoxes.single.bottomLeft, "└");
    assert.equal(cliBoxes.double.top, "═");
    assert.equal(cliBoxes.round.topLeft, "╭");
    assert.equal(cliBoxes.round.bottomRight, "╯");
    assert.equal(cliBoxes.bold.topLeft, "┏");
    assert.equal(cliBoxes.singleDouble.right, "║");
    assert.equal(cliBoxes.doubleSingle.top, "═");
    assert.equal(cliBoxes.classic.topLeft, "+");
    assert.equal(cliBoxes.classic.right, "|");
    assert.equal(cliBoxes.arrow.topLeft, "↘");
    assert.equal(cliBoxes.arrow.left, "→");
  })();
});

test("R-740 property: 400 seeded box glyph lookups match raw vendor and explicit box table", async () => {
  await (function propertyCliBoxes() {
    const sides = ["topLeft", "top", "topRight", "right", "bottomRight", "bottom", "bottomLeft", "left"];
    const table = {
      single: ["┌", "─", "┐", "│", "┘", "─", "└", "│"],
      double: ["╔", "═", "╗", "║", "╝", "═", "╚", "║"],
      round: ["╭", "─", "╮", "│", "╯", "─", "╰", "│"],
      bold: ["┏", "━", "┓", "┃", "┛", "━", "┗", "┃"],
      singleDouble: ["╓", "─", "╖", "║", "╜", "─", "╙", "║"],
      doubleSingle: ["╒", "═", "╕", "│", "╛", "═", "╘", "│"],
      classic: ["+", "-", "+", "|", "+", "-", "+", "|"],
      arrow: ["↘", "↓", "↙", "←", "↖", "↑", "↗", "→"]
    };
    const styles = Object.keys(table);
    const random = seeded(740);
    for (let i = 0; i < 400; i += 1) {
      const style = styles[Math.floor(random() * styles.length)];
      const sideIndex = Math.floor(random() * sides.length);
      const side = sides[sideIndex];
      const model = table[style][sideIndex];
      assert.equal(cliBoxes[style][side], raw[style][side], "raw parity " + i);
      assert.equal(cliBoxes[style][side], model, "model parity " + i);
      assert.equal(typeof model, "string", "glyph is a string " + i);
      assert.equal(model.length, 1, "glyph is one unit " + i);
      assert.deepEqual(Object.keys(raw[style]), sides, "side order " + style);
    }
  })();
});

test("R-740 call-site evaluation: no production cli-boxes adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/cli-boxes.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/cli-boxes|src\/cli-boxes\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-cli-boxes.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-cli-boxes.md"), /nothing can\s+be safely halved/);
});

test("R-740 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/cli-boxes/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/cli-boxes.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/cli-boxes/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-cli-boxes.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-cli-boxes.md"), /No browser\s+run was made/);
});

test("R-740 embedded mirror: adapter and vendor terminal box glyph lookup outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-cli-boxes-embedded-"));
  try {
    const manifest = build({ out, revision: "r740-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/cli-boxes.js",
      "vendor/cli-boxes/index.js",
      "vendor/cli-boxes/boxes.json",
      "vendor/cli-boxes/package.json",
      "vendor/cli-boxes/license",
      "vendor/cli-boxes/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/cli-boxes.js")).href);
      await (function embeddedCliBoxes(embedded) {
    assert.equal(embedded.cliBoxes.round.topLeft, "╭");
    assert.equal(embedded.cliBoxes.double.top, "═");
    assert.equal(embedded.default, embedded.cliBoxes);
    assert.equal(embedded.CLI_BOXES_PROVENANCE.version, "4.0.1");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
