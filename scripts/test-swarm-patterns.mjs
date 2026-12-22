/* ---------------------------------------------------------------------------
   test-swarm-patterns — R-229: Freebuff and Freemilk patterns absorbed as whole
   vendor parts and mapped to Avante surfaces.

   Invariants:
   1. Every requested pattern category has a vendor source and an Avante surface.
   2. Every vendor source exists under vendor/ with its provenance and licence.
   3. A swarm plan assigns one branch and disjoint files per workstream.
   4. A duplicate file across two workstreams is refused before any route runs.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { SWARM_PATTERNS, planSwarm, swarmPatternFor } from "../packages/avante-engine-sdk/src/swarm-patterns.js";

const root = process.cwd();
const kinds = ["routing", "indexing", "tools-mcp", "preview-run", "git-workflow"];

test("every requested category maps to a vendored part and an Avante surface", () => {
  assert.deepEqual([...new Set(SWARM_PATTERNS.map((entry) => entry.kind))].sort(), [...kinds].sort());
  for (const entry of SWARM_PATTERNS) {
    assert.ok(entry.vendor, `${entry.id} names a vendor path`);
    const vendorPath = join(root, entry.vendor);
    assert.ok(existsSync(vendorPath), `${entry.id} vendor part exists: ${entry.vendor}`);
    assert.ok(existsSync(join(root, entry.surface.split("#")[0])), `${entry.id} surface exists: ${entry.surface}`);
    assert.ok(entry.vendor.startsWith("vendor/freebuff/") || entry.vendor.startsWith("vendor/freemilk-bridge/"));
  }
  assert.equal(swarmPatternFor("routing").id, "freebuff-subagent-routing");
  assert.equal(swarmPatternFor("nope"), null);
});

test("vendor provenance keeps licence and pinned commit for both sources", () => {
  for (const folder of ["vendor/freebuff", "vendor/freemilk-bridge"]) {
    const note = readFileSync(join(root, folder, "AVANTE-PROVENANCE.md"), "utf8");
    assert.match(note, /Pinned commit: [0-9a-f]{40}/);
    assert.match(note, /Licence: (Apache-2.0|MIT)/);
    assert.ok(existsSync(join(root, folder, "LICENSE")));
  }
});

test("a swarm plan gives each workstream its own branch and disjoint files", () => {
  const plan = planSwarm([
    { id: "engine", repo: "shycodelix/avante", branch: "swarm/engine", files: ["packages/a.js", "scripts/test-a.mjs"] },
    { id: "esports", repo: "shycodelix/avanteesports", branch: "swarm/esports", files: ["src/match-center.js"] },
  ]);
  assert.equal(plan.ok, true);
  assert.equal(plan.routes.length, 2);
  assert.deepEqual(plan.routes.map((route) => [route.id, route.branch]), [["engine", "swarm/engine"], ["esports", "swarm/esports"]]);
});

test("a file owned by two workstreams is refused before routing", () => {
  const plan = planSwarm([
    { id: "a", repo: "r", branch: "swarm/a", files: ["src/shared.js"] },
    { id: "b", repo: "r", branch: "swarm/b", files: ["./src/shared.js"] },
  ]);
  assert.equal(plan.ok, false);
  assert.match(plan.error, /shared\.js/);
  assert.deepEqual(plan.routes, []);
});
