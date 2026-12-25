#!/usr/bin/env node
/* test-embedded — the offline copy is a copy, and it answers.

   The proof section 20 asks for is a consumer build with the engine repo
   unreachable. This test takes the first half: the package is built into a
   temporary directory, every file matches its digest, and the module imports
   and answers with `cwd` outside this repository and no network read. A copy
   that needs the engine repo to import would fail here. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, existsSync, writeFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

import { build, verify, digests, walk, DOCUMENTS } from "./build-embedded.mjs";

const out = mkdtempSync(join(tmpdir(), "avante-embedded-"));
process.on("exit", () => rmSync(out, { recursive: true, force: true }));
const manifest = build({ out, revision: "test-revision" });
const builtins = new Set([...builtinModules, ...builtinModules.map((name) => `node:${name}`)]);

function importSpecifiers(text) {
  const specs = new Set();
  for (const match of text.matchAll(/(?:^|[;}\n])\s*(?:import|export)\s+(?:[^;"'`]*?\s+from\s+)?["']([^"']+)["']/gm)) specs.add(match[1]);
  for (const match of text.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) specs.add(match[1]);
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
  let checked = 0;
  for (const rel of walk(out)) {
    if (!/\.(?:js|mjs|cjs|ts)$/.test(rel)) continue;
    const text = readFileSync(join(out, rel), "utf8");
    for (const spec of importSpecifiers(text)) {
      if (builtins.has(spec)) continue;
      assert.ok(spec.startsWith("."), `${rel} imports bare specifier ${spec}`);
      const target = resolve(dirname(join(out, rel)), spec);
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
