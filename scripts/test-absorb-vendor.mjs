#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-absorb-vendor — properties of the vendoring script's size walker.

   The bug this protects against: `sizeMb` followed symlinks with statSync, and
   laravel-crm ships a dangling `.ai/skills` symlink, so the first Pass 2 vendor
   run crashed with ENOENT after copying the tree and before writing any
   PROVENANCE.md. The property: a tree is sized by its regular files only, and a
   dangling symlink is never followed.

   `node --test scripts/test-absorb-vendor.mjs`
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(ROOT, "scripts", "absorb-vendor.mjs");

test("a dangling symlink in the tree does not crash the size walker", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-vendor-size-"));
  try {
    writeFileSync(join(dir, "a.txt"), "abc");
    symlinkSync(join(dir, "does-not-exist"), join(dir, "dangling"));
    const run = spawnSync(process.execPath, [SCRIPT, "--size", dir], { encoding: "utf8" });
    assert.equal(run.status, 0, `the walker exited ${run.status}: ${run.stderr}`);
    assert.equal(run.stdout.trim(), "3");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("regular files in nested folders are summed and symlinks count as zero", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-vendor-size-"));
  try {
    mkdirSync(join(dir, "nested", "deeper"), { recursive: true });
    writeFileSync(join(dir, "one.txt"), "1234");
    writeFileSync(join(dir, "nested", "deeper", "two.txt"), "567");
    symlinkSync(join(dir, "one.txt"), join(dir, "link-to-file"));
    const run = spawnSync(process.execPath, [SCRIPT, "--size", dir], { encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout.trim(), "7");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
