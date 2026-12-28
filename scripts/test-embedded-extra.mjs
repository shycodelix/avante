#!/usr/bin/env node
/* R-603: the embedded mirror check must catch extra files on disk that the
   manifest does not list.

   Invariants:
   - a fresh build verifies clean;
   - adding any file anywhere under the package makes verify() return a fault
     that names that file, and removing it clears the fault;
   - package.json and embedded.manifest.json stay allowed, manifest files keep
     their existing digest and missing-file faults.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { build, verify } from "./build-embedded.mjs";

const out = mkdtempSync(join(tmpdir(), "avante-embedded-extra-"));
const manifest = build({ out, revision: "test-extra" });

test("R-603 fail-before/pass-after: an extra file on disk is a verify fault", () => {
  try {
    assert.deepEqual(verify(out), [], "fresh build is clean");
    assert.ok(manifest.files["package.json"], "package.json is in the manifest");
    assert.equal(manifest.files["embedded.manifest.json"], undefined, "the manifest itself is not in its own file list");
    for (const rel of ["src/extra-marker.js", "docs/extra.md", "stray.txt", "vendor/extra-dir/index.js"]) {
      const full = join(out, rel);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, "// extra file after the build\n");
      const faults = verify(out);
      assert.equal(faults.length, 1, `${rel}: exactly one fault, got ${JSON.stringify(faults)}`);
      assert.match(faults[0], new RegExp(rel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${rel}: fault names the file`);
      assert.match(faults[0], /not in the manifest|extra/i, `${rel}: fault says it is extra`);
      rmSync(full);
      assert.deepEqual(verify(out), [], `${rel}: removing the extra file clears the fault`);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("R-603 property: 32 seeded extra paths always fail and removal always clears", () => {
  const root = mkdtempSync(join(tmpdir(), "avante-embedded-extra-prop-"));
  const built = build({ out: root, revision: "test-extra-property" });
  try {
    let seed = 0x603c0de;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 0x100000000);
    const dirs = ["src", "docs", "vendor", ""];
    for (let i = 0; i < 32; i += 1) {
      const dir = dirs[Math.floor(random() * dirs.length)];
      const name = `extra-${i}-${Math.floor(random() * 1e6)}.txt`;
      const rel = dir ? `${dir}/nested/${name}` : name;
      const full = join(root, rel);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, `extra ${i}\n`);
      const faults = verify(root);
      assert.equal(faults.length, 1, `${rel} gets one fault`);
      assert.ok(faults[0].includes(rel), `${rel} is named in ${faults[0]}`);
      assert.equal(built.files[rel], undefined, "extra path is not a manifest key");
      rmSync(full);
      assert.deepEqual(verify(root), [], `${rel} removed is clean`);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
