#!/usr/bin/env node
/* R-716: whole MIT piecioshka/is-letter 2.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-letter.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-letter/src/index.js")).href)).default;
const rawEsm = (await import(pathToFileURL(join(ROOT, "vendor/is-letter/src/index.mjs")).href)).default;
const { isLetter } = adapter;

const PIN = "4132ad0381fbb22aa07ec69b43369ff5f950e790";
const LICENSE_SHA = "033be93f3155997694e041edd391f2d7b50cb27e886460176bb4d2f5f6a4ec6e";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "cdfd747865f4fee39bb5876af83e34ba9b91a4beaecd8d53328b80a836b97a92",
  "package.json": "d1ed8417d774c3f5ef3ff90d7179c62f7069d1d51ac004641169b7a267a185b8",
  "src/index.d.mts": "82ded660c25a3a067cb4ba766925a482110aa6f3e9b6f43c66e02ace2dce4f09",
  "src/index.d.ts": "a152e6836ea38e1ebee085b8d58aee244d43d147b0114cbbc88e7371ff5106d6",
  "src/index.js": "bcb4632e019836efcb8913f297b3487424a59cd716efcb888eaf3f1318768152",
  "src/index.mjs": "8e1875320ebedc194b940f9c7657632d577d05694cf3564e69a6d096037f00e4",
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

function explicitMatch(value) {
  return typeof value === "string" && /^\p{L}$/u.test(value.normalize("NFC"));
}

test("R-716 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-letter/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-letter/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-letter/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-letter");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/piecioshka/is-letter");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 79631);
  for (const expected of ["src/index.js", "src/index.mjs", "package.json", "README.md", "LICENSE", "src/index.spec.js", "package-lock.json", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-letter/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "src/index.js": "0".repeat(64) } } }), [
    "vendor/is-letter/src/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-letter");
  assert.ok(licence);
  assert.equal(licence.name, "is-letter 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/piecioshka/is-letter/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-letter/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-letter 2\.0\.0/);
  assert.equal(adapter.IS_LETTER_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.IS_LETTER_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_LETTER_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_LETTER_PROVENANCE.nested, {});
  assert.equal(adapter.default, isLetter);
  assert.equal(isLetter, raw);
  assert.equal(rawEsm, raw);
});

test("R-716 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-letter/package.json"));
  assert.equal(upstream.name, "is-letter");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["coverage", "test"]);
});

test("R-716 adapter: fixed single-letter kinds and rejection", () => {
  for (const value of ["a", "A", "é", "e\u0301", "a\u0328", "ą", "ß", "Ω"]) {
    assert.equal(isLetter(value), true, JSON.stringify(value));
  }
  for (const value of ["ab", "", "1", " ", "a1", "\u0301", "😀", null, undefined, 1, 0, true, false, {}, [], /x/, Symbol("x")]) {
    assert.equal(isLetter(value), false, JSON.stringify(value));
  }
});

test("R-716 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(716);
  const values = [
    "a", "A", "é", "e\u0301", "a\u0328", "ą", "ß", "Ω", "ab", "", "1", " ", "a1", "\u0301", "😀",
    "z", "Z", "ñ", "n\u0303", "Ж", "中", "٠", "١", null, undefined, 1, 0, true, false, {}, [], /x/, Symbol("x"),
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const before = value;
    const actual = isLetter(value);
    assert.equal(actual, raw(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isLetter(value), actual, `repeatable result ${i}`);
    assert.equal(value, before, `input not mutated ${i}`);
  }
});

test("R-716 call-site evaluation: no production is-letter adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-letter.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-letter|src\/is-letter\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-letter.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-letter.md"), /nothing can\s+be safely halved/);
});

test("R-716 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  for (const rel of ["vendor/is-letter/src/index.js", "vendor/is-letter/src/index.mjs"]) {
    const vendor = read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/, rel);
  }
  assert.match(read("vendor/is-letter/src/index.js"), /\\p\{L\}/);
  const adapterText = read("packages/avante-engine-sdk/src/is-letter.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/is-letter\/src\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-letter.md"), /browser-safe ESM\s+adapter/);
  assert.match(read("docs/absorb-is-letter.md"), /No browser\s+run was made/);
});

test("R-716 embedded mirror: adapter and vendor check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-letter-embedded-"));
  try {
    const manifest = build({ out, revision: "r716-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-letter.js", "vendor/is-letter/src/index.js",
      "vendor/is-letter/package.json", "vendor/is-letter/LICENSE",
      "vendor/is-letter/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-letter.js")).href);
      assert.equal(embedded.isLetter("a"), true);
      assert.equal(embedded.default("ab"), false);
      assert.equal(embedded.IS_LETTER_PROVENANCE.version, "2.0.0");
      assert.equal(embedded.default, embedded.isLetter);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
