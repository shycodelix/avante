#!/usr/bin/env node
/* R-579: source-pinned Blender Skills catalog and reference-only lesson. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { knowledgeDocsFromParts, buildKnowledgeIndex, searchKnowledge } from "../packages/avante-engine-sdk/src/ava-index.js";
import { parseLessons } from "../packages/avante-engine-sdk/src/knowledge.js";

const DOC = readFileSync("docs/BLENDER-SKILLS-REFERENCE.md", "utf8");
const LESSONS = readFileSync("knowledge/LESSONS.md", "utf8");
const PIN = "a681018a9acf664e9e0d3a23f4581aa7e774fae0";

// Independently transcribed from the canonical tree at the pinned commit.
const EXPECTED_IDS = [
  "analog-found-footage-horror", "animation", "anime-style", "apocalypse-worlds", "archviz",
  "asset-optimization", "biome-worlds", "blender-director", "blender-modeler", "body-horror-style",
  "brutalist-mood", "camera-cinematography", "cartoon-style", "character-archetypes", "character-artist",
  "chibi-style", "cloth-sim", "collision-proxy", "comic-book-style", "compositing",
  "cosmic-eldritch-horror", "cozy-wholesome-mood", "creature-artist", "dark-gritty-mood", "dream-surreal-mood",
  "dream-weirdcore-style", "environment-artist", "export-pipeline", "fantasy-worlds", "folk-horror-style",
  "frutiger-aero-style", "genre-action-combat", "genre-card-party-idle", "genre-metroidvania-roguelike", "genre-narrative-vn",
  "genre-open-world-sandbox", "genre-puzzle-platformer", "genre-racing-sports", "genre-rpg", "genre-shooter",
  "genre-soulslike", "genre-stealth", "genre-strategy-sim", "genre-survival", "geometry-nodes",
  "godot-export", "hair-groom", "hand-painted-style", "hard-surface", "hd-2d-style",
  "historical-worlds", "horror-style", "indie-horror-aesthetics", "isometric-style", "lighting",
  "liminal-space-style", "lod-pipeline", "lookdev", "lowpoly-style", "manga-style",
  "mascot-puppet-horror", "materials", "meshy-3d", "minimalist-style", "neon-retrofuturism",
  "noir-style", "painterly-style", "physics-sim", "pixel-art-style", "procedural-modeling",
  "prop-artist", "psx-horror-style", "qa-review", "realistic-style", "rendering",
  "retopology", "retro-16bit-style", "retro-8bit-style", "rigging", "scene-assembly",
  "sci-fi-punk-worlds", "sculpting", "set-dressing", "stop-motion-craft-style", "stylized-style",
  "texture-workflow", "unity-export", "unreal-export", "uv-workflow", "vector-style",
  "vegetation-artist", "vehicle-artist", "vfx-fx", "visual-console-eras", "voxel-style",
];

test("R-579 invariant catalog: all 95 canonical Blender Skills IDs are indexed once at the pinned commit", () => {
  assert.equal(EXPECTED_IDS.length, 95);
  assert.equal(new Set(EXPECTED_IDS).size, 95);
  assert.match(DOC, new RegExp(`commit[^\\n]*${PIN}|${PIN}`), "pin must be present");
  assert.match(DOC, /arjun988\/blender-skills/);
  assert.match(DOC, /MIT/);
  assert.match(DOC, /index, not executable skill installation/i);
  assert.match(DOC, /duplicate[^\n]*Cursor|Cursor[^\n]*mirror/i);
  const section = DOC.slice(DOC.indexOf("## Canonical skill ID index"));
  const block = /```text\n([\s\S]*?)```/.exec(section);
  assert.ok(block, "canonical ID fenced block must exist");
  const indexed = block[1].trim().split(/\s+/);
  assert.equal(indexed.length, 95, "index must list 95 IDs");
  assert.equal(new Set(indexed).size, 95, "index must not list a duplicate ID");
  assert.deepEqual(indexed, EXPECTED_IDS);
  assert.doesNotMatch(section.slice(0, 80), /install/i);
});

test("R-579 invariant handoff: PS2 asset handoff guidance covers source, metres, facing/pivot, budgets and import evidence", () => {
  for (const pattern of [
    /asset-specific rights stay separate/i,
    /real-world metres and expected bounds/i,
    /100x\s*scale/i,
    /facing and pivot/i,
    /distinct\s+asymmetric marker/i,
    /project-specific budgets/i,
    /target import must be a distinct\s+observation/i,
    /target-loader result distinct from export\s+success/i,
    /export success alone/i,
    /reversed axis\/facing/i,
    /wrong pivot/i,
    /missing or\s+inconsistent provenance/i,
    /missing or\s+inconsistent receipt/i,
    /export-success-only evidence misrepresented as\s+imported/i,
    /synthetic\s+fixture receipt does not\s+execute Blender/i,
    /no speed target/i,
  ]) assert.match(DOC, pattern);
  assert.match(DOC, /PS1 used affine\s+textures, low polygons/i);
  assert.match(DOC, /PS2 allowed\s+more triangles/i);
  assert.match(DOC, /Kanda[\s\S]*author\.py[\s\S]*omitted normals/i);
  assert.match(DOC, /prep\.js[\s\S]*demand-loads/i);
  assert.match(DOC, /Room 03 uses its own\s+deterministic JavaScript/i);
  assert.match(DOC, /932b3243/);
  assert.match(DOC, /1dd3c8b1/);
});

test("R-579 invariant provenance: SimReady addendum and Shy texture-proof gaps are kept separate and honest", () => {
  for (const pattern of [
    /c87614185fef57102b9c9dc1d44b5fa7a2a5d844/,
    /3,285 USD entries/,
    /about 506 GB/,
    /CC BY 4\.0/,
    /b11d3920b1f7c9a3836080c38f8c56aa36b70f5a/,
    /grocery_condiment_pepperShaker_a01/,
    /28\.5 MB/,
    /9,359 B/,
    /1\.53 MB/,
    /13\.31 MB/,
    /BOM[\s\S]*source hashes, not independently verified downloaded bytes/i,
    /CC BY 4\.0\*\*, not MIT and not CC0|CC BY 4\.0[^\n]*not MIT and not CC0/i,
    /2426d5216974c8c16cd48a4bd8dcfda3e8f5095d/,
    /verify-3d-assets\.mjs[\s\S]*targets only the[\s\S]*CC0 open-world manifest/i,
    /Kanda's manifest[\s\S]*separate path/i,
    /verify-glb-parse\.mjs[\s\S]*1x1 stub image/i,
    /GLB may also reference external resources/i,
    /no local browser or GLTFLoader target runtime is installed/i,
    /offline parser\/fixture verification only/i,
  ]) assert.match(DOC, pattern);
});

test("R-579 invariant lesson: k-0048 is one verified reference-only lesson and prior Kanda lessons are preserved", () => {
  const entries = parseLessons(LESSONS);
  assert.equal(entries.filter((entry) => entry.id === "k-0048").length, 1);
  const lesson = entries.find((entry) => entry.id === "k-0048");
  assert.equal(lesson.status, "verified");
  assert.match(lesson.trap, /reference catalog only/i);
  assert.match(lesson.trap, /95 canonical skill IDs/);
  assert.match(lesson.trap, /do not install it, copy its Cursor mirror/i);
  assert.match(lesson.trap, /export success/i);
  assert.match(lesson.trap, /CC BY 4\.0 reference only/i);
  assert.match(lesson.trap, /1x1 image/i);
  assert.match(lesson.proof, new RegExp(PIN));
  assert.match(lesson.proof, /2426d5216974c8c16cd48a4bd8dcfda3e8f5095d/);
  assert.match(lesson.license, /MIT reference only; asset-specific rights separate/i);

  const docs = knowledgeDocsFromParts({ lessonsText: LESSONS });
  const reference = docs.find((doc) => doc.source === "knowledge/LESSONS.md#k-0048");
  assert.equal(reference?.verification, "verified");
  assert.match(reference.text, /fixture parser proof is weaker than browser\/GLTFLoader capture/i);
  const index = buildKnowledgeIndex(docs);
  const hits = searchKnowledge(index, "Blender Skills PS2 static prop export handoff target loader receipt provenance", { limit: 5 });
  assert.ok(hits.some((hit) => hit.source.endsWith("#k-0048")));
  assert.equal(searchKnowledge(index, "sourdough bread recipe", { limit: 4 })
    .some((hit) => hit.source.endsWith("#k-0048")), false);

  for (const [id, proof] of [
    ["k-0044", /55adb0e92e599e735307c6fcaff0795d645e003e/],
    ["k-0046", /b911e1bdd3ed19347c0cd14aa8fb0dfdf3f10716/],
    ["k-0047", /5a620437232a030cf2c41bc50b584d848903a0a6/],
  ]) {
    const doc = docs.find((entry) => entry.source === `knowledge/LESSONS.md#${id}`);
    assert.equal(doc?.verification, "verified", id);
    assert.match(doc.proof, proof, id);
  }
  const floorHits = searchKnowledge(index, "Kanda lounge satin oak floor albedo normal roughness", { limit: 4 });
  assert.ok(floorHits.some((hit) => hit.source.endsWith("#k-0047")));
});
