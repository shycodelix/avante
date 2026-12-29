#!/usr/bin/env node
/* test-embedded — the offline copy is a copy, and it answers.

   The proof section 20 asks for is a consumer build with the engine repo
   unreachable. This test takes the first half: the package is built into a
   temporary directory, every file matches its digest, and the module imports
   and answers with `cwd` outside this repository and no network read. A copy
   that needs the engine repo to import would fail here. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, existsSync, writeFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { build, verify, digests, walk, DOCUMENTS } from "./build-embedded.mjs";
import { parseRemindFlags as sdkParseRemindFlags, flagValue as sdkFlagValue, hasFlag as sdkHasFlag } from "../packages/avante-engine-sdk/src/mri.js";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const out = mkdtempSync(join(tmpdir(), "avante-embedded-"));
process.on("exit", () => rmSync(out, { recursive: true, force: true }));
const manifest = build({ out, revision: "test-revision" });
const builtins = new Set([...builtinModules, ...builtinModules.map((name) => `node:${name}`)]);

function importSpecifiers(text) {
  const code = text.replace(/\/\*\*[\s\S]*?\*\//g, "");
  const specs = new Set();
  for (const match of code.matchAll(/(?:^|[;}\n])\s*(?:import|export)\s+(?:[^;"'`]*?\s+from\s+)?["']([^"']+)["']/gm)) specs.add(match[1]);
  for (const match of code.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) specs.add(match[1]);
  return [...specs];
}

test("the copy carries every module and the documents it names", () => {
  for (const name of ["index.js", "ai-cli.js", "core.js", "policy.js", "intents.js", "plugins/index.js"]) {
    assert.ok(existsSync(join(out, "src", name)), `src/${name}`);
  }
  for (const name of DOCUMENTS) {
    assert.ok(existsSync(join(out, "docs", name.split("/").pop())), `docs/${name.split("/").pop()}`);
  }
  assert.ok(DOCUMENTS.includes("docs/design-taste-tobi.md"), "the Tobi checklist travels with the engine copy");
  assert.ok(DOCUMENTS.includes("docs/andrew-rules.md"), "the shared rules travel with the engine copy");
  assert.ok(Object.keys(manifest.files).length > 20);
});

test("every digest matches its file", () => {
  assert.deepEqual(verify(out), []);
  const live = digests(join(out, "src"));
  for (const [path, digest] of Object.entries(live)) assert.equal(manifest.files[`src/${path}`], digest);
});

test("invariant: every import in the embedded runtime resolves inside the packaged tree", () => {
  const outAbs = resolve(out);
  function packagedTarget(rel, spec) {
    const from = join(out, rel);
    if (spec.startsWith(".")) return resolve(dirname(from), spec);
    if (!from.startsWith(join(outAbs, "vendor") + sep)) return null;
    let dir = dirname(from);
    while (dir.startsWith(`${outAbs}${sep}`)) {
      const pkgDir = join(dir, "node_modules", spec);
      const pkgPath = join(pkgDir, "package.json");
      if (existsSync(pkgPath)) {
        const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
        let entry = typeof pkg.exports === "string" ? pkg.exports : pkg.exports?.["."] ?? pkg.main ?? "index.js";
        if (entry && typeof entry === "object") entry = entry.import ?? entry.default ?? entry.require;
        return entry ? resolve(pkgDir, entry) : null;
      }
      if (dir === outAbs) break;
      dir = dirname(dir);
    }
    return null;
  }
  let checked = 0;
  for (const rel of walk(out)) {
    if (!/\.(?:js|mjs|cjs|ts)$/.test(rel)) continue;
    const text = readFileSync(join(out, rel), "utf8");
    for (const spec of importSpecifiers(text)) {
      if (builtins.has(spec)) continue;
      const target = packagedTarget(rel, spec);
      assert.ok(target, `${rel} imports unresolved specifier ${spec}`);
      assert.ok(target.startsWith(`${outAbs}${sep}`), `${rel} import ${spec} escapes the packaged tree`);
      assert.ok(existsSync(target), `${rel} import ${spec} does not resolve inside the packaged tree`);
      checked += 1;
    }
  }
  assert.ok(checked > 100, `expected many packaged imports to be checked, got ${checked}`);
  for (const rel of walk(join(out, "src"))) {
    assert.doesNotMatch(readFileSync(join(out, "src", rel), "utf8"), /\.\.\/\.\.\/\.\.\/vendor\//, `src/${rel} still points outside the packaged tree`);
  }
});

test("the copy imports from outside the repository and answers", async () => {
  const before = process.cwd();
  process.chdir(tmpdir());
  try {
    const entry = pathToFileURL(join(out, "src", "index.js")).href;
    const sdk = await import(entry);
    assert.equal(typeof sdk.createDataModel, "function");
    assert.equal(typeof sdk.createPluginHost, "function");
    // `policy` is a subpath, not a barrel member: its names collide with
    // `score`'s in the star export, so the copy is read where it lives.
    const policy = await import(pathToFileURL(join(out, "src", "policy.js")).href);
    assert.equal(typeof policy.pickLane, "function");
    assert.equal(sdk.createDataModel().size, 6);

    const { createPluginHost } = await import(pathToFileURL(join(out, "src", "plugins", "index.js")).href);
    const host = createPluginHost();
    assert.equal(host.list().length, 7);
    host.disable("dsh-awake");
    assert.equal(host.enabled("dsh-awake"), false);
  } finally {
    process.chdir(before);
  }
});

test("a stale copy is a fault, and a good one is not", () => {
  assert.equal(verify(out).length, 0);
  const path = join(out, "src", "policy.js");
  const first = readFileSync(path, "utf8");
  writeFileSync(path, `${first}\n// a hand edit after the build\n`);
  try {
    const faults = verify(out);
    assert.equal(faults.length, 1);
    assert.match(faults[0], /src\/policy\.js changed after the build/);
  } finally {
    writeFileSync(path, first);
  }
  assert.equal(verify(out).length, 0);
});

test("R-559 packaged MRI adapter imports from outside the repository without ENOENT and matches the SDK parse", async () => {
  const before = process.cwd();
  process.chdir(tmpdir());
  try {
    const mri = await import(pathToFileURL(join(out, "src", "mri.js")).href);
    const cases = [
      ["--list", "--status", "done"],
      ["--add", "Buy milk", "--at", "2026-12-28T09:00", "--repeat", "daily"],
      ["--due", "--now", "2026-12-27T11:40Z"],
    ];
    for (const argv of cases) {
      assert.deepEqual(mri.parseRemindFlags(argv), sdkParseRemindFlags(argv), argv.join(" "));
    }
    assert.deepEqual(mri.parseRemindFlags(cases[0]), { _: [], list: true, status: "done" });
    assert.equal(mri.flagValue({ status: "done" }, "status"), sdkFlagValue({ status: "done" }, "status"));
    assert.equal(mri.hasFlag({ list: true }, "list"), sdkHasFlag({ list: true }, "list"));
  } finally {
    process.chdir(before);
  }
});

test("R-559 packaged MRI runtime input and MIT licence/provenance records are exact copies", () => {
  const files = [
    "vendor/mri/src/index.js",
    "vendor/mri/package.json",
    "vendor/mri/license.md",
    "vendor/mri/AVANTE-PROVENANCE.md",
  ];
  for (const rel of files) {
    const source = readFileSync(join(REPO, rel));
    const copy = join(out, rel);
    assert.ok(existsSync(copy), `${rel} is packaged`);
    assert.equal(readFileSync(copy).equals(source), true, `${rel} bytes match vendor`);
    assert.equal(manifest.files[rel], sha256(source), `${rel} manifest digest matches`);
  }
  assert.deepEqual(verify(out), []);
});

test("R-559 both root export surfaces stay identical and do not gain the MRI adapter", async () => {
  const sdk = await import(pathToFileURL(join(REPO, "packages", "avante-engine-sdk", "src", "index.js")).href);
  const embedded = await import(pathToFileURL(join(out, "src", "index.js")).href);
  assert.deepEqual(Object.keys(embedded).sort(), Object.keys(sdk).sort());
  assert.equal("parseRemindFlags" in embedded, false);
  assert.equal("flagValue" in embedded, false);
  assert.equal("hasFlag" in embedded, false);
});
