#!/usr/bin/env node
/* R-646: whole MIT sindresorhus/shebang-regex v4.0.0 vendor tree,
   separate browser-safe adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/shebang-regex.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/shebang-regex/index.js")).href);
const { shebangRegex } = adapter;

const PIN = "a2e85dfd79f7c6d45b2d63ba4989d245e5f8b64a";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "b7eb19670f3b140017a569f26968ab0006bc6b4325f005b403626edf77c1f217",
  "package.json": "48834a563449da1dbb5ab50808caefedac1c4f444b1891d76ee23d9d3909fe75",
  "index.js": "b48109f8a536fb8fa7280a37b1dcc2576a702527da33fd8cb0c15a643a3898ab",
  "index.d.ts": "0e9e232f3d9e848d761cab6a108aafe83a0895d74e43bcba431c1c07771ac347",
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
    else if (/\.(?:m?js|cjs)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

test("R-646 vendor: whole pinned MIT shebang-regex repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/shebang-regex/license"), true);
  assert.equal(sha256(read("vendor/shebang-regex/license")), LICENSE_SHA);
  assert.match(read("vendor/shebang-regex/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "shebang-regex");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/shebang-regex");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 5110);
  for (const expected of ["index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/shebang-regex/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/shebang-regex/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "shebang-regex");
  assert.ok(licence);
  assert.equal(licence.name, "shebang-regex 4.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/shebang-regex/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/shebang-regex/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /shebang-regex 4\.0\.0/);
  assert.equal(adapter.SHEBANG_REGEX_PROVENANCE.version, "4.0.0");
  assert.equal(adapter.SHEBANG_REGEX_PROVENANCE.commit, PIN);
  assert.equal(adapter.SHEBANG_REGEX_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.SHEBANG_REGEX_PROVENANCE.nested, {});
  assert.equal(adapter.default, shebangRegex);
  assert.equal(shebangRegex, raw.default);
  assert.ok(shebangRegex instanceof RegExp);
});

test("R-646 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/shebang-regex/package.json"));
  assert.equal(upstream.name, "shebang-regex");
  assert.equal(upstream.version, "4.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports, "./index.js");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-646 adapter: fixed matching, capture and line-terminator behavior", () => {
  assert.equal(shebangRegex.source, "^#!(.*)");
  assert.equal(shebangRegex.flags, "");
  assert.equal(shebangRegex.test('#!/usr/bin/env node\nconsole.log("unicorns");'), true);
  assert.equal(shebangRegex.exec("#!/usr/bin/env node")[1], "/usr/bin/env node");
  assert.equal(shebangRegex.test("#!"), true);
  assert.equal(shebangRegex.exec("#!")[1], "");
  assert.equal(shebangRegex.test("#!/bin/sh\r\necho hi"), true);
  assert.equal(shebangRegex.exec("#!/bin/sh\r\necho hi")[1], "/bin/sh");
  assert.equal(shebangRegex.test("#!/bin/sh\u2028echo hi"), true);
  assert.equal(shebangRegex.exec("#!/bin/sh\u2028echo hi")[1], "/bin/sh");
  assert.equal(shebangRegex.test("#!/bin/sh\u2029echo hi"), true);
  assert.equal(shebangRegex.exec("#!/bin/sh\u2029echo hi")[1], "/bin/sh");
  assert.equal(shebangRegex.test("#!/bin/sh\n#!/bin/bash"), true);
  assert.equal(shebangRegex.exec("#!/bin/sh\n#!/bin/bash")[1], "/bin/sh");
  for (const value of [" #!/bin/sh", "\uFEFF#!/bin/sh", "echo #!/bin/sh", "node", "", "#!/bin/sh".replace("#", "_"), 123, null, undefined, true, [], {}]) {
    assert.equal(shebangRegex.test(value), false, `expected false for ${String(value)}`);
  }
  assert.equal(shebangRegex.test({ toString: () => "#!/bin/sh" }), true);
  for (let i = 0; i < 5; i += 1) assert.equal(shebangRegex.test("#!/bin/sh"), true, "no stateful lastIndex");
  assert.equal(shebangRegex.lastIndex, 0);
});

test("R-646 property: 400 seeded inputs match raw vendor and anchored shebang invariant", () => {
  const random = seeded(646);
  const lineTerminators = [10, 13, 0x2028, 0x2029].map((code) => String.fromCharCode(code)).join("");
  const prefixes = ["", "", "", "#!", "#!", " #!", "\uFEFF#!", "#!/", "x#!", "\n#!"];
  const chars = ["a", "b", "/", " ", "#", "!", "-", ".", "n", "o", "d", "e", "\t", "\r", "\n", "\u2028", "\u2029", "0", "1"];
  for (let i = 0; i < 400; i += 1) {
    const prefix = prefixes[Math.floor(random() * prefixes.length)];
    const length = Math.floor(random() * 24);
    let tail = "";
    for (let j = 0; j < length; j += 1) tail += chars[Math.floor(random() * chars.length)];
    const value = prefix + tail;
    const actual = shebangRegex.exec(value);
    const expected = raw.default.exec(value);
    const anchored = new RegExp("^#!([^" + lineTerminators + "]*)").exec(value);
    assert.equal(shebangRegex.test(value), value.startsWith("#!"), `test for ${JSON.stringify(value)}`);
    assert.equal(shebangRegex.test(value), actual !== null, "test agrees with exec");
    assert.equal(actual === null, expected === null, `raw match parity for ${JSON.stringify(value)}`);
    assert.deepEqual(actual === null ? null : actual[1], expected === null ? null : expected[1]);
    assert.equal(anchored !== null, value.startsWith("#!"), `independent anchored invariant match for ${JSON.stringify(value)}`);
    assert.equal(actual === null ? null : actual[1], anchored === null ? null : anchored[1], `capture for ${JSON.stringify(value)}`);
    assert.equal(shebangRegex.lastIndex, 0);
  }
});

test("R-646 call-site evaluation: no production shebang adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/shebang-regex.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/shebang-regex|src\/shebang-regex\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-shebang-regex.md"), /0 existing production call sites\s+were changed/);
  assert.match(read("docs/absorb-shebang-regex.md"), /nothing can be safely halved/);
});

test("R-646 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  for (const rel of ["packages/avante-engine-sdk/src/shebang-regex.js", "vendor/shebang-regex/index.js"]) {
    const source = read(rel).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/, rel);
  }
  assert.match(read("vendor/shebang-regex/index.js"), /export default shebangRegex/);
  assert.match(read("docs/absorb-shebang-regex.md"), /No browser build or browser run was made here/);
});

test("R-646 embedded mirror: adapter and vendor ESM match shebangs outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-shebang-regex-embedded-"));
  try {
    const manifest = build({ out, revision: "r646-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/shebang-regex.js", "vendor/shebang-regex/index.js", "vendor/shebang-regex/package.json",
      "vendor/shebang-regex/license", "vendor/shebang-regex/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/shebang-regex.js")).href);
      assert.equal(embedded.shebangRegex.test('#!/usr/bin/env node\nconsole.log("unicorns");'), true);
      assert.equal(embedded.shebangRegex.exec("#!/usr/bin/env node")[1], "/usr/bin/env node");
      assert.equal(embedded.shebangRegex.test("not a shebang"), false);
      assert.equal(embedded.SHEBANG_REGEX_PROVENANCE.version, "4.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
