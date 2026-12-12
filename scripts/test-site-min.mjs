#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-site-min — Core 2's starter proof.

   Builds examples/site-min (dist/) and asserts the built page mounts every
   core package from its package entry point — no raw engine internals, no
   duplicated package. This is the adopter's first build; CI runs it.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)); // scripts/
const ROOT = join(HERE, "..");
const PAGE = join(ROOT, "examples/site-min/index.html");
const DIST = join(ROOT, "examples/site-min/dist/index.html");

test("site-min builds, and imports only package entry points", () => {
  execFileSync(process.execPath, [join(ROOT, "examples/site-min/build.mjs")], { stdio: "pipe" });
  assert.ok(existsSync(DIST), "dist/index.html was built");
  const page = readFileSync(DIST, "utf8");
  assert.equal(page, readFileSync(PAGE, "utf8"), "the build copies the page unchanged");

  const imports = [...page.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(imports.length >= 4, `expected the core packages, got ${imports.join(", ")}`);
  for (const spec of imports) {
    // Every import is a package entry point under packages/, never a raw
    // internal of the Rust crate or a second copy of a package.
    assert.match(spec, /^\.\.\/\.\.\/packages\/(avante-[a-z-]+)\/src\//, `not a package entry point: ${spec}`);
    assert.doesNotMatch(spec, /crates\//, `raw engine internal imported: ${spec}`);
  }
  const packages = new Set(imports.map((s) => s.match(/packages\/(avante-[a-z-]+)\//)[1]));
  for (const pkg of ["avante-app", "avante-engine-sdk", "avante-editorial", "avante-motion"]) {
    assert.ok(packages.has(pkg), `site-min does not mount ${pkg}`);
  }
});
