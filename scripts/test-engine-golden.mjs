import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { createEngine } from "../packages/avante-engine-sdk/src/engine.js";

/**
 * The fixture `crates/avante-engine/tests/engine_golden.rs` reads too.
 *
 * One file, both runtimes: the walk's gravity, the fixed step, the shot's
 * nearest-hit rule, the headshot window, the gearbox, the yaw order and the
 * cartridge are recorded once, in `tests/fixtures/engine-golden.json`, and
 * replayed here on the JavaScript mirror and there on the Rust world. A rule
 * that moves on one side fails a build on the other, which is the only way a
 * fallback nobody runs in CI stays a mirror instead of a second engine.
 *
 * In Node the module cannot load — `/avante/...` is not a file — so
 * `createEngine` takes the mirror rung, which is the code under test.
 * `stats().cells` is not compared: the mirror holds no grid, and pretending it
 * did would be a fake number rather than parity.
 */
const FIXTURE = JSON.parse(
  readFileSync(
    new URL("../crates/avante-engine/tests/fixtures/engine-golden.json", import.meta.url),
    "utf8",
  ),
);

const ATOL = 8e-4;
const RTOL = 1e-4;

/** The same snapshot shape the Rust test builds, key for key. */
function snapshot(engine) {
  const state = engine.state();
  const stats = engine.stats();
  return {
    state: {
      px: state.px,
      py: state.py,
      pz: state.pz,
      vx: state.vx,
      vy: state.vy,
      vz: state.vz,
      ticks: state.ticks,
      fired: state.fired,
      hits: state.hits,
      headshots: state.headshots,
      alive: state.alive,
      distance: state.distance,
      speed: state.speed,
      gear: state.gear,
      rpm: state.rpm,
      boost: state.boost,
      driving: state.driving,
      drift: state.drift,
      handbrake: state.handbrake,
    },
    stats: {
      queries: stats.queries,
      candidates: stats.candidates,
      hits: stats.hits,
      shapes: stats.shapes,
      broadphase: stats.broadphase,
    },
    cartridge: engine.cartridge(),
  };
}

/** Compares only the keys the fixture records; the mirror may carry extras. */
function compare(path, want, got, problems) {
  if (want === null) {
    if (got !== null) problems.push(`${path} is ${JSON.stringify(got)}, expected null`);
    return;
  }
  if (Array.isArray(want)) {
    if (!Array.isArray(got)) {
      problems.push(`${path} is not an array`);
      return;
    }
    if (want.length !== got.length) {
      problems.push(`${path} has ${got.length} entries, expected ${want.length}`);
      return;
    }
    want.forEach((entry, index) => compare(`${path}[${index}]`, entry, got[index], problems));
    return;
  }
  if (typeof want === "object") {
    if (typeof got !== "object" || got === null) {
      problems.push(`${path} is not an object`);
      return;
    }
    for (const [key, value] of Object.entries(want)) {
      if (!(key in got)) problems.push(`${path}.${key} is missing`);
      else compare(`${path}.${key}`, value, got[key], problems);
    }
    return;
  }
  if (typeof want === "number") {
    if (typeof got !== "number") {
      problems.push(`${path} is ${JSON.stringify(got)}, expected ${want}`);
      return;
    }
    const tolerance = ATOL + Math.abs(want) * RTOL;
    if (Math.abs(got - want) > tolerance) problems.push(`${path} is ${got}, expected ${want}`);
    return;
  }
  if (want !== got) problems.push(`${path} is ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
}

test("the mirror replays the shared golden scenario", async () => {
  const engine = await createEngine({ seed: FIXTURE.seed, tier: "high" });
  assert.equal(engine.backend, "js", "the fixture has to be replayed on the mirror");

  try {
    for (const target of FIXTURE.targets) {
      engine.spawnTarget(target.x, target.y, target.z, target.r);
    }
    for (const box of FIXTURE.boxes) {
      engine.spawnBox({ x: box.min[0], y: box.min[1], z: box.min[2] }, { x: box.max[0], y: box.max[1], z: box.max[2] });
    }

    const problems = [];
    for (const phase of FIXTURE.phases) {
      if (typeof phase.driving === "boolean") engine.setDriving(phase.driving);
      for (const step of phase.steps || []) {
        for (let frame = 0; frame < step.frames; frame += 1) {
          engine.advance(step.dt, { ...step.input });
        }
      }

      const shots = (phase.fire || []).map((shot) => {
        const hit = engine.fire({ x: shot.dir[0], y: shot.dir[1], z: shot.dir[2] }, shot.max);
        return hit ? { t: hit.t, id: hit.id, target: hit.target } : null;
      });
      const actual = snapshot(engine);
      if (shots.length) actual.hits = shots;
      compare(phase.name, phase.expect, actual, problems);
    }

    assert.deepEqual(
      problems,
      [],
      `the JavaScript mirror no longer matches tests/fixtures/engine-golden.json:\n  ${problems.join("\n  ")}`,
    );
  } finally {
    engine.dispose();
  }
});

test("reverse steering mirrors without turning at rest or leaving a wall", async () => {
  async function drive(steer, brake, { wall = false, batch = 1 } = {}) {
    const engine = await createEngine({ seed: 8 });
    assert.equal(engine.backend, "js");
    engine.setDriving(true);
    if (wall) engine.spawnBox({ x: -10, y: 0, z: 3 }, { x: 10, y: 2, z: 3.5 });
    for (let i = 0; i < 240; i += batch)
      engine.advance(batch / 120, { steer, brake });
    const result = engine.cartridge();
    engine.dispose();
    assert.equal(result.ticks, 240);
    return result;
  }

  const [left, right] = await Promise.all([drive(-1, 1), drive(1, 1)]);
  assert.ok(left.car.heading > .05 && right.car.heading < -.05,
    `opposite reverse yaw: ${left.car.heading}, ${right.car.heading}`);
  assert.ok(left.player[0] < -.04 && right.player[0] > .04, "the chassis follows the reverse yaw");
  assert.ok(Math.abs(left.car.heading + right.car.heading) < 1e-5);
  assert.ok(Math.abs(left.player[0] + right.player[0]) < 1e-5);
  for (const result of [left, right]) {
    assert.ok(result.car.speed >= -8 && result.car.speed < -.5);
    assert.ok(result.player[2] > .5);
  }
  assert.deepEqual(await drive(1, 1, { batch: 2 }), right, "60 Hz host feeds the same 120 Hz ticks");
  const straight = await drive(0, 1);
  assert.deepEqual([straight.car.heading, straight.player[0]], [0, 0]);
  const parked = await drive(1, 0);
  assert.deepEqual([parked.car.heading, parked.player], [0, [0, .7, 0]]);
  const blocked = await drive(1, 1, { wall: true });
  assert.ok(blocked.player[2] <= 3 - 1.05 + 1e-5);
});
