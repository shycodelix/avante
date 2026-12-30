#!/usr/bin/env node
/* R-685: whole MIT sindresorhus/is-fullwidth-code-point 3.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-fullwidth-code-point.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-fullwidth-code-point/index.js")).href);
const { isFullwidthCodePoint } = adapter;

const PIN = "80e5e314d86e5f76bd1b0573aa9d33e615a372db";
const LICENSE_SHA = "48da2f39e100d4085767e94966b43f4fa95ff6a0698fba57ed460914e35f94a0";
const PUBLISHED = {
  "index.d.ts": "9a3e6bdffd8335b7d29c1d578ef7411703c57d07aff959bda92b27110f868532",
  "index.js": "7db24c9c5d58273ba32eee1bec3dfebd393fdeddd0b5879ef01dc595476e6979",
  "license": LICENSE_SHA,
  "package.json": "5b48496ca129073ed44a677b777ea3b91366c8bc228bc75fe858749a78ac1a32",
  "readme.md": "17df4cd59773b379650f1d15fb4e4333a1c7ff9e391a91b99961f65eed39384a",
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

function inRange(value, lo, hi) {
  return value >= lo && value <= hi;
}

function explicitPredicate(cp) {
  if (Number.isNaN(cp)) return false;
  return cp >= 0x1100 && (
    inRange(cp, 0x1100, 0x115F) || cp === 0x2329 || cp === 0x232A ||
    (inRange(cp, 0x2E80, 0x3247) && cp !== 0x303F) ||
    inRange(cp, 0x3250, 0x4DBF) || inRange(cp, 0x4E00, 0xA4C6) ||
    inRange(cp, 0xA960, 0xA97C) || inRange(cp, 0xAC00, 0xD7A3) ||
    inRange(cp, 0xF900, 0xFAFF) || inRange(cp, 0xFE10, 0xFE19) ||
    inRange(cp, 0xFE30, 0xFE6B) || inRange(cp, 0xFF01, 0xFF60) ||
    inRange(cp, 0xFFE0, 0xFFE6) || inRange(cp, 0x1B000, 0x1B001) ||
    inRange(cp, 0x1F200, 0x1F251) || inRange(cp, 0x20000, 0x3FFFD)
  );
}

test("R-685 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-fullwidth-code-point/license"), true);
  assert.equal(sha256(read("vendor/is-fullwidth-code-point/license")), LICENSE_SHA);
  assert.match(read("vendor/is-fullwidth-code-point/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-fullwidth-code-point");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-fullwidth-code-point");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 6474);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-fullwidth-code-point/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-fullwidth-code-point/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-fullwidth-code-point");
  assert.ok(licence);
  assert.equal(licence.name, "is-fullwidth-code-point 3.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-fullwidth-code-point/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-fullwidth-code-point/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-fullwidth-code-point 3\.0\.0/);
  assert.equal(adapter.IS_FULLWIDTH_CODE_POINT_PROVENANCE.version, "3.0.0");
  assert.equal(adapter.IS_FULLWIDTH_CODE_POINT_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_FULLWIDTH_CODE_POINT_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_FULLWIDTH_CODE_POINT_PROVENANCE.nested, {});
  assert.equal(adapter.default, isFullwidthCodePoint);
  assert.equal(isFullwidthCodePoint, raw.default);
});

test("R-685 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-fullwidth-code-point/package.json"));
  assert.equal(upstream.name, "is-fullwidth-code-point");
  assert.equal(upstream.version, "3.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-685 adapter: fixed ASCII, range boundaries, excluded joiners, NaN and non-finite values", () => {
  for (const cp of [0x41, 0x1160, 0x232B, 0x303F, 0x3248, 0x4DBF + 1, 0xA4C6 + 1, 0xD7A3 + 1, 0xFB00, 0xFE1A, 0xFE6C, 0xFF61, 0xFFE7, 0x1B002, 0x1F252, 0x3FFFE, NaN, Infinity, -1]) {
    assert.equal(isFullwidthCodePoint(cp), false, `false ${cp}`);
  }
  for (const cp of [0x1100, 0x115F, 0x2329, 0x232A, 0x2E80, 0x3000, 0x3250, 0x4E00, 0xA4C6, 0xAC00, 0xD7A3, 0xF900, 0xFAFF, 0xFE10, 0xFE19, 0xFE30, 0xFE6B, 0xFF01, 0xFF60, 0xFFE0, 0xFFE6, 0x1B000, 0x1B001, 0x1F200, 0x1F251, 0x20000, 0x3FFFD]) {
    assert.equal(isFullwidthCodePoint(cp), true, `true ${cp}`);
  }
});

test("R-685 property: 400 seeded code points match raw vendor and explicit range boundaries", () => {
  const random = seeded(685);
  const edges = [0x1100, 0x115F, 0x2329, 0x232A, 0x303F, 0x4E00, 0x1F200, 0x20000, 0x3FFFD];
  for (let i = 0; i < 400; i += 1) {
    let cp;
    if (i % 17 === 0) cp = edges[Math.floor(random() * edges.length)] + (random() < 0.5 ? -1 : 1);
    else if (i % 29 === 0) cp = NaN;
    else if (i % 31 === 0) cp = Infinity;
    else cp = Math.floor(random() * 0x40000) - 4;
    const actual = isFullwidthCodePoint(cp);
    assert.equal(actual, raw.default(cp), `raw parity ${i}`);
    assert.equal(actual, explicitPredicate(cp), `explicit predicate parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isFullwidthCodePoint(cp), actual, `repeatable result ${i}`);
  }
});

test("R-685 call-site evaluation: no production is-fullwidth-code-point adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-fullwidth-code-point.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-fullwidth-code-point|src\/is-fullwidth-code-point\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-fullwidth-code-point.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-fullwidth-code-point.md"), /nothing can\s+be safely halved/);
});

test("R-685 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-fullwidth-code-point/index.js");
  assert.match(vendor, /module\.exports = isFullwidthCodePoint/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-fullwidth-code-point.js");
  assert.match(adapterText, /vendor\/is-fullwidth-code-point\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-fullwidth-code-point.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-fullwidth-code-point.md"), /No browser\s+run was made/);
});

test("R-685 embedded mirror: adapter and vendor CJS check widths outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-fullwidth-code-point-embedded-"));
  try {
    const manifest = build({ out, revision: "r685-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-fullwidth-code-point.js", "vendor/is-fullwidth-code-point/index.js",
      "vendor/is-fullwidth-code-point/package.json", "vendor/is-fullwidth-code-point/license",
      "vendor/is-fullwidth-code-point/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-fullwidth-code-point.js")).href);
      assert.equal(embedded.isFullwidthCodePoint(0x4E00), true);
      assert.equal(embedded.default(0x41), false);
      assert.equal(embedded.IS_FULLWIDTH_CODE_POINT_PROVENANCE.version, "3.0.0");
      assert.equal(embedded.default, embedded.isFullwidthCodePoint);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
