#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-sandbox — Core 4's proofs, plus the data-only space.

   One new space (`harbour-test`), one new prop (`buoy` in the scene file,
   `lantern` placed by the level tool), one new rule (`buoy-lights`) — added
   with data files only, then stepped: the trigger fires, the rule answers.
   Hot reload swaps the space under the running world. The asset pipeline
   refuses a bad licence and a non-glTF magic by name.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  parseScene, saveScene, verifyAsset, importFolder, createWorld, GLTF_MAGIC,
} from "../packages/avante-engine-sdk/src/sandbox.js";

const sceneDoc = JSON.parse(readFileSync("examples/sandbox-space/scene.json", "utf8"));
const assetsDoc = JSON.parse(readFileSync("examples/sandbox-space/assets.json", "utf8"));

test("the harbour space parses, and a bad scene lists every problem", () => {
  const parsed = parseScene(sceneDoc);
  assert.equal(parsed.ok, true, parsed.errors.join("; "));
  assert.equal(parsed.scene.props.length, 2);
  assert.equal(parsed.scene.rules.length, 2);

  const bad = parseScene({ format: "nope", version: 9, name: "Bad Name", props: [{ id: "x" }] });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.length >= 3, `expected several errors, got: ${bad.errors.join("; ")}`);
});

test("the new prop and rule work from data alone: step fires buoy.reached", () => {
  const world = createWorld(sceneDoc);
  // The level tool: place the third prop, snap, rotate — all data.
  world.place({ id: "lantern", asset: "harbour.lantern", at: [1.37, 2.2, 3.91], license: "CC0-1.0" });
  world.snapTo("lantern", { step: 0.5 });
  world.rotateBy("lantern", Math.PI / 8);
  const lantern = world.scene.props.find((p) => p.id === "lantern");
  assert.deepEqual(lantern.at, [1.5, 2, 4]);
  assert.ok(Math.abs(lantern.rotate - Math.PI / 8) < 1e-9);

  const happened = world.step([{ id: "walker", at: [-3.4, 0, 2.6] }]);
  assert.equal(happened.length, 1);
  assert.equal(happened[0].trigger, "buoy-ring");
  assert.equal(happened[0].rule, "buoy-lights", "the data-only rule answered the data-only trigger");

  // save() round-trips: written back, it parses to the same scene.
  const saved = JSON.parse(world.save());
  assert.equal(parseScene(saved).ok, true);
  assert.equal(saved.props.length, 3);
  assert.equal(saveScene(world.scene).includes('"lantern"'), true);
});

test("hot reload swaps the space under a running world and reports the delta", () => {
  const world = createWorld(sceneDoc);
  const next = structuredClone(sceneDoc);
  next.props = next.props.filter((p) => p.id !== "crane");
  next.props.push({ id: "sail", asset: "harbour.sail", at: [0, 0, -2], license: "MIT" });
  const out = world.reload(next);
  assert.equal(out.ok, true);
  assert.deepEqual(out.delta.added, ["sail"]);
  assert.deepEqual(out.delta.removed, ["crane"]);
  // The reload is refused whole when the new document is bad.
  const refused = world.reload({ format: "avante.space", version: 1, name: "x", props: [{ id: "dup" }, { id: "dup" }] });
  assert.equal(refused.ok, false);
  assert.equal(world.scene.name, "harbour-test", "the live scene was untouched by the refused reload");
});

test("the asset pipeline accepts verified glTF and refuses the rest by name", () => {
  assert.equal(GLTF_MAGIC, 0x46546c67);
  const { accepted, refused } = importFolder(assetsDoc);
  assert.deepEqual(accepted.map((a) => a.id), ["harbour.crane", "harbour.buoy"]);
  assert.deepEqual(refused.map((r) => r.id), ["harbour.bad-licence", "harbour.not-glb"]);
  assert.match(refused[0].errors.join("; "), /license/);
  assert.match(refused[1].errors.join("; "), /magic/);
  assert.equal(verifyAsset(accepted[0]).ok, true);
});
