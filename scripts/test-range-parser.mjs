#!/usr/bin/env node
/* R-625: whole MIT jshttp/range-parser v2.0.0 vendor tree plus published dist,
   separate browser-safe adapter, call-site counterexample, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/range-parser.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/range-parser/dist/index.js")).href);
const { parse, format, combineRanges } = adapter;

const PIN = "a493aad9561a69c44e90051fa4d75d4ad48aed7c";
const LICENSE_SHA = "f655e6291356ec0de7a8f0e69f294961a2cea86678ec94588be1e6a492e278ab";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "68a9830767f72f03dce1411101342fa9626139ab1f68a37ea173dd06c01b481a",
  "package.json": "6d6ec82c35ceb68eef7fb6e0273abe6138aed9b0f3654b61cc270234d367a3d3",
  "dist/index.d.ts": "efd89b0edf7dd829fd0888dafef3c031045451b7c50e0089f1d84fac4e7275e9",
  "dist/index.js": "8db35f1f3a20bb7ae06cc0937fb7d7ebfa58f9ab4bae2898277442c7a01745ea",
  "dist/index.js.map": "9e1e888a5ff5beedb4c3dabb0701c7166a065800804e6a9626b38681b9c2a79d",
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

test("R-625 vendor: whole pinned MIT range-parser repo plus published dist, licence, notices and provenance", () => {
  assert.equal(exists("vendor/range-parser/LICENSE"), true);
  assert.equal(sha256(read("vendor/range-parser/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/range-parser/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "range-parser");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jshttp/range-parser");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 19);
  assert.equal(entry.bytes, 175359);
  for (const expected of ["src/index.ts", "dist/index.js", "dist/index.js.map", "package.json", "test", "AVANTE-PROVENANCE.md"].filter((x) => x !== "test")) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(typeof entry.files["src/index.spec.ts"], "string");
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "dist/index.js": "0".repeat(64) } } }), [
    "vendor/range-parser/dist/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/range-parser/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "range-parser");
  assert.ok(licence);
  assert.equal(licence.name, "range-parser 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jshttp/range-parser/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/range-parser/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /range-parser 2\.0\.0/);
  assert.equal(adapter.RANGE_PARSER_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.RANGE_PARSER_PROVENANCE.commit, PIN);
  assert.equal(adapter.RANGE_PARSER_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.RANGE_PARSER_PROVENANCE.nested, {});
});

test("R-625 upstream pin: MIT licence, zero deps/peers/optional, upstream prepare hook and no install hook", () => {
  const upstream = JSON.parse(read("vendor/range-parser/package.json"));
  assert.equal(upstream.name, "range-parser");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports, "./dist/index.js");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  assert.equal(upstream.scripts.prepare, "ts-scripts install && npm run build");
  for (const hook of ["preinstall", "install", "postinstall"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-625 adapter: fixed parse/format/combineRanges behavior and exact errors", () => {
  assert.deepEqual(parse(100, "bytes=0-49"), { code: 0, type: "bytes", ranges: [{ start: 0, end: 49 }] });
  assert.deepEqual(parse(100, "bytes=0-0,-1"), { code: 0, type: "bytes", ranges: [{ start: 0, end: 0 }, { start: 99, end: 99 }] });
  assert.deepEqual(parse(100, "bytes=0-0,-1,50-99"), { code: 0, type: "bytes", ranges: [{ start: 0, end: 0 }, { start: 99, end: 99 }, { start: 50, end: 99 }] });
  assert.deepEqual(parse(100, "bytes=0-9, 20-29"), { code: 0, type: "bytes", ranges: [{ start: 0, end: 9 }, { start: 20, end: 29 }] });
  assert.deepEqual(parse(100, "bytes=-25"), { code: 0, type: "bytes", ranges: [{ start: 75, end: 99 }] });
  assert.deepEqual(parse(100, "bytes=50-"), { code: 0, type: "bytes", ranges: [{ start: 50, end: 99 }] });
  assert.deepEqual(parse(100, "bytes=0-999"), { code: 0, type: "bytes", ranges: [{ start: 0, end: 99 }] });
  assert.deepEqual(parse(100, "bytes=0-9, 50-"), { code: 0, type: "bytes", ranges: [{ start: 0, end: 9 }, { start: 50, end: 99 }] });
  assert.deepEqual(parse(100, "bytes=50-20"), { code: 1, type: "bytes", ranges: [] });
  assert.deepEqual(parse(100, "bytes=abc"), { code: 1, type: "bytes", ranges: [] });
  assert.deepEqual(parse(100, "bytes=-"), { code: 1, type: "bytes", ranges: [] });
  assert.deepEqual(parse(100, "bytes=0-0,500-600"), { code: 2, type: "bytes", ranges: [{ start: 0, end: 0 }] });
  assert.deepEqual(parse(100, "bytes=0-0,50-70,55-90,80-90"), { code: 0, type: "bytes", ranges: [{ start: 0, end: 0 }, { start: 50, end: 70 }, { start: 55, end: 90 }, { start: 80, end: 90 }] });
  assert.deepEqual(parse(100, "bytes=0-0,50-70,55-90,80-90"), { code: 0, type: "bytes", ranges: [{ start: 0, end: 0 }, { start: 50, end: 70 }, { start: 55, end: 90 }, { start: 80, end: 90 }] });
  assert.deepEqual(parse(100, "items=0-9, 20-29"), { code: 0, type: "items", ranges: [{ start: 0, end: 9 }, { start: 20, end: 29 }] });
  assert.deepEqual(parse(100, "bytes=0-0,"), { code: 0, type: "bytes", ranges: [{ start: 0, end: 0 }] });
  assert.deepEqual(parse(100, "bytes=,0-0"), { code: 0, type: "bytes", ranges: [{ start: 0, end: 0 }] });
  assert.deepEqual(parse(100, "bytes="), { code: 1, type: "bytes", ranges: [] });
  assert.deepEqual(parse(100, "0-49"), { code: 1, type: "", ranges: [] });
  assert.deepEqual(parse(0, "bytes=-1"), { code: 0, type: "bytes", ranges: [] });
  for (const bad of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, NaN, "100"]) assert.throws(() => parse(bad, "bytes=0-1"), { name: "TypeError", message: `Invalid size: ${bad}` });
  assert.equal(format({ type: "bytes", ranges: [{ start: 0, end: 9 }, { start: 20, end: 29 }] }), "bytes=0-9,20-29");
  assert.equal(format({ type: "bytes", ranges: [{ start: 0, end: 0 }] }), "bytes=0-0");
  assert.throws(() => format({ type: "", ranges: [{ start: 0, end: 0 }] }), { name: "TypeError", message: "Invalid range type" });
  assert.throws(() => format({ type: "bytes=", ranges: [{ start: 0, end: 0 }] }), { name: "TypeError", message: "Invalid range type" });
  assert.throws(() => format({ type: "bytes", ranges: [] }), { name: "TypeError", message: "At least one range is required" });
  for (const badRange of [{ start: -1, end: 0 }, { start: 1, end: 0 }, { start: 0.5, end: 1 }, { start: 0, end: 1.5 }]) {
    assert.throws(() => format({ type: "bytes", ranges: [badRange] }), { name: "TypeError", message: "Invalid range" });
  }
  assert.deepEqual(combineRanges([{ start: 0, end: 0 }, { start: 50, end: 70 }, { start: 55, end: 90 }, { start: 80, end: 90 }]), [
    { start: 0, end: 0, index: 0 }, { start: 50, end: 90, index: 1 },
  ]);
  assert.deepEqual(combineRanges([]), []);
  assert.deepEqual(combineRanges([{ start: 10, end: 12 }, { start: 0, end: 3 }]), [{ start: 10, end: 12, index: 0 }, { start: 0, end: 3, index: 1 }]);
});

test("R-625 property: 300 seeded Range headers match raw vendor output and keep parse invariants", () => {
  const random = seeded(625);
  const pieces = ["bytes", "items", "0", "1", "9", "99", "-", ",", " ", "\t", "a", "="];
  for (let i = 0; i < 300; i += 1) {
    const size = Math.floor(random() * 200);
    const length = Math.floor(random() * 28);
    let header = "";
    for (let j = 0; j < length; j += 1) header += pieces[Math.floor(random() * pieces.length)];
    if (random() < 0.5) header = `bytes=${header}`;
    const a = parse(size, header);
    assert.deepEqual(a, raw.parse(size, header), JSON.stringify([size, header]));
    assert.ok([0, 1, 2, 3].includes(a.code));
    assert.equal(typeof a.type, "string");
    assert.ok(Array.isArray(a.ranges));
    for (const r of a.ranges) {
      assert.ok(Number.isInteger(r.start) && Number.isInteger(r.end));
      assert.ok(r.start <= r.end);
    }
    assert.deepEqual(parse(size, header), a);
    assert.notEqual(parse(size, header), a);
    if (a.ranges.length > 0 && a.code === 0) {
      const text = format({ type: a.type || "bytes", ranges: a.ranges });
      assert.match(text, /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+=\d+-\d+(,\d+-\d+)*$/);
    }
  }
});

test("R-625 call-site evaluation: artifacts.js A1 parseRange is not an HTTP Range parser and no adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/range-parser.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/range-parser|src\/range-parser\.js|range-parser|combineRanges/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript uses range-parser");
  const artifacts = read("packages/avante-engine-sdk/src/artifacts.js");
  assert.match(artifacts, /function parseRange\(range\)/);
  assert.match(artifacts, /\{ c1, r1, c2, r2 \} = parseRange\(range\)/);
  assert.deepEqual(parse(100, "bytes=0-9"), { code: 0, type: "bytes", ranges: [{ start: 0, end: 9 }] });
  assert.match(read("docs/absorb-range-parser.md"), /0 existing production call sites were changed/);
  assert.match(read("docs/absorb-range-parser.md"), /Nothing can be\s+safely halved/);
});

test("R-625 browser boundary: adapter and published dist runtime are plain ESM with no Node API", () => {
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/range-parser.js").replace(/\/\*[\s\S]*?\*\//g, ""), /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  const source = read("vendor/range-parser/dist/index.js").replace(/^\/\/# sourceMappingURL=.*$/gm, "");
  assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  assert.match(source, /export\s+(?:function|\{)/);
  assert.match(read("docs/absorb-range-parser.md"), /No browser build or browser run was made\s+here/);
});

test("R-625 embedded mirror: adapter and vendor ESM parse ranges outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-range-parser-embedded-"));
  try {
    const manifest = build({ out, revision: "r625-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/range-parser.js", "vendor/range-parser/dist/index.js", "vendor/range-parser/package.json",
      "vendor/range-parser/LICENSE", "vendor/range-parser/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/range-parser.js")).href);
      assert.deepEqual(embedded.parse(100, "bytes=0-49"), { code: 0, type: "bytes", ranges: [{ start: 0, end: 49 }] });
      assert.equal(embedded.format({ type: "bytes", ranges: [{ start: 0, end: 9 }] }), "bytes=0-9");
      assert.equal(embedded.RANGE_PARSER_PROVENANCE.version, "2.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
