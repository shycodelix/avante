#!/usr/bin/env node
/* R-299: the provenance-hash check passes on the current registry and fails
   when a whole-tree or component-scoped hash differs from the file on disk. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { checkVendorProvenance } from "./check-vendor-provenance.mjs";
import { provenanceText } from "./vendor-agents.mjs";

const registry = JSON.parse(
  readFileSync(new URL("../registry/vendor-repos.json", import.meta.url), "utf8"),
);

test("the current registry provenance hashes match disk for whole-tree and component-scoped parts", () => {
  const result = checkVendorProvenance();
  assert.equal(result.faults.length, 0, result.faults.join("\n"));
  assert.equal(result.total, 100);
  assert.equal(result.wholeTree, 88);
  assert.equal(result.componentScoped, 12);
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
  assert.equal(result.componentScoped, 12);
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
