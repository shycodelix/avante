#!/usr/bin/env node
/* R-299: the provenance-hash check passes on the current registry and fails
   when a whole-tree or component-scoped hash differs from the file on disk. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { checkVendorProvenance } from "./check-vendor-provenance.mjs";
import { digestEntry, provenanceText, verifyRepo } from "./vendor-agents.mjs";

const sha256 = (data) => createHash("sha256").update(data).digest("hex");

const registry = JSON.parse(
  readFileSync(new URL("../registry/vendor-repos.json", import.meta.url), "utf8"),
);

test("the current registry provenance hashes match disk for whole-tree and component-scoped parts", () => {
  const result = checkVendorProvenance();
  assert.equal(result.faults.length, 0, result.faults.join("\n"));
  assert.equal(result.total, 202);
  assert.equal(result.wholeTree, 189);
  assert.equal(result.componentScoped, 13);
});

test("the check fails on the pass-17 bot bad state: stale d3-path and d3-quadtree hashes", () => {
  const bad = structuredClone(registry);
  const path = bad.repos.find((entry) => entry.name === "d3-path");
  const quadtree = bad.repos.find((entry) => entry.name === "d3-quadtree");
  path.files["AVANTE-PROVENANCE.md"] =
    "de287826cfb304ae250b543e9e2210252bba80dd298f88e999a83687ab4ca113";
  quadtree.files["AVANTE-PROVENANCE.md"] =
    "7e7d71f73fb37f8b279c4ffd1e5dc2ceaef2290bffc0385cdf2cda3b686797ec";
  const result = checkVendorProvenance({ registry: bad });
  assert.equal(result.faults.length, 2);
  assert.ok(result.faults.some((line) => /d3-path \(whole-tree\)/.test(line)), result.faults.join("\n"));
  assert.ok(result.faults.some((line) => /d3-quadtree \(whole-tree\)/.test(line)), result.faults.join("\n"));
});

test("the check fails on a tampered component-scoped provenance hash", () => {
  const bad = structuredClone(registry);
  const entry = bad.repos.find((item) => item.scope === "component");
  assert.ok(entry, "a component-scoped entry exists");
  entry.files["AVANTE-PROVENANCE.md"] = "0".repeat(64);
  const result = checkVendorProvenance({ registry: bad });
  assert.equal(result.faults.length, 1);
  assert.match(result.faults[0], new RegExp(`${entry.name} \\(component-scoped\\)`));
  assert.equal(result.componentScoped, 13);
});

test("R-537 invariant: cached file digests change when a file is rewritten at the same path and size", () => {
  const root = mkdtempSync(join(tmpdir(), "avante-hash-cache-"));
  try {
    const folder = join(root, "vendor", "cache");
    mkdirSync(folder, { recursive: true });
    const license = Buffer.from("MIT fixture license\n");
    writeFileSync(join(folder, "LICENSE"), license);
    const sample = join(folder, "sample.txt");
    writeFileSync(sample, "AAAA");
    const entry = {
      name: "cache",
      repo: "https://github.com/example/cache",
      branch: "main",
      commit: "1".repeat(40),
      licence: "MIT",
      licenseFile: "LICENSE",
      licenseSha256: sha256(license),
      date: "2026-12-27",
      folder: "vendor/cache",
    };
    const provenance = provenanceText(entry);
    writeFileSync(join(folder, "AVANTE-PROVENANCE.md"), provenance);
    entry.files = {
      LICENSE: sha256(license),
      "AVANTE-PROVENANCE.md": sha256(provenance),
      "sample.txt": digestEntry(sample),
    };
    assert.deepEqual(verifyRepo({ root, entry }), []);
    assert.equal(digestEntry(sample), sha256("AAAA"), "first digest is cached");
    writeFileSync(sample, "BBBB");
    assert.notEqual(digestEntry(sample), sha256("AAAA"), "a same-size rewrite invalidates the cached digest");
    assert.equal(digestEntry(sample), sha256("BBBB"), "the new bytes are hashed");
    const faults = verifyRepo({ root, entry });
    assert.ok(faults.some((line) => /sample\.txt changed after it was vendored/.test(line)), faults.join("\n"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the vendor bot regenerates every whole-tree provenance file byte for byte", () => {
  for (const entry of registry.repos.filter((item) => item.scope !== "component")) {
    const disk = readFileSync(new URL(`../${entry.folder}/AVANTE-PROVENANCE.md`, import.meta.url), "utf8");
    assert.equal(provenanceText(entry), disk, `${entry.name} provenance is deterministic for the bot`);
  }
});

test("the check fails when a registry entry carries no provenance hash", () => {
  const bad = structuredClone(registry);
  delete bad.repos[0].files["AVANTE-PROVENANCE.md"];
  const result = checkVendorProvenance({ registry: bad });
  assert.match(result.faults[0], /lists 0 provenance hashes, expected 1/);
});
