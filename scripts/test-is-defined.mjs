#!/usr/bin/env node
/* R-710: whole MIT bendrucker/is-defined 1.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-defined.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-defined/index.js")).href);
const { isDefined } = adapter;

const PIN = "a3ade5699a985aee44aa6583e3677ab26ada3147";
const LICENSE_SHA = "f057f36739d53d228a746de4440c1e0c644ecde06d6beab45337d39c9d12a393";
const PUBLISHED = {
  "index.js": "51007e2a671bff0769b71662ec770f8f309a6cbd2a6b87d29ad89260faf19ff6",
  "license": LICENSE_SHA,
  "package.json": "553ed471fe859c3957ee9fea645bfde67fb41cb1a19e9975a1310e00c9f656f0",
  "readme.md": "86ada3261ff631a6cb89ab9b81cdf50f07c2ac59dc23d12d5a02e1f45e9d6d6c",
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

function explicitMatch(identifier) {
  return "typeof " + identifier + ' !== "undefined"';
}

test("R-710 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-defined/license"), true);
  assert.equal(sha256(read("vendor/is-defined/license")), LICENSE_SHA);
  assert.match(read("vendor/is-defined/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-defined");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/bendrucker/is-defined");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 3348);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-defined/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-defined/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-defined");
  assert.ok(licence);
  assert.equal(licence.name, "is-defined 1.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/bendrucker/is-defined/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-defined/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-defined 1\.0\.0/);
  assert.equal(adapter.IS_DEFINED_PROVENANCE.version, "1.0.0");
  assert.equal(adapter.IS_DEFINED_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_DEFINED_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_DEFINED_PROVENANCE.nested, {});
  assert.equal(adapter.default, isDefined);
  assert.equal(isDefined, raw.default);
});

test("R-710 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-defined/package.json"));
  assert.equal(upstream.name, "is-defined");
  assert.equal(upstream.version, "1.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-710 adapter: fixed identifier text and source-string shape", () => {
  assert.equal(isDefined("x"), 'typeof x !== "undefined"');
  assert.equal(isDefined("foo.bar"), 'typeof foo.bar !== "undefined"');
  assert.equal(isDefined("__name"), 'typeof __name !== "undefined"');
  assert.equal(isDefined(""), 'typeof  !== "undefined"');
  assert.equal(isDefined(1), 'typeof 1 !== "undefined"');
  assert.equal(isDefined(null), 'typeof null !== "undefined"');
  assert.equal(isDefined(undefined), 'typeof undefined !== "undefined"');
  assert.equal(isDefined(true), 'typeof true !== "undefined"');
  assert.equal(typeof isDefined("x"), "string");
});

test("R-710 property: 400 seeded values match raw vendor and explicit predicate text", () => {
  const random = seeded(710);
  const values = [
    "x", "foo", "foo.bar", "a b", "", "typeof", "null", "undefined", "0",
    1, 0, null, undefined, true, false, [], {}, [1], () => {},
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const actual = isDefined(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "string", `string result ${i}`);
    assert.equal(isDefined(value), actual, `repeatable result ${i}`);
  }
});

test("R-710 call-site evaluation: no production is-defined adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-defined.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-defined|src\/is-defined\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-defined.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-defined.md"), /nothing can\s+be safely halved/);
});

test("R-710 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-defined/index.js");
  assert.match(vendor, /module\.exports = function isDefined/);
  assert.doesNotMatch(vendor, /(?:require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-defined.js");
  assert.match(adapterText, /vendor\/is-defined\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-defined.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-defined.md"), /No browser\s+run was made/);
});

test("R-710 embedded mirror: adapter and vendor CJS check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-defined-embedded-"));
  try {
    const manifest = build({ out, revision: "r710-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-defined.js", "vendor/is-defined/index.js",
      "vendor/is-defined/package.json", "vendor/is-defined/license",
      "vendor/is-defined/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-defined.js")).href);
      assert.equal(embedded.isDefined("x"), 'typeof x !== "undefined"');
      assert.equal(embedded.default("x"), 'typeof x !== "undefined"');
      assert.equal(embedded.IS_DEFINED_PROVENANCE.version, "1.0.0");
      assert.equal(embedded.default, embedded.isDefined);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
