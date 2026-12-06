#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   smoke-avante — the typed module, actually run.

   `check:avante` proves the artifacts exist and match their stamp. It cannot
   prove the glue and the module still agree, which is the failure that shows up
   as a blank canvas in a browser and nowhere else. Node has WebAssembly, so this
   loads the generated glue, hands it the module bytes, and drives a world:
   spawn, shoot, step, read state, serialise a cartridge, free.

   It runs headless on purpose — no browser, no DOM, no site code.
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";

const GLUE = "public/avante/pkg/avante_engine.js";
const WASM = "public/avante/pkg/avante_engine_bg.wasm";

const problems = [];
const check = (condition, message) => {
  if (!condition) problems.push(message);
};

const glue = await import(`../${GLUE}`).catch(async (error) => {
  console.error(`smoke-avante — cannot load ${GLUE}: ${error.message}`);
  process.exit(1);
});

await glue.default({ module_or_path: readFileSync(WASM) }).catch((error) => {
  console.error(`smoke-avante — cannot instantiate ${WASM}: ${error.message}`);
  process.exit(1);
});

const world = new glue.Avante(0x4a17);

const target = world.spawn_target(0, 1.5, -8, 0.45);
check(Number.isInteger(target), "spawn_target did not return an entity index");

// A box behind the target: the ray must still find the nearer sphere.
world.spawn_box(-14, 0, -22, 14, 0.4, -21.4);

const travelled = world.fire(0, 0, -1, 40);
check(travelled > 0 && travelled < 40, `fire returned ${travelled}, expected a hit before 40 m`);
check(world.last_hit() === target, `last_hit is ${world.last_hit()}, expected the spawned target ${target}`);
check(world.last_hit_target() === true, "a sphere hit was not reported as a target");

// A pure ray must answer without touching the shot counter.
const before = world.state()[7];
world.query(0, 0, -1, 40);
check(world.state()[7] === before, "query() counted as a shot");

// The shot spent the target, so the next one hits nothing.
check(world.fire(0, 0, -1, 40) === -1, "a spent target was still hittable");
check(world.last_hit_target() === false, "a miss left the target flag set");

// Respawn is the engine's decision, not the caller's.
const respawned = world.respawn();
check(respawned >= 0, `respawn returned ${respawned}`);

// Drive: throttle for a second of fixed steps, then read the gearbox back.
world.set_driving(true);
for (let step = 0; step < 60; step += 1) world.advance(1 / 60, 0, 0, 1, 0, 0, 4);
check(world.speed() > 1, `throttle for a second reached ${world.speed()} m/s`);
check(world.gear() >= 1 && world.gear() <= 6, `gear is ${world.gear()}`);

// The state block must match the TypeScript layout: 20 floats, ticks at 6.
const state = world.state();
check(state.length === 20, `state() returned ${state.length} floats, expected 20`);
check(state[6] > 0, "ticks did not advance");
check(state[16] === 1, "state does not report driving");

// The broadphase counters are part of the typed surface too, in the same order
// as the raw `av_stats` block.
const stats = world.stats();
check(stats.length === 6, `stats() returned ${stats.length} floats, expected 6`);
check(stats[3] === 2, `stats reports ${stats[3]} shapes, expected the target and the box`);
check(stats[0] >= 2, `stats counted ${stats[0]} queries, expected at least the two shots`);
check(stats[5] === 0, "two shapes must still take the linear path");

const cartridge = JSON.parse(world.cartridge());
check(cartridge.format === "avante.cartridge", `cartridge format is ${cartridge.format}`);
check(Array.isArray(cartridge.targets) && cartridge.targets.length === 1, "cartridge lost the target");
check(cartridge.roots.length === 6, `cartridge lists ${cartridge.roots?.length} roots`);

const gears = world.gear();

// Freeing twice would throw; once must not.
world.free();

if (problems.length) {
  console.error(`smoke-avante — ${problems.length} failure${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  process.exit(1);
}

console.log(
      `smoke-avante ok: spawn, raycast, query (uncounted), respawn, drive to gear ${gears}, ` +
    `state ×${state.length}, stats ×${stats.length}, cartridge ×${cartridge.roots.length} roots, free`,
);
