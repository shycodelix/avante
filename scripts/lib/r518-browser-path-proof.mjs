#!/usr/bin/env node
/* R-518 test-only browser-style linker. No Node globals or built-in module
   bridges in the VM. The existing browser UMD globals for the three CJS-only
   dependencies are bridged as default ESM exports, just as a browser bundler
   would expose them. The guard and callers themselves are always real ESM. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createContext, Script, SourceTextModule, SyntheticModule } from "node:vm";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const [bundle, entry] = process.argv.slice(2);
assert.ok(["avante-engine-sdk", "avante-embedded"].includes(bundle));
const packageRoot = join(root, "packages", bundle);
const vendorRoot = bundle === "avante-embedded" ? join(packageRoot, "vendor") : join(root, "vendor");
const entryFile = join(packageRoot, "src", entry);
const read = (file) => readFileSync(file, "utf8");
const display = (file) => relative(root, file).split("\\").join("/");
const ctx = createContext({ TextEncoder, TextDecoder, URL, URLSearchParams, structuredClone, crypto: globalThis.crypto });
const noNodeGlobals = new Script("typeof process === 'undefined' && typeof require === 'undefined' && typeof module === 'undefined'");
assert.equal(noNodeGlobals.runInContext(ctx), true);

const umd = new Map([
  [join(vendorRoot, "pluralize", "pluralize.js"), "pluralize"],
  [join(vendorRoot, "slugify", "slugify.js"), "slugify"],
  [join(vendorRoot, "fecha", "lib", "fecha.umd.js"), "fecha"],
]);

if (entry === "index.js") {
  // The public barrel already includes ava-browse -> OCR -> node:child_process
  // from before R-508. Inspect the actual parsed static graph without claiming
  // that unrelated Node surface is browser-loadable. No path module may leak.
  const seen = new Set();
  const external = [];
  function scan(file) {
    if (seen.has(file)) return;
    seen.add(file);
    const parsed = new SourceTextModule(read(file), { context: ctx, identifier: file });
    for (const specifier of parsed.dependencySpecifiers) {
      if (specifier.startsWith(".")) scan(resolve(dirname(file), specifier));
      else external.push({ file: display(file), specifier });
    }
  }
  scan(entryFile);
  assert.ok(external.some(({ file, specifier }) => file.endsWith("/ocr.js") && specifier === "node:child_process"));
  assert.deepEqual(external.filter(({ specifier }) => specifier === "node:path"), [], "public barrel acquired a Node path dependency through the SDK guard");
  assert.ok(![...seen].some((file) => file.endsWith("/src/path-boundary.js")));
  console.log(bundle + " barrel: no Node path edge; pre-existing OCR Node dependency remains");
} else {
  const cache = new Map();
  function load(file) {
    if (cache.has(file)) return cache.get(file);
    const source = read(file);
    let mod;
    const global = umd.get(file);
    if (global) {
      new Script(source, { filename: file }).runInContext(ctx);
      const value = ctx[global];
      assert.ok(typeof value === "function" || (value && typeof value === "object"));
      mod = new SyntheticModule(["default"], function () { this.setExport("default", value); }, { context: ctx, identifier: file });
    } else {
      mod = new SourceTextModule(source, { context: ctx, identifier: file });
    }
    cache.set(file, mod);
    return mod;
  }
  const module = load(entryFile);
  await module.link((specifier, referencingModule) => {
    assert.ok(specifier.startsWith("."), "browser graph dependency " + specifier + " from " + display(referencingModule.identifier));
    return load(resolve(dirname(referencingModule.identifier), specifier));
  });
  await module.evaluate();
  const ns = module.namespace;
  assert.equal(noNodeGlobals.runInContext(ctx), true);
  if (entry === "skills.js") {
    const actual = JSON.parse(read(join(root, "registry", "skills.json")));
    assert.equal(ns.validateRegistry(actual), actual);
    const skill = { name: "fixture", when: "zebra", keywords: ["zebra"], cost: "cheap", applies_to: ["chat"], scope: null,
      repo: "fixture", licence: "MIT", path: "SKILL.md", checklist: "docs/notes..v2.md" };
    assert.equal(ns.skillListFor({ skills: [skill] }, "telegram")[0].name, "fixture");
    assert.throws(() => ns.validateRegistry({ skills: [{ ...skill, checklist: ["docs/checklist.md"] }] }), /unsafe checklist path/);
  } else if (entry === "absorb-ledger.js") {
    const actual = JSON.parse(read(join(root, "registry", "absorb-ledger.json")));
    assert.equal(ns.validateAbsorbLedger(actual), actual);
    for (const value of [42, {}, true, ["file.md"]]) {
      const copy = structuredClone(actual);
      copy.rows.find((row) => row.copied?.length).copied.push(value);
      assert.throws(() => ns.validateAbsorbLedger(copy), /unsafe copied path/);
    }
  } else if (entry === "self-improve.js") {
    const change = { files: [{ path: "docs/notes..v2.md", content: "" }] };
    assert.equal(ns.changeViolations(change).length, 0);
    assert.equal(ns.isAllowedChangePath("docs\\notes..v2.md"), true);
    assert.equal(ns.isAllowedChangePath(["docs/notes..v2.md"]), false);
    assert.ok(ns.changeViolations({ files: [{ path: ["docs/notes..v2.md"] }] }).some((line) => line.startsWith("bad path:")));
  } else {
    assert.fail("unknown graph entry: " + entry);
  }
  console.log(bundle + "/" + entry + ": real browser-style link, evaluation and exported call passed");
}
