#!/usr/bin/env node
/* R-790: whole MIT BinaryMuse/toml-node 5.0.1 vendor tree, Node-only adapter,
   fail-before/pass-after Cargo.toml version and feature parsing property tests,
   real engine call sites and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/toml.js")).href);
const { parseToml, cargoPackageVersion, cargoFeatures } = adapter;

const PIN = "9ebfa698682500bbd30ce28e612ecc0208d9f70e";
const LICENSE_SHA = "655fd92753bf55d35c30781173e8d6e6baaf9e1b6c8bb3d49ad742de1f9fb2f8";
const PUBLISHED = {
  "index.js": "a852aecec75bb4bebabe9c0c7e72fb9c76bba5fc243779f8f55cfe941447be1a",
  "index.d.ts": "037b5e57ee8910417c054074a392f07e231a8a34a688775b0e228ab08ae1d124",
  "lib/parser.js": "abded3d2542a0fa90f52c8090d91a064c057c0bb018f6b2a96220a8ac9c880df",
  "lib/compiler.js": "2dafd594ed278792c7714bf21e0cc3e71a3022786c431969625e40985dd85632",
  "package.json": "1f94bc81f0c21b217d7f456759f65f5f88110dd7ab2c28960df524c33c1c097b",
  LICENSE: LICENSE_SHA,
};

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const SIGNATURE_SAMPLE = `[dependencies.serde]
version = "1.0.0"

[package]
name = "demo"
version = "0.2.130"
`;

const FEATURE_SAMPLE = `[features]
"bindings" = ["dep:wasm-bindgen"]
default = [
]
tier-low = []
`;

function oldCrateVersion(text) {
  const match = text.match(/^\s*version\s*=\s*"([^"]+)"/m);
  return match ? match[1] : null;
}

function oldFeatureParse(text) {
  const declared = [];
  let inFeatures = false;
  let defaultLine = null;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("[")) {
      inFeatures = trimmed === "[features]";
      continue;
    }
    if (!inFeatures || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const name = trimmed.slice(0, trimmed.indexOf("=")).trim();
    declared.push(name);
    if (name === "default") defaultLine = trimmed.slice(trimmed.indexOf("=") + 1).trim();
  }
  return { declared, defaultLine };
}

test("R-790 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/toml/LICENSE"), true);
  assert.equal(sha256(read("vendor/toml/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/toml/LICENSE"), /Copyright \(c\) 2012 Michelle Tilley/);
  const registry = readRegistry();
  assert.equal(registry.repos.length, 281);
  const entry = registry.repos.find((repo) => repo.name === "toml");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/BinaryMuse/toml-node");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "5.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.date, "2027-01-01");
  assert.equal(entry.count, 30);
  assert.equal(entry.bytes, 215288);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/toml/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/toml/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches pinned hash");
  for (const value of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(read("vendor/toml/AVANTE-PROVENANCE.md").includes(value), "provenance names " + value);
  }
  const licences = JSON.parse(read("licenses.json"));
  assert.equal(licences.entries.length, 342);
  const licence = licences.entries.find((item) => item.id === "toml");
  assert.ok(licence);
  assert.equal(licence.name, "toml 5.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/BinaryMuse/toml-node/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/toml/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /toml 5\.0\.1/);
  assert.equal(adapter.TOML_PROVENANCE.version, "5.0.1");
  assert.equal(adapter.TOML_PROVENANCE.commit, PIN);
  assert.equal(adapter.TOML_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.TOML_PROVENANCE.nested, {});
  assert.equal(typeof adapter.default.parse, "function");
});

test("R-790 upstream pin: MIT licence, zero runtime deps/peers/optional, no install hook", () => {
  const upstream = JSON.parse(read("vendor/toml/package.json"));
  assert.equal(upstream.name, "toml");
  assert.equal(upstream.version, "5.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "prepare", "prepack", "prepublish"]) {
    assert.equal(upstream.scripts[hook], undefined, hook + " hook");
  }
  assert.equal(upstream.scripts.prepublishOnly, "npm run build");
  assert.deepEqual(Object.keys(upstream.devDependencies || {}).sort(), ["@js-temporal/polyfill", "peggy"]);
});

test("R-790 fail-before/pass-after: old regex returns the dependency version; TOML parser returns [package].version", () => {
  assert.equal(oldCrateVersion(SIGNATURE_SAMPLE), "1.0.0", "fail-before: old regex takes the first version in the file");
  assert.equal(cargoPackageVersion(SIGNATURE_SAMPLE), "0.2.130", "pass-after: parser reads [package].version");
  assert.equal(cargoPackageVersion(`[package]\nname = "demo"\n`), null, "absent package version is null");
});

test("R-790 fail-before/pass-after: old line parser misses quoted features and multi-line empty default; TOML parser reads both", () => {
  const before = oldFeatureParse(FEATURE_SAMPLE);
  assert.equal(before.declared.includes("bindings"), false, "fail-before: quoted feature name keeps its quotes");
  assert.notEqual(before.defaultLine, "[]", "fail-before: multi-line default is not the text []");
  const after = cargoFeatures(FEATURE_SAMPLE);
  assert.deepEqual(after.bindings, ["dep:wasm-bindgen"]);
  assert.deepEqual(after.default, []);
  assert.deepEqual(after["tier-low"], []);
  assert.equal(Object.hasOwn(cargoFeatures(`[package]\nname = "x"\n`), "default"), false);
});

test("R-790 seeded property: package version and [features] table always win over seeded decoys", () => {
  const rng = seeded(790);
  let oldRegexFailed = 0;
  for (let round = 0; round < 16; round += 1) {
    const packageVersion = `0.${round}.${1 + Math.floor(rng() * 90)}`;
    const decoyVersion = `9.${round}.${1 + Math.floor(rng() * 90)}`;
    const dependencyFirst = rng() < 0.5;
    const featureName = `feature-${round}`;
    const quotedName = rng() < 0.5 ? `"${featureName}"` : featureName;
    const packageBlock = `[package]\nname = "demo-${round}"\nversion = "${packageVersion}"\n`;
    const dependencyBlock = `[dependencies.serde]\nversion = "${decoyVersion}"\n`;
    const text = `${dependencyFirst ? dependencyBlock + "\n" + packageBlock : packageBlock + "\n" + dependencyBlock}\n[features]\n${quotedName} = ["dep:wasm-bindgen"]\ndefault = [\n]\n`;
    assert.equal(cargoPackageVersion(text), packageVersion, `round ${round}`);
    const features = cargoFeatures(text);
    assert.deepEqual(features[featureName], ["dep:wasm-bindgen"], `round ${round}`);
    assert.deepEqual(features.default, [], `round ${round}`);
    if (oldCrateVersion(text) !== packageVersion) oldRegexFailed += 1;
  }
  assert.ok(oldRegexFailed > 0, "seeded property includes fail-before cases for the old regex");
});

test("R-790 call sites: engine scripts import the TOML adapter and keep no hand-written parser", () => {
  const sync = read("scripts/sync-avante.mjs");
  const budget = read("scripts/check-wasm-budget.mjs");
  assert.match(sync, /import \{ cargoPackageVersion \} from "\.\.\/packages\/avante-engine-sdk\/src\/toml\.js";/);
  assert.match(sync, /return cargoPackageVersion\(readFileSync\(join\(ROOT, relative\), "utf8"\)\);/);
  assert.doesNotMatch(sync, /\.match\(\/\^\\s\*version/);
  assert.match(budget, /import \{ cargoFeatures \} from "\.\.\/packages\/avante-engine-sdk\/src\/toml\.js";/);
  assert.match(budget, /const features = cargoFeatures\(readFileSync\(CRATE, "utf8"\)\);/);
  assert.doesNotMatch(budget, /let inFeatures = false;/);
  assert.doesNotMatch(budget, /defaultLine !== "\[\]"/);
});

test("R-790 embedded mirror: adapter and vendor toml work outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-toml-embedded-"));
  try {
    const manifest = build({ out, revision: "r790-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/toml.js",
      "vendor/toml/index.js",
      "vendor/toml/lib/parser.js",
      "vendor/toml/lib/compiler.js",
      "vendor/toml/package.json",
      "vendor/toml/LICENSE",
      "vendor/toml/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/toml.js")).href);
      assert.equal(embedded.cargoPackageVersion(SIGNATURE_SAMPLE), "0.2.130");
      assert.deepEqual(embedded.cargoFeatures(FEATURE_SAMPLE).bindings, ["dep:wasm-bindgen"]);
      assert.equal(embedded.parseToml(`[package]\nversion = "1.2.3"\n`).package.version, "1.2.3");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
