#!/usr/bin/env node
/* R-781: whole MIT sergeyt/parse-diff 0.15.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/parse-diff.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/parse-diff/index.js")).href)).default;
const { parseDiff } = adapter;

const PIN = "c10205db32333b87fb0d8eba00a3b0fe9a2a223e";
const LICENSE_SHA = "9faef03817b1db602f1d31db7c6bd87598e485565b2a82aa975c5ce5d1efa001";
const PUBLISHED = {
  ".github/workflows/ci.yml": "f1e7a090d9df9dc9bbd5d65b213f564b927480e7f4e11bcc0fda2b88b715447e",
  ".nvmrc": "20d2add851bf39edcc6b5e830930f962db7e19dffa2cab8610eed551eda6c302",
  ".prettierrc.yaml": "103fb7acbc138b4a7af8e3d7858697156973095509ce23078ae1c9818425852e",
  ".release-it.json": "b53d645c2f595ed60f829a5f904264f2a2a4379f36c8841639aea1750e1b1117",
  "LICENSE": "9faef03817b1db602f1d31db7c6bd87598e485565b2a82aa975c5ce5d1efa001",
  "README.md": "492c75c8da368d0523a17e60582f7a5103b16d2fc2b5f6c94e832289687dc1cd",
  "__tests__/parse.spec.ts": "2c99bdf5e9b89af55b13fb466ef493ff2369ff69215de936ba479b2513cba794",
  "biome.json": "704e3853bdee24a3f9b3086bfae46cac185d7e7b059897f9b067619bac308ce5",
  "index.d.ts": "908ff0c723be7fbe178c748e88c9d3c06b1398039acc80f44683d5965389ac91",
  "index.js": "645e5e21127b0b03a5dfb43b334db9354b931944fb47d5a56cabd5ee69c5e530",
  "index.ts": "2c187ee3f6bd08b5111db89bf400577c4d46313a823f37d9408f631e575a16b4",
  "package.json": "ac9a9413e397b7f447a97e704c03051a4381504b08afde6e6b2025f281486f84",
  "tsconfig.build.json": "e4b9b467c6a6c5c42d331aff5aad42056bb4fd5799597b03074c5232f2b223b7",
  "tsconfig.json": "4f210fe8fa736857da251c40634b2b2c84c34b4e2075f7f33bae335d8ee3364b"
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

test("R-781 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/parse-diff/LICENSE"), true);
  assert.equal(sha256(read("vendor/parse-diff/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/parse-diff/LICENSE"), /MIT License|The MIT License/i);
  const entry = readRegistry().repos.find((repo) => repo.name === "parse-diff");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sergeyt/parse-diff");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "0.15.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 17);
  assert.equal(entry.bytes, 103040);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/parse-diff/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/parse-diff/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "parse-diff");
  assert.ok(licence);
  assert.equal(licence.name, "parse-diff 0.15.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sergeyt/parse-diff/blob/c10205db32333b87fb0d8eba00a3b0fe9a2a223e/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/parse-diff/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /parse-diff 0\.15\.0/);
  assert.equal(adapter.PARSE_DIFF_PROVENANCE.version, "0.15.0");
  assert.equal(adapter.PARSE_DIFF_PROVENANCE.commit, PIN);
  assert.equal(adapter.PARSE_DIFF_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.PARSE_DIFF_PROVENANCE.nested, {});
  assert.equal(adapter.default, parseDiff);
  assert.equal(parseDiff, raw);
});

test("R-781 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/parse-diff/package.json"));
  assert.equal(upstream.name, "parse-diff");
  assert.equal(upstream.version, "0.15.0");
  assert.equal(typeof upstream.license === "string" ? upstream.license : upstream.license?.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build","build:js","build:types","ci","lint","lint:fix","pretest","test","typecheck"]);
});

test("R-781 adapter: fixed unified diff parsing, statistics, new and deleted files, binary marker and empty input", async () => {
  await (function fixedParseDiff() {
    const sample = "diff --git a/a.txt b/a.txt\nindex 1111111..2222222 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -1,2 +1,2 @@\n one\n-two\n+TWO\n";
    const files = parseDiff(sample);
    assert.deepEqual(files, raw(sample));
    assert.equal(files.length, 1);
    assert.equal(files[0].from, "a.txt");
    assert.equal(files[0].to, "a.txt");
    assert.equal(files[0].deletions, 1);
    assert.equal(files[0].additions, 1);
    assert.equal(files[0].chunks.length, 1);
    assert.equal(files[0].chunks[0].oldStart, 1);
    assert.equal(files[0].chunks[0].oldLines, 2);
    assert.equal(files[0].chunks[0].newStart, 1);
    assert.equal(files[0].chunks[0].newLines, 2);
    assert.deepEqual(files[0].chunks[0].changes.map((change) => change.type), ["normal", "del", "add"]);
    assert.equal(files[0].chunks[0].changes[0].ln1, 1);
    assert.equal(files[0].chunks[0].changes[0].ln2, 1);
    assert.equal(files[0].chunks[0].changes[1].ln, 2);
    assert.equal(files[0].chunks[0].changes[2].ln, 2);
    assert.deepEqual(parseDiff(""), []);
    assert.deepEqual(parseDiff("   \n\t\n"), []);
    const added = parseDiff("diff --git a/new.txt b/new.txt\nnew file mode 100644\n--- /dev/null\n+++ b/new.txt\n@@ -0,0 +1,1 @@\n+hello\n");
    assert.equal(added.length, 1);
    assert.equal(added[0].new, true);
    assert.equal(added[0].from, "/dev/null");
    assert.equal(added[0].to, "new.txt");
    assert.equal(added[0].additions, 1);
    assert.equal(added[0].deletions, 0);
    const deleted = parseDiff("diff --git a/old.txt b/old.txt\ndeleted file mode 100644\n--- a/old.txt\n+++ /dev/null\n@@ -1,1 +0,0 @@\n-bye\n");
    assert.equal(deleted.length, 1);
    assert.equal(deleted[0].deleted, true);
    assert.equal(deleted[0].from, "old.txt");
    assert.equal(deleted[0].to, "/dev/null");
    assert.equal(deleted[0].deletions, 1);
    const binary = parseDiff("diff --git a/x.bin b/x.bin\nBinary files a/x.bin and b/x.bin differ\n");
    assert.equal(binary.length, 1);
    assert.equal(binary[0].binary, true);
  })();
});

test("R-781 property: 400 seeded unified diffs match raw vendor and explicit file, hunk and change model", async () => {
  await (function propertyParseDiff() {
    const random = seeded(781);
    for (let i = 0; i < 400; i += 1) {
      const path = "src/file" + (i % 23) + ".txt";
      const contextCount = Math.floor(random() * 3);
      const delCount = 1 + Math.floor(random() * 3);
      const addCount = 1 + Math.floor(random() * 3);
      const oldStart = 1 + Math.floor(random() * 30);
      const newStart = 1 + Math.floor(random() * 30);
      const oldLines = contextCount + delCount;
      const newLines = contextCount + addCount;
      const lines = [];
      const changes = [];
      let oldLine = oldStart;
      let newLine = newStart;
      for (let c = 0; c < contextCount; c += 1) {
        const text = "ctx" + i + "_" + c;
        lines.push(" " + text);
        changes.push({ type: "normal", normal: true, ln1: oldLine, ln2: newLine, content: " " + text });
        oldLine += 1;
        newLine += 1;
      }
      for (let d = 0; d < delCount; d += 1) {
        const text = "del" + i + "_" + d;
        lines.push("-" + text);
        changes.push({ type: "del", del: true, ln: oldLine, content: "-" + text });
        oldLine += 1;
      }
      for (let a = 0; a < addCount; a += 1) {
        const text = "add" + i + "_" + a;
        lines.push("+" + text);
        changes.push({ type: "add", add: true, ln: newLine, content: "+" + text });
        newLine += 1;
      }
      const hunkContent = "@@ -" + oldStart + "," + oldLines + " +" + newStart + "," + newLines + " @@";
      const diff = "diff --git a/" + path + " b/" + path + "\n--- a/" + path + "\n+++ b/" + path + "\n" + hunkContent + "\n" + lines.join("\n") + "\n";
      const expected = [{ chunks: [{ content: hunkContent, changes, oldStart, oldLines, newStart, newLines }], deletions: delCount, additions: addCount, from: path, to: path }];
      const actual = parseDiff(diff);
      assert.deepEqual(actual, raw(diff), "raw parity " + i);
      assert.deepEqual(actual, expected, "model " + i);
    }
  })();
});

test("R-781 call-site evaluation: no production parse-diff adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/parse-diff.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/parse-diff|src\/parse-diff\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-parse-diff.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-parse-diff.md"), /nothing can\s+be safely halved/);
});

test("R-781 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/parse-diff/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/parse-diff.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/parse-diff/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-parse-diff.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-parse-diff.md"), /No browser\s+run was made/);
});

test("R-781 embedded mirror: adapter and vendor unified diff parsing and statistics outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-parse-diff-embedded-"));
  try {
    const manifest = build({ out, revision: "r781-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/parse-diff.js",
      "vendor/parse-diff/index.js",
      "vendor/parse-diff/package.json",
      "vendor/parse-diff/LICENSE",
      "vendor/parse-diff/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/parse-diff.js")).href);
      await (function embeddedParseDiff(embedded) {
    const sample = "--- a/a.txt\n+++ b/a.txt\n@@ -1,1 +1,1 @@\n-old\n+new\n";
    const files = embedded.parseDiff(sample);
    assert.equal(files.length, 1);
    assert.equal(files[0].from, "a.txt");
    assert.equal(files[0].to, "a.txt");
    assert.equal(files[0].additions, 1);
    assert.equal(files[0].deletions, 1);
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
