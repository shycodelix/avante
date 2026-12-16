#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-absorb-chunk-a — links 52–63, the 12 game/3D repos.

   Licence gate, whole vendor manifests, optIn notes, no copied restricted
   code, flagged world graph, editor tools with one-confirm authority, and
   asset map maths. Every property is checked against the tree.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
  ABSORB_LINK_COUNT, PERMISSIVE_ABSORB_LICENCES, RESTRICTED_ABSORB_LICENCES,
  isPermissiveAbsorbLicence, validateAbsorbLedger,
} from "../packages/avante-engine-sdk/src/absorb-ledger.js";
import { renderLedgerDoc } from "./absorb-ledger.mjs";
import { checkAbsorb } from "./check-absorb.mjs";
import { verifyVendorRepos, validateVendorRegistry } from "./vendor-agents.mjs";
import { createWorld } from "../packages/avante-engine-sdk/src/sandbox.js";
import {
  WORLD_GRAPH_FLAG, isWorldGraphEnabled, createVoxelStore, blockyMesh,
  solveWfc, wfcRulesFromGrid, buildWorldGraph, validateWorldGraph, voxelPreviewForPlan,
} from "../packages/avante-engine-sdk/src/world-absorb.js";
import { sectorPlan } from "../packages/avante-engine-sdk/src/procgen.js";
import {
  EDITOR_TOOLS, EDITOR_SAFE_LIMITS, isSafeEditorPath, planEditorAction,
  applyEditorAction, createEditorSession, describeEditorTools,
} from "../packages/avante-engine-sdk/src/editor-tools.js";
import {
  heightFromSprite, normalMapFromHeight, parallaxMapFromHeight, occlusionMapFromHeight,
} from "../packages/avante-engine-sdk/src/asset-maps.js";

const ROOT = new URL("..", import.meta.url).pathname;
const readJson = (path) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));
const ledger = readJson("registry/absorb-ledger.json");
const vendorRegistry = readJson("registry/vendor-repos.json");
const licences = readJson("licenses.json");
const authority = readJson("registry/authority.json");
const sceneDoc = readJson("examples/sandbox-space/scene.json");

const WHOLE = ["lumix-engine", "armory", "unity-mcp", "aicommand", "infinigen", "godot-voxel", "wavefunctioncollapse"];
const REFERENCE = ["spartan-engine", "unreal-engine-mcp", "laigter", "cube", "llama-mesh"];
const CHUNK = [
  [52, "nem0/LumixEngine", "b4490031ca9b5e39463a2d86599fec187c60eaff", "MIT"],
  [53, "armory3d/armory", "b10de73907a785c2be8b8a2d41bad5abe4b8666e", "Zlib"],
  [54, "PanosK92/SpartanEngine", "dbf75df8a0e3664fa7a604fb4fc41b20b640561f", "LicenseRef-Spartan-Engine-2.0"],
  [55, "IvanMurzak/Unity-MCP", "24b9bbd810c822295f64349f0c29024b8bb4edf5", "Apache-2.0"],
  [56, "flopperam/unreal-engine-mcp", "b1b495b7c396002108ecf5fed7853e5799be834c", "NOASSERTION"],
  [57, "keijiro/AICommand", "047400f5c5714fc7907e423202bbde645ee8ef40", "Unlicense"],
  [58, "azagaya/laigter", "017467047d0ebcb95f957a44560d88e00bedbc4e", "GPL-3.0"],
  [59, "Roblox/cube", "3c6d06ddbef3160a1e1950cb13ab63dd12a61e50", "LicenseRef-CUBE3D-Research-Only-RAIL-MS"],
  [60, "nv-tlabs/LLaMA-Mesh", "82a36bc0bb0bf72259c28747e7e80a4e15122bc7", "LicenseRef-NVIDIA-NonCommercial"],
  [61, "princeton-vl/infinigen", "3a33ea7191a9cece395eb572ee6136643b3c2a80", "BSD-3-Clause"],
  [62, "Zylann/godot_voxel", "5c13111d4589f0a2b0ea7fb07837776ab714230b", "MIT"],
  [63, "marian42/wavefunctioncollapse", "8750c537e6c8f95806ba709e2ae5d940fd51bff3", "MIT"],
];

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Only the pins travel with reference-only links. No temporary downloads in CI.
const REFERENCE_LICENCES = {
  54: [6947, "e605cc73271ce3612bf8d304aea45d571a7451131d29fea535fb26c1e4d69bc5"],
  58: [34502, "5576a91fe9ee4b3ebc0c6e527144449711e497594a93830e2bd7206424910d7b"],
  59: [15050, "e4d93fcf2c76ae7c5bd02bdf69ab4b6f8598aea7aff620095d0b2c1f2894b947"],
  60: [4250, "c1c6abfc203f76d5fce85c77dd051ff2d8b92d75a398903bf49caebdb4fef79a"],
};

test("licence gate: chunk A URLs, full commits and pinned licences verify offline", () => {
  validateAbsorbLedger(ledger);
  assert.equal(ledger.rows.length, ABSORB_LINK_COUNT);
  assert.ok(PERMISSIVE_ABSORB_LICENCES.includes("Zlib"), "zlib is permissive in this pass");
  assert.ok(licences.allowed.includes("Zlib"));
  for (const [link, repo, commit, spdx] of CHUNK) {
    const row = ledger.rows.find((entry) => entry.link === link);
    assert.ok(row, `link ${link} is in the ledger`);
    assert.equal(row.repo, repo);
    assert.equal(row.commit, commit);
    assert.equal(row.spdx, spdx);
    assert.equal(row.url, `https://github.com/${repo}`);
    assert.match(row.taken, /no (?:vendor )?code copied|no copied files|no laigter source copied/i);
    assert.deepEqual(row.copied, [], "whole vendor trees are not adapted into MIT files");
    assert.equal(row.speed, "Not about speed; no before/after claim.");
    if (link === 56) continue; // No licence at that commit.
    assert.equal(row.licenseUrl, `https://raw.githubusercontent.com/${repo}/${commit}/${row.licenseFile}`);
    if (REFERENCE_LICENCES[link]) {
      assert.deepEqual([row.licenseBytes, row.licenseSha256], REFERENCE_LICENCES[link]);
    } else {
      const raw = readFileSync(join(ROOT, row.vendored, row.licenseFile));
      assert.equal(row.licenseSha256, createHash("sha256").update(raw).digest("hex"));
      assert.equal(row.licenseBytes, raw.length);
    }
  }
  const withoutLicence = ledger.rows.find((row) => row.link === 56);
  assert.equal(withoutLicence.licenseFile, null);
  assert.equal(withoutLicence.licenseUrl, null);
  const restricted = ledger.rows.filter((row) => CHUNK.some(([link, , , spdx]) => link === row.link && RESTRICTED_ABSORB_LICENCES.includes(spdx)));
  assert.ok(restricted.length >= 5);
  for (const row of restricted) assert.deepEqual(row.copied, [], `${row.repo} is reference only`);
  const generated = renderLedgerDoc(ledger);
  assert.equal(generated, readFileSync(join(ROOT, "docs/ABSORB-LEDGER.md"), "utf8"));
  assert.match(generated, /\| URL \|/);
  for (const [, repo, commit] of CHUNK) {
    assert.ok(generated.includes(`https://github.com/${repo}`), `${repo} URL is in the generated doc`);
    assert.ok(generated.includes(commit), `${repo} full commit is in the generated doc`);
  }
});

test("whole vendor trees: 7 permissive repos, restricted ones have no vendor folder", () => {
  validateVendorRegistry(vendorRegistry);
  const names = vendorRegistry.repos.map((entry) => entry.name);
  for (const name of WHOLE) assert.ok(names.includes(name), `${name} is in the vendor registry`);
  const entries = WHOLE.map((name) => vendorRegistry.repos.find((entry) => entry.name === name));
  for (const entry of entries) {
    assert.equal(entry.optIn, true, `${entry.name} is optIn because its toolchain is absent here`);
    assert.match(entry.buildNote, /not installed|toolchain|needs/i);
    assert.ok(isPermissiveAbsorbLicence(entry.licence), `${entry.name} is permissive`);
    assert.ok(existsSync(join(ROOT, entry.folder, entry.licenseFile)), `${entry.name} keeps its licence file`);
    assert.ok(existsSync(join(ROOT, entry.folder, "AVANTE-PROVENANCE.md")), `${entry.name} has provenance`);
    const raw = readFileSync(join(ROOT, entry.folder, entry.licenseFile));
    assert.equal(raw.length > 0, true);
    const licenceEntry = licences.entries.find((item) => item.id === entry.name);
    assert.ok(licenceEntry, `${entry.name} has a licenses.json entry`);
    assert.equal(licenceEntry.optIn, true);
    assert.equal(licenceEntry.licence, entry.licence);
    assert.deepEqual(licenceEntry.paths, [`vendor/${entry.name}/`]);
  }
  // Reference-only repos never get a vendor folder or licences.json entry.
  for (const slug of REFERENCE) {
    assert.equal(existsSync(join(ROOT, "vendor", slug)), false, `${slug} must not be vendored`);
    assert.equal(licences.entries.some((entry) => entry.id === slug), false, `${slug} must not be in licenses.json`);
  }
  for (const slug of ["PanosK92", "SpartanEngine", "laigter", "unreal-engine-mcp", "godot_voxel", "cube", "LLaMA-Mesh"]) {
    assert.equal(vendorRegistry.repos.some((entry) => entry.name === slug), false);
  }
});

test("every vendor folder matches its pinned sha256 manifest and copy guard", () => {
  assert.deepEqual(verifyVendorRepos({ root: ROOT, registry: vendorRegistry }), []);
  assert.deepEqual(checkAbsorb(), []);
  const registry = vendorRegistry.repos;
  for (const name of WHOLE) {
    const entry = registry.find((item) => item.name === name);
    assert.ok(entry.count > 0, `${name} manifest has files`);
    assert.ok(entry.bytes > 0);
  }
});

test("world graph is behind a flag; default sandbox world and save stay identical", () => {
  assert.equal(WORLD_GRAPH_FLAG, "AVANTE_WORLD_GRAPH");
  assert.equal(isWorldGraphEnabled({}), false);
  assert.equal(isWorldGraphEnabled({ AVANTE_WORLD_GRAPH: "0" }), false);
  assert.equal(isWorldGraphEnabled({ AVANTE_WORLD_GRAPH: "1" }), true);
  assert.equal(isWorldGraphEnabled({ AVANTE_WORLD_GRAPH: "true" }), true);
  const off = createWorld(sceneDoc);
  assert.equal(off.worldGraph, null);
  assert.equal(off.buildWorldGraph(), null);
  assert.equal(off.save(), createWorld(sceneDoc, { worldGraph: false, env: { AVANTE_WORLD_GRAPH: "1" } }).save());
  assert.equal(JSON.parse(off.save()).format, "avante.space");
  // Flag through the environment turns the graph on without touching the scene.
  const on = createWorld(sceneDoc, { env: { [WORLD_GRAPH_FLAG]: "1" } });
  assert.ok(on.worldGraph);
  assert.equal(validateWorldGraph(on.worldGraph).ok, true);
  assert.equal(on.save(), off.save(), "scene serialization is unchanged by the graph");
  const explicit = createWorld(sceneDoc, { worldGraph: true, worldGraphOptions: { seed: 7, center: [2, -1], radius: 1 } });
  assert.equal(explicit.worldGraph.seed, 7);
  assert.deepEqual(explicit.worldGraph.center, [2, -1]);
});

test("world graph is deterministic, validates owners and bounds rejects", () => {
  const a = buildWorldGraph({ seed: 24301, center: [0, 0], radius: 1 });
  const b = buildWorldGraph({ seed: 24301, center: [0, 0], radius: 1 });
  assert.deepEqual(a, b);
  assert.equal(validateWorldGraph(a).ok, true);
  assert.equal(a.nodes.filter((n) => n.kind === "sector").length, 9);
  assert.equal(a.edges.filter((e) => e.kind === "neighbor").length, 12);
  for (const node of a.nodes.filter((n) => n.kind === "prop" || n.kind === "landmark")) {
    assert.ok(a.edges.some((e) => e.kind === "contains" && e.from === node.owner && e.to === node.id));
  }
  assert.throws(() => buildWorldGraph({ radius: 5 }), /radius/);
  assert.throws(() => buildWorldGraph({ center: [0] }), /center/);
  assert.throws(() => buildWorldGraph({ lod: 3 }), /lod/);
  const broken = structuredClone(a);
  broken.edges = broken.edges.filter((e) => e.kind !== "contains");
  assert.equal(validateWorldGraph(broken).ok, false);
});

test("voxel storage: chunk roundtrip, negative coords, prune, hard chunk cap (property)", () => {
  const store = createVoxelStore({ maxChunks: 3 });
  assert.equal(store.get(0, 0, 0), 0);
  assert.equal(store.set(0, 0, 0, 7), store);
  assert.equal(store.get(0, 0, 0), 7);
  assert.equal(store.chunkCount, 1);
  assert.equal(store.solidCount, 1);
  store.set(-1, -1, -1, 2);
  assert.equal(store.get(-1, -1, -1), 2);
  assert.equal(store.chunkCount, 2);
  store.set(0, 0, 0, 0);
  assert.equal(store.get(0, 0, 0), 0);
  assert.equal(store.chunkCount, 1, "emptied chunk is removed");
  assert.equal(store.solidCount, 1);
  store.set(32, 0, 0, 1);
  store.set(48, 0, 0, 1);
  assert.throws(() => store.set(64, 0, 0, 1), /chunk limit/);
  assert.throws(() => store.get(0.5, 0, 0), /integer/);
  assert.throws(() => store.set(0, 0, 0, 300), /material/);
  // Property: 100 random writes in 2 chunks read back exactly.
  const small = createVoxelStore();
  const rng = seeded(11);
  const model = new Map();
  for (let i = 0; i < 100; i += 1) {
    const x = Math.floor(rng() * 16);
    const y = Math.floor(rng() * 16);
    const z = Math.floor(rng() * 16);
    const material = rng() < 0.3 ? 0 : 1 + Math.floor(rng() * 255);
    small.set(x, y, z, material);
    model.set(`${x},${y},${z}`, material);
  }
  for (const [key, material] of model) {
    const [x, y, z] = key.split(",").map(Number);
    assert.equal(small.get(x, y, z), material);
  }
});

test("blocky meshing: exposed faces only, greedy merge, watertight counts", () => {
  const store = createVoxelStore();
  store.set(0, 0, 0, 1);
  const single = blockyMesh(store, { min: [0, 0, 0], max: [1, 1, 1] });
  assert.equal(single.quadCount, 6);
  assert.equal(single.triangleCount, 12);
  assert.equal(single.positions.length, 6 * 4 * 3);
  const normals = new Map();
  for (let i = 0; i < single.normals.length; i += 3) {
    const key = single.normals.slice(i, i + 3).join(",");
    normals.set(key, (normals.get(key) || 0) + 1);
  }
  assert.equal(normals.size, 6);
  store.set(1, 0, 0, 1);
  const pair = blockyMesh(store, { min: [0, 0, 0], max: [2, 1, 1] });
  assert.equal(pair.quadCount, 6, "two adjacent cubes merge into a cuboid of 6 quads");
  const unmerged = 2 * 6 - 2;
  assert.ok(pair.quadCount < unmerged);
  assert.equal(pair.positions.length, 24 * 3);
  assert.throws(() => blockyMesh(store, { min: [0, 0, 0], max: [0, 1, 1] }), /exceed/);
  assert.throws(() => blockyMesh({}, {}), /voxel store/);
  const plan = sectorPlan(24301, 0, 0, 0);
  const preview = voxelPreviewForPlan(plan, { step: 32 });
  assert.ok(preview.store.solidCount > 0);
  assert.ok(preview.mesh.quadCount > 0);
});

test("WFC: sample rules round-trip, deterministic, contradiction and safe limits", () => {
  const sample = [
    ["grass", "grass", "sand", "sand"],
    ["grass", "grass", "sand", "sand"],
    ["sand", "sand", "water", "water"],
    ["sand", "sand", "water", "water"],
  ];
  const { tiles, rules } = wfcRulesFromGrid(sample, 4, 4);
  assert.deepEqual([...tiles].sort(), ["grass", "sand", "water"]);
  const a = solveWfc({ width: 6, height: 6, tiles, rules, seed: 42 });
  const b = solveWfc({ width: 6, height: 6, tiles, rules, seed: 42 });
  assert.equal(a.ok, true);
  assert.deepEqual(a.grid, b.grid, "same seed same grid");
  assert.equal(a.grid.length, 36);
  for (let y = 0; y < 6; y += 1) {
    for (let x = 0; x < 6; x += 1) {
      const tile = a.grid[x + y * 6];
      if (x + 1 < 6) assert.ok(rules[tile].includes(a.grid[x + 1 + y * 6]), "east neighbour obeys rules");
      if (y + 1 < 6) assert.ok(rules[tile].includes(a.grid[x + (y + 1) * 6]), "south neighbour obeys rules");
    }
  }
  // Unsat on a 2x2: a forbids every neighbour, b demands an a neighbour; no tile can sit next to another.
  const contradiction = solveWfc({
    width: 2, height: 2, tiles: ["a", "b"],
    rules: {
      a: { north: [], east: [], south: [], west: [] },
      b: { north: ["a"], east: ["a"], south: ["a"], west: ["a"] },
    },
    seed: 1,
  });
  assert.equal(contradiction.ok, false);
  assert.match(contradiction.error, /contradiction/);
  assert.ok(contradiction.steps >= 1);
  assert.throws(() => solveWfc({ width: 65, height: 1, tiles: ["a"], rules: {} }), /width and height/);
  assert.throws(() => solveWfc({ width: 1, height: 1, tiles: Array.from({ length: 31 }, (_, i) => `t${i}`) }), /tiles are supported/);
  assert.throws(() => solveWfc({ width: 1, height: 1, tiles: ["a", "a"] }), /unique/);
});

test("editor tools: every tool validates, file changes need exactly one confirm, replay refused", () => {
  assert.ok(EDITOR_TOOLS.length >= 8);
  assert.match(describeEditorTools(), /editor\.createObject/);
  assert.equal(planEditorAction("editor.nope", {}).ok, false);
  assert.equal(planEditorAction("editor.list", {}).ok, false, "authority table is required");
  const session = createEditorSession({ objects: [{ id: "box", asset: "rock.a", at: [0, 0, 0] }] });
  const valid = {
    "editor.list": {},
    "editor.inspect": { id: "box" },
    "editor.select": { id: "box" },
    "editor.createObject": { id: "new-box", asset: "rock.a", x: 1, y: 2, z: 3 },
    "editor.moveObject": { id: "box", x: 2, y: 3, z: 4 },
    "editor.deleteObject": { id: "box" },
    "editor.writeFile": { path: "scripts/hello.js", content: "export const ok = true;\n" },
    "editor.saveScene": { name: "harbour-edit" },
    "editor.play": {},
    "editor.pause": {},
    "editor.stop": {},
  };
  for (const tool of EDITOR_TOOLS) {
    const plan = planEditorAction(tool.id, valid[tool.id], { table: authority });
    assert.equal(plan.ok, true, `${tool.id}: ${(plan.errors || []).join("; ")}`);
    assert.equal(plan.writesFiles, tool.writesFiles);
    if (tool.writesFiles) {
      assert.equal(plan.requiresConfirm, true, `${tool.id} changes files so confirms once`);
      assert.equal(plan.confirmations, 1);
    } else {
      assert.equal(plan.requiresConfirm, false);
      assert.equal(plan.confirmations, 0);
    }
  }
  // Ladder rung and one-confirm rule: edit is alone but still one confirm; delete-foreign is ask but still one confirm.
  const editPlan = planEditorAction("editor.writeFile", valid["editor.writeFile"], { table: authority });
  assert.equal(editPlan.rung, "alone");
  assert.equal(editPlan.rule, "repo-small");
  assert.equal(editPlan.requiresConfirm, true);
  assert.equal(editPlan.confirmations, 1);
  const deleteForeign = planEditorAction("editor.deleteObject", valid["editor.deleteObject"], { table: authority, owns: false });
  assert.equal(deleteForeign.rung, "ask");
  assert.equal(deleteForeign.rule, "delete-not-ours");
  assert.equal(deleteForeign.confirmations, 1, "an ask rung still only prompts once");
  // Unconfirmed plan leaves the session untouched.
  const fresh = createEditorSession({ objects: [{ id: "box", asset: "rock.a", at: [0, 0, 0] }] });
  const before = JSON.stringify({ objects: fresh.objects, files: fresh.files, playing: fresh.playing });
  for (const tool of EDITOR_TOOLS.filter((t) => t.writesFiles)) {
    const plan = planEditorAction(tool.id, valid[tool.id], { table: authority });
    const refused = applyEditorAction(plan, { adapter: fresh });
    assert.equal(refused.ok, false);
    assert.equal(refused.needsConfirm, true);
    assert.equal(refused.confirmations, 1);
  }
  assert.equal(JSON.stringify({ objects: fresh.objects, files: fresh.files, playing: fresh.playing }), before, "no unconfirmed file change");
  // Confirmed plan applies once; replaying the same plan is refused.
  const writePlan = planEditorAction("editor.writeFile", valid["editor.writeFile"], { table: authority });
  const applied = applyEditorAction(writePlan, { adapter: fresh, confirmed: true });
  assert.equal(applied.ok, true);
  assert.equal(applied.applied, true);
  assert.equal(fresh.files["scripts/hello.js"], "export const ok = true;\n");
  const replay = applyEditorAction(writePlan, { adapter: fresh, confirmed: true });
  assert.equal(replay.ok, false);
  assert.match(replay.error, /already applied|one confirm/i);
  assert.equal(fresh.mutations, 1);
  // Confirmed delete removes the object, confirmed create obeys the object cap.
  const deletePlan = planEditorAction("editor.deleteObject", valid["editor.deleteObject"], { table: authority, owns: true });
  assert.equal(applyEditorAction(deletePlan, { adapter: fresh, confirmed: true }).ok, true);
  assert.equal(fresh.objectCount(), 0);
  for (let i = 0; i < EDITOR_SAFE_LIMITS.maxObjects; i += 1) {
    const name = `o${i}`;
    const p = planEditorAction("editor.createObject", { id: name, asset: "rock.a", x: 0, y: 0, z: 0 }, { table: authority });
    assert.equal(applyEditorAction(p, { adapter: fresh, confirmed: true }).ok, true);
  }
  const over = planEditorAction("editor.createObject", { id: "overtop", asset: "rock.a", x: 0, y: 0, z: 0 }, { table: authority });
  const capped = applyEditorAction(over, { adapter: fresh, confirmed: true });
  assert.equal(capped.ok, false);
  assert.match(capped.error, /object limit/);
  assert.equal(fresh.objectCount(), EDITOR_SAFE_LIMITS.maxObjects);
});

test("editor tools: safe path and argument limits are total (property)", () => {
  const rng = seeded(23);
  const badPaths = ["../escape.js", "/etc/passwd", "assets/../../x.js", "scripts\\x.js", "assets/", "assets/.hidden.js", "assets/x.sh", "scenes/a/b.json", "C:/x.js", "scripts/a b.js", "assets/a.js\0.png"];
  for (const path of badPaths) assert.equal(isSafeEditorPath(path), false, path);
  for (const path of ["assets/a.png", "assets/sub/a.glb", "scripts/a.js", "scenes/room.json", "assets/a.txt"]) assert.equal(isSafeEditorPath(path), true, path);
  const allowedRoots = ["assets/", "scripts/", "scenes/"];
  for (let i = 0; i < 100; i += 1) {
    const depth = 1 + Math.floor(rng() * 3);
    const segments = Array.from({ length: depth }, () => (rng() < 0.2 ? ".." : `s${Math.floor(rng() * 1000)}`));
    const ext = [".js", ".json", ".png", ".exe", ""][Math.floor(rng() * 5)];
    const path = `${allowedRoots[Math.floor(rng() * 3)]}${segments.join("/")}${ext}`;
    const valid = isSafeEditorPath(path);
    if (path.includes("..") || path.endsWith(".exe") || path.endsWith("/") || (path.startsWith("scenes/") && depth > 1) || !ext) {
      assert.equal(valid, false, path);
    }
  }
  assert.equal(planEditorAction("editor.writeFile", { path: "../x.js", content: "x" }, { table: authority }).ok, false);
  assert.equal(planEditorAction("editor.writeFile", { path: "assets/x.js", content: "x".repeat(EDITOR_SAFE_LIMITS.maxContentBytes + 1) }, { table: authority }).ok, false);
  assert.equal(planEditorAction("editor.moveObject", { id: "box", x: 1e7, y: 0, z: 0 }, { table: authority }).ok, false);
  assert.equal(planEditorAction("editor.moveObject", { id: "box", x: Number.NaN, y: 0, z: 0 }, { table: authority }).ok, false);
  assert.equal(planEditorAction("editor.list", { extra: "nope" }, { table: authority }).ok, false);
  assert.equal(planEditorAction("editor.createObject", { id: "Bad Name", asset: "rock.a", x: 0, y: 0, z: 0 }, { table: authority }).ok, false);
});

test("asset maps: flat normal/occlusion, spike response, parallax offset, limits", () => {
  const flat = new Float32Array(4 * 4).fill(0.5);
  const normal = normalMapFromHeight({ width: 4, height: 4, heights: flat });
  assert.equal(normal.channels, 3);
  assert.deepEqual([...normal.data.slice(0, 3)], [128, 128, 255]);
  const occ = occlusionMapFromHeight({ width: 4, height: 4, heights: flat });
  assert.ok([...occ.data].every((value) => value === 255));
  const spike = new Float32Array(5 * 5);
  spike[2 + 2 * 5] = 1;
  const steep = normalMapFromHeight({ width: 5, height: 5, heights: spike, strength: 4 });
  const slopeAt = (1 + 2 * 5) * 3;
  assert.notDeepEqual([...steep.data.slice(slopeAt, slopeAt + 3)], [128, 128, 255], "cells next to a spike tilt their normals");
  for (let i = 0; i < steep.data.length; i += 3) {
    const nx = steep.data[i] / 127.5 - 1;
    const ny = steep.data[i + 1] / 127.5 - 1;
    const nz = steep.data[i + 2] / 127.5 - 1;
    assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < 0.02, "normal is approximately unit length");
    assert.ok(steep.data[i + 2] >= 127, "normal z is non-negative");
  }
  const occluded = occlusionMapFromHeight({ width: 5, height: 5, heights: spike, radius: 1 });
  const nextToSpike = occluded.data[1 + 2 * 5];
  const farCorner = occluded.data[0];
  assert.ok(nextToSpike <= 255 && farCorner <= 255);
  assert.ok(nextToSpike < farCorner, "a cell next to a spike is more occluded than a flat corner");
  const parallax = parallaxMapFromHeight({ width: 5, height: 5, heights: spike, depth: 0.1 });
  assert.equal(parallax.data.length, 25);
  const [u1, v1] = parallax.offset(0.5, 0.5);
  assert.ok(u1 < 0.5 && v1 < 0.5, "higher height shifts the sample");
  const [uLow] = parallax.offset(0.25, 0.25);
  assert.ok((0.5 - u1) > (0.25 - uLow), "higher height shifts more than a flat sample");
  const sprite = heightFromSprite({ width: 2, height: 1, pixels: [255, 255, 255, 255, 0, 0, 0, 255], alpha: true });
  assert.deepEqual([...sprite], [1, 0]);
  assert.throws(() => normalMapFromHeight({ width: 0, height: 1, heights: [] }), /positive integers/);
  assert.throws(() => normalMapFromHeight({ width: 2, height: 2, heights: [1, 2, 3] }), /heights must have/);
  assert.throws(() => normalMapFromHeight({ width: 2, height: 2, heights: [1, Number.NaN, 3, 4] }), /finite/);
  assert.throws(() => occlusionMapFromHeight({ width: 2, height: 2, heights: [0, 0, 0, 0], radius: 0 }), /radius/);
});
