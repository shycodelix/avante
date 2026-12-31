#!/usr/bin/env node
/* R-780: whole MIT leeoniya/uDSV 0.7.3 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/udsv.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/udsv/dist/uDSV.cjs.js")).href)).default;
const { udsv } = adapter;

const PIN = "c11a444b26419b5a3c4db9c5c5400a4328e7741b";
const LICENSE_SHA = "4ebb5c3e1e70e45ca531bcb89444b03379eebc41bea88ef29ef9ec8ed891b07d";
const PUBLISHED = {
  "LICENSE": "4ebb5c3e1e70e45ca531bcb89444b03379eebc41bea88ef29ef9ec8ed891b07d",
  "README.md": "4a08f04f03ae873e3e381ddb3ca5b536dc0193af1d72046e71650ba26928bae7",
  "dist/uDSV.cjs.js": "c38088dba92cbaf11ebc44b5de432e3920707095d3eb6c1cabdac75f783146ce",
  "dist/uDSV.d.ts": "08f5fe826991fa6950e5220975f04cea1e87a64cfe9dd11959fbd95b0dd32501",
  "dist/uDSV.iife.js": "f8c2daaa7ad1eb45bcb8c0c7cd80e756a880c3215e621426b556b87b7357487a",
  "dist/uDSV.iife.min.js": "229eda0baca7491309cdc569c1aad2aa403ac49ff1ee932c7da4821872bf0bf9",
  "dist/uDSV.mjs": "cdafe427002ac90fc56a51e8c4349dab7f92f014390bdeb359069278f51f9fcf",
  "package.json": "9578c08e5e07c2f6ebdf6e8250c717a03791c4aad9d5257d9b82c05d27b23fe2"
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

test("R-780 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/udsv/LICENSE"), true);
  assert.equal(sha256(read("vendor/udsv/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/udsv/LICENSE"), /MIT License|The MIT License/i);
  const entry = readRegistry().repos.find((repo) => repo.name === "udsv");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/leeoniya/uDSV");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "0.7.3");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 99);
  assert.equal(entry.bytes, 498816);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/udsv/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "dist/uDSV.cjs.js": "0".repeat(64) } } }), [
    "vendor/udsv/dist/uDSV.cjs.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "udsv");
  assert.ok(licence);
  assert.equal(licence.name, "udsv 0.7.3");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/leeoniya/uDSV/blob/c11a444b26419b5a3c4db9c5c5400a4328e7741b/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/udsv/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /udsv 0\.7\.3/);
  assert.equal(adapter.UDSV_PROVENANCE.version, "0.7.3");
  assert.equal(adapter.UDSV_PROVENANCE.commit, PIN);
  assert.equal(adapter.UDSV_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.UDSV_PROVENANCE.nested, {});
  assert.equal(adapter.default, udsv);
  assert.equal(udsv, raw);
});

test("R-780 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/udsv/package.json"));
  assert.equal(upstream.name, "udsv");
  assert.equal(upstream.version, "0.7.3");
  assert.equal(typeof upstream.license === "string" ? upstream.license : upstream.license?.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build","test"]);
});

test("R-780 adapter: fixed CSV parsing, quoted fields, typing, tab delimiter, custom column parser and empty input", async () => {
  await (function fixedUdsv() {
    const csv = 'id,name,score,active\n1,"A, B",30,true\n2,"Say ""hi""",0,false\n3,"line\nbreak",99,true';
    const schema = udsv.inferSchema(csv, { col: ",", row: "\n", encl: '"' });
    assert.deepEqual(schema.cols.map((col) => col.type), ["n", "s", "n", "b:true"]);
    const parser = udsv.initParser(schema);
    assert.deepEqual(parser.stringArrs(csv), [["1", "A, B", "30", "true"], ["2", 'Say "hi"', "0", "false"], ["3", "line\nbreak", "99", "true"]]);
    assert.deepEqual(parser.stringObjs(csv), [{ id: "1", name: "A, B", score: "30", active: "true" }, { id: "2", name: 'Say "hi"', score: "0", active: "false" }, { id: "3", name: "line\nbreak", score: "99", active: "true" }]);
    const expectedTyped = [{ id: 1, name: "A, B", score: 30, active: true }, { id: 2, name: 'Say "hi"', score: 0, active: false }, { id: 3, name: "line\nbreak", score: 99, active: true }];
    assert.deepEqual(parser.typedObjs(csv), expectedTyped);
    assert.deepEqual(raw.initParser(raw.inferSchema(csv, { col: ",", row: "\n", encl: '"' })).typedObjs(csv), expectedTyped);
    assert.deepEqual(parser.stringArrs(""), []);
    assert.deepEqual(parser.typedObjs(""), []);
    const tabCsv = "a\tb\n1\t2\n";
    assert.deepEqual(udsv.initParser(udsv.inferSchema(tabCsv, { col: "\t", row: "\n", encl: "" })).stringObjs(tabCsv), [{ a: "1", b: "2" }]);
    const customCsv = "a,b\n1,x-y\n";
    const customSchema = udsv.inferSchema(customCsv, { col: ",", row: "\n", encl: "" });
    customSchema.cols[1].parse = (text) => text.split("-");
    assert.deepEqual(udsv.initParser(customSchema).typedObjs(customCsv), [{ a: 1, b: ["x", "y"] }]);
    const plain = "a,b\n1,2\n";
    assert.deepEqual(udsv.initParser(udsv.inferSchema(plain)).typedObjs(plain), [{ a: 1, b: 2 }]);
  })();
});

test("R-780 property: 400 seeded CSV inputs match raw vendor and explicit typed and string models", async () => {
  await (function propertyUdsv() {
    const random = seeded(780);
    const namesPool = ["Alice", "Bob, Jr.", 'Say "hi"', "line\nbreak", "Zoë", "plain"];
    for (let i = 0; i < 400; i += 1) {
      const count = 1 + Math.floor(random() * 5);
      const rows = [];
      for (let r = 0; r < count; r += 1) {
        const id = Math.floor(random() * 10000);
        const name = namesPool[Math.floor(random() * namesPool.length)] + " " + Math.floor(random() * 100);
        const score = Math.floor(random() * 1000);
        const active = random() < 0.5;
        rows.push({ id, name, score, active });
      }
      const enc = (value) => {
        const text = String(value);
        return /[",\n\r]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
      };
      const header = ["id", "name", "score", "active"];
      const csv = [header.join(","), ...rows.map((row) => [row.id, row.name, row.score, row.active].map(enc).join(","))].join("\n") + "\n";
      const opts = { col: ",", row: "\n", encl: '"' };
      const rawParser = raw.initParser(raw.inferSchema(csv, opts));
      const adapterParser = udsv.initParser(udsv.inferSchema(csv, opts));
      const actual = adapterParser.typedObjs(csv);
      assert.deepEqual(actual, rawParser.typedObjs(csv), "raw typed parity " + i);
      assert.deepEqual(actual, rows, "typed model " + i);
      const actualStrings = adapterParser.stringObjs(csv);
      assert.deepEqual(actualStrings, rawParser.stringObjs(csv), "raw string parity " + i);
      const expectedStrings = rows.map((row) => ({ id: String(row.id), name: row.name, score: String(row.score), active: String(row.active) }));
      assert.deepEqual(actualStrings, expectedStrings, "string model " + i);
    }
  })();
});

test("R-780 call-site evaluation: artifacts.js imports the udsv adapter for CSV parsing", () => {
  const source = read("packages/avante-engine-sdk/src/artifacts.js");
  assert.match(source, /import \{ udsv \} from "\.\/udsv\.js";/);
  assert.doesNotMatch(source, /let quoted = false/);
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/udsv.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/udsv|src\/udsv\.js|["']\.\/udsv\.js["']/.test(text)) refs += 1;
  }
  assert.equal(refs, 1, "one production JavaScript imports the adapter");
  assert.match(read("docs/absorb-udsv.md"), /1 existing production call site was changed/);
  assert.match(read("docs/absorb-udsv.md"), /nothing can be safely halved/);
});

test("R-780 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/udsv/dist/uDSV.cjs.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/udsv.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/udsv/dist/uDSV.cjs.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-udsv.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-udsv.md"), /No browser\s+run was made/);
});

test("R-780 embedded mirror: adapter and vendor CSV parsing and type inference outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-udsv-embedded-"));
  try {
    const manifest = build({ out, revision: "r780-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/udsv.js",
      "vendor/udsv/dist/uDSV.cjs.js",
      "vendor/udsv/package.json",
      "vendor/udsv/LICENSE",
      "vendor/udsv/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/udsv.js")).href);
      await (function embeddedUdsv(embedded) {
    const csv = "a,b\n1,2\n";
    const parser = embedded.udsv.initParser(embedded.udsv.inferSchema(csv));
    assert.deepEqual(parser.typedObjs(csv), [{ a: 1, b: 2 }]);
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
