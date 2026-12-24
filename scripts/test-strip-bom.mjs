#!/usr/bin/env node
/* R-446 (pass 54): the vendored MIT strip-bom part backs artifacts.js parseCsv. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stripBom } from "../packages/avante-engine-sdk/src/strip-bom.js";
import { parseCsv } from "../packages/avante-engine-sdk/src/artifacts.js";
import stripBomBase from "../vendor/strip-bom/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

test("R-446 absorb: strip-bom is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "strip-bom");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/sindresorhus/strip-bom");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "c691ec5724be8bb61e9df269a2577fcba41353f7");
  assert.equal(entry.version, "5.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/strip-bom");
  assert.equal(entry.count, 17);
  assert.ok(existsSync(join(root, "vendor", "strip-bom", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "strip-bom", "AVANTE-PROVENANCE.md")));
  const licenceBytes = readFileSync(join(root, "vendor", "strip-bom", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "strip-bom", "package.json"));
  assert.equal(pkg.name, "strip-bom");
  assert.equal(pkg.version, "5.0.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const provenance = read("vendor", "strip-bom", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /c691ec5724be8bb61e9df269a2577fcba41353f7/);
  assert.match(provenance, /5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3/);
});

test("R-446 property: stripBom matches the vendor base for BOM and boundary input", () => {
  const values = [
    "\uFEFFa,b\n1,2\n",
    "a,b\n1,2\n",
    "\uFEFF",
    "",
    "\uFEFF\uFEFFa",
    "a\uFEFFb",
    "\uFEFFheader\uFEFFcell",
    "no bom",
  ];
  for (const value of values) {
    assert.equal(stripBom(value), stripBomBase(value));
    assert.equal(stripBom(value), value.replace(/^\uFEFF/, ""));
  }
  for (const value of [null, undefined, 0, 42, true, {}, ["\uFEFFx"]]) {
    assert.equal(stripBom(value), stripBomBase(String(value ?? "")));
  }
  assert.equal(stripBom("\uFEFF\uFEFFa"), "\uFEFFa");
  assert.equal(stripBom("a\uFEFFb"), "a\uFEFFb");
});

test("R-446 call site: artifacts.js uses the adapter with no hand-written BOM strip", () => {
  const source = read("packages", "avante-engine-sdk", "src", "artifacts.js");
  assert.match(source, /import \{ stripBom \} from "\.\/strip-bom\.js";/);
  assert.doesNotMatch(source, /replace\(\/\^\\uFEFF\/, ""\)/);
  assert.deepEqual(parseCsv("\uFEFFname,score\nAda,10\nGrace,20\n"), [["name", "score"], ["Ada", "10"], ["Grace", "20"]]);
  assert.deepEqual(parseCsv("name,score\nAda,10\n"), [["name", "score"], ["Ada", "10"]]);
  assert.deepEqual(parseCsv("\uFEFFa,b\n1,\uFEFF2\n"), [["a", "b"], ["1", "\uFEFF2"]]);
  assert.deepEqual(parseCsv("\uFEFF\uFEFFa\n1\n"), [["\uFEFFa"], ["1"]]);
  assert.deepEqual(parseCsv(null), []);
});
