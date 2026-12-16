// R-124 guard: every free asset pulled for Room 07 and the Kanda Street
// sandbox has one row in the absorb ledger with a source, a commercial-use
// licence and a sha256, and the generated ledger doc lists all of them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
const ledgerPath = new URL("registry/absorb-ledger.json", root);
const docPath = new URL("docs/ABSORB-LEDGER.md", root);
const ledger = JSON.parse(readFileSync(ledgerPath, "utf8"));
const doc = readFileSync(docPath, "utf8");
const assets = ledger.assets || [];
const ALLOWED = new Set(["CC0-1.0", "MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "0BSD", "Unlicense"]);
const SKILLS = [
  "build-a-cyberpunk-room",
  "build-readable-3d-books",
  "inspect-game-cartridges",
  "model-retro-consoles",
  "animate-a-station-sign",
];

test("the asset ledger has one complete row per file and per skill", () => {
  assert.equal(assets.length, 52, "47 public asset files + 5 MengTo Room 07 skills");
  assert.equal(assets.filter((a) => a.licence === "CC0-1.0").length, 47);
  assert.equal(assets.filter((a) => a.licence === "MIT").length, 5);
  const names = new Set();
  for (const row of assets) {
    assert.ok(typeof row.name === "string" && row.name.trim(), `row name: ${JSON.stringify(row)}`);
    assert.ok(!names.has(row.name), `duplicate asset name: ${row.name}`);
    names.add(row.name);
    assert.match(row.source, /^(https:\/\/|this repository \(generated manifest\))/, `${row.name} has a source URL or generated-manifest note`);
    assert.ok(ALLOWED.has(row.licence), `${row.name} has a commercial-use licence`);
    assert.match(row.sha256, /^[a-f0-9]{64}$/, `${row.name} has a sha256`);
    assert.ok(typeof row.path === "string" && row.path.length > 0, `${row.name} has a path`);
  }
});

test("the five Room 07 skills are whole MIT entries with their own paths", () => {
  for (const name of SKILLS) {
    const row = assets.find((a) => a.name === name);
    assert.ok(row, `missing skill ${name}`);
    assert.equal(row.licence, "MIT");
    assert.match(row.source, new RegExp(`MengTo/Skills/.+${name}`));
    assert.ok(row.path.includes(name), `${name} stays in its own folder`);
  }
});

test("the generated absorb-ledger doc lists every asset and the assets section", () => {
  assert.match(doc, /## Assets \(R-124\)/);
  assert.match(doc, /Assets: 52/);
  for (const name of SKILLS) assert.ok(doc.includes(name), `doc lists ${name}`);
  assert.ok(doc.includes("CC0-1.0"), "doc shows the CC0 assets");
  assert.ok(doc.includes("47"), "doc reports the asset count");
});

test("the guard reads the working tree without needing the site clone", () => {
  assert.ok(existsSync(ledgerPath));
  assert.ok(existsSync(docPath));
  assert.ok(assets.every((a) => ALLOWED.has(a.licence)), "every asset row is a commercial-use licence");
});
