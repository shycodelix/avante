import assert from "node:assert/strict";
import { test } from "node:test";

import {
  LOOK_SENSITIVITY,
  ROOM_STEP,
  createRoomPhysics,
} from "../packages/avante-engine-sdk/src/physics-input.js";

/** Run `seconds` of simulation at the display's 120 Hz tick rate. */
function settle(sim, seconds, dt = ROOM_STEP) {
  const ticks = Math.round(seconds / dt);
  for (let index = 0; index < ticks; index += 1) sim.step(dt);
}

test("a dropped prop comes to rest on the floor, not through it", () => {
  const sim = createRoomPhysics({
    props: [{ id: "mug", x: 0, y: 1.2, z: 0, radius: 0.04, mass: 0.35 }],
  });
  settle(sim, 4);
  const [mug] = sim.bodies;
  assert.ok(Math.abs(mug.pos.y - mug.radius) < 1e-6, `rests at ${mug.pos.y}`);
  assert.equal(mug.asleep, true);
});

test("an idle room stops integrating: a settled prop is frozen", () => {
  const sim = createRoomPhysics({ props: [{ id: "can", x: 0, y: 0.6, z: 0 }] });
  settle(sim, 3);
  const stepsAtRest = sim.stats().steps;
  const y = sim.bodies[0].pos.y;
  settle(sim, 2);
  assert.equal(sim.bodies[0].pos.y, y, "a sleeping body must not drift");
  assert.ok(sim.stats().steps > stepsAtRest, "ticks still advance for the rest of the room");
  assert.equal(sim.stats().awake, 0);
});

test("an impulse changes velocity by impulse over mass, and wakes the body", () => {
  const sim = createRoomPhysics({
    props: [{ id: "controller", x: 0, y: 0.08, z: 0, mass: 0.5, radius: 0.06 }],
  });
  settle(sim, 1);
  assert.equal(sim.bodies[0].asleep, true);

  assert.equal(sim.impulse("controller", { x: 2, y: 0, z: 0 }), true);
  assert.equal(sim.bodies[0].asleep, false);
  assert.ok(Math.abs(sim.bodies[0].vel.x - 4) < 1e-9, "2 N·s on 0.5 kg is 4 m/s");

  assert.equal(sim.impulse("not-a-prop", { x: 1, y: 0, z: 0 }), false);
});

test("an off-centre impulse adds spin, a centred one does not", () => {
  const sim = createRoomPhysics({
    props: [{ id: "can", x: 0, y: 0.5, z: 0, mass: 0.4 }],
  });
  sim.impulse("can", { x: 0, y: 0, z: 1 }, { x: 0.05, y: 0, z: 0 });
  const spinning = sim.bodies[0].spin;
  assert.ok(Math.abs(spinning) > 0.01, `off-centre spin ${spinning}`);

  const centred = createRoomPhysics({ props: [{ id: "can", x: 0, y: 0.5, z: 0, mass: 0.4 }] });
  centred.impulse("can", { x: 0, y: 0, z: 1 });
  assert.equal(centred.bodies[0].spin, 0);
});

test("a spring-mounted prop returns to its rest pose", () => {
  const sim = createRoomPhysics({
    props: [
      {
        id: "lamp-arm",
        x: 0,
        y: 0.9,
        z: 0,
        mass: 0.8,
        radius: 0.02,
        mount: { to: { x: 0, y: 1, z: 0 }, stiffness: 60, damping: 8 },
      },
    ],
  });
  settle(sim, 2);
  const arm = sim.bodies[0];
  assert.ok(Math.abs(arm.pos.y - 1) < 0.01, `settles at ${arm.pos.y}, not 1`);
});

test("restitution decides how high a prop bounces", () => {
  const apex = (restitution) => {
    const sim = createRoomPhysics({
      props: [{ id: "ball", x: 0, y: 1, z: 0, radius: 0.05, restitution }],
      in: undefined,
    });
    let highest = 0;
    let bounced = false;
    for (let index = 0; index < 480; index += 1) {
      sim.step(ROOM_STEP);
      const body = sim.bodies[0];
      if (body.vel.y > 0) bounced = true;
      if (bounced) highest = Math.max(highest, body.pos.y);
    }
    return highest;
  };
  const soft = apex(0.1);
  const bouncy = apex(0.8);
  assert.ok(bouncy > soft, `bouncy ${bouncy} should out-bounce soft ${soft}`);
  assert.ok(bouncy < 1, `a bounce cannot exceed the drop height (${bouncy})`);
});

test("step() advances whole 120 Hz ticks and reports the leftover alpha", () => {
  const sim = createRoomPhysics({ props: [{ id: "mug", x: 0, y: 1, z: 0 }] });
  sim.step(ROOM_STEP);
  assert.equal(sim.stats().steps, 1);
  sim.step(ROOM_STEP * 2);
  assert.equal(sim.stats().steps, 3);

  const alpha = sim.step(ROOM_STEP / 2);
  assert.ok(Math.abs(alpha - 0.5) < 1e-9, `alpha ${alpha}`);
  assert.equal(sim.stats().steps, 3, "half a tick does not advance the sim");

  assert.equal(sim.step(0), 0.5, "a zero delta keeps the pending alpha");
});

test("snapshot() interpolates between the last two fixed states", () => {
  const sim = createRoomPhysics({ props: [{ id: "mug", x: 0, y: 1, z: 0, radius: 0.04 }] });
  sim.step(ROOM_STEP);
  const body = sim.bodies[0];
  const start = body.prev.y;
  const end = body.pos.y;
  const middle = sim.snapshot(0.5)[0].y;
  assert.ok(Math.abs(middle - (start + end) / 2) < 1e-9, `midpoint ${middle}`);
  assert.equal(sim.snapshot(0)[0].y, start);
  assert.equal(sim.snapshot(1)[0].y, end);
});

test("reset() restores the room and clears the clock", () => {
  const sim = createRoomPhysics({
    props: [{ id: "mug", x: 0.4, y: 1.1, z: -0.2, angle: 0.3 }],
  });
  settle(sim, 1);
  sim.impulse("mug", { x: 3, y: 1, z: -2 });
  assert.notEqual(sim.bodies[0].pos.y, 1.1);

  sim.reset();
  const mug = sim.bodies[0];
  assert.equal(mug.pos.y, 1.1);
  assert.equal(mug.pos.x, 0.4);
  assert.equal(mug.angle, 0.3);
  assert.equal(mug.vel.x, 0);
  assert.equal(sim.stats().steps, 0);
});

test("the simulation is deterministic and leaves no DOM dependency", () => {
  const build = () =>
    createRoomPhysics({
      props: [
        { id: "a", x: 0, y: 1, z: 0, mass: 0.3, restitution: 0.5 },
        { id: "b", x: 0.2, y: 0.8, z: 0.1, mass: 0.6 },
      ],
    });
  const first = build();
  const second = build();
  first.impulse("a", { x: 0.4, y: 0.9, z: -0.2 });
  second.impulse("a", { x: 0.4, y: 0.9, z: -0.2 });
  settle(first, 2);
  settle(second, 2);
  for (const [index, body] of first.bodies.entries()) {
    assert.equal(body.pos.y, second.bodies[index].pos.y);
    assert.equal(body.pos.x, second.bodies[index].pos.x);
  }
});

test("the look-sensitivity catalogue keeps the settings players actually type", () => {
  assert.equal(LOOK_SENSITIVITY.valorant.sensitivity, 0.382);
  assert.equal(LOOK_SENSITIVITY.valorant.dpi, 1600);
  for (const game of ["cs2", "farlight84", "apex"]) {
    assert.equal(LOOK_SENSITIVITY[game].sensitivity, 1.2145892, game);
  }
  assert.equal(LOOK_SENSITIVITY.roblox.sensitivity, 0.094);
  assert.equal(LOOK_SENSITIVITY.pubg.sensitivity, 39);
  assert.equal(LOOK_SENSITIVITY.pubg.scale, "game-slider", "PUBG is not a cm/360 dial");
});

test("an elevated mounted prop sleeps at its mount and wakes on an impulse", () => {
  const target = { x: .5, y: 1.25, z: -.3 };
  const sim = createRoomPhysics({
    props: [{ id: "lamp-arm", x: .46, y: 1.56, z: -.24, mount: { to: target } }],
  });
  settle(sim, 6);
  const [body] = sim.bodies;
  assert.ok(Math.hypot(body.pos.x-target.x, body.pos.y-target.y, body.pos.z-target.z) < .002);
  assert.equal(sim.stats().awake, 0, "equilibrium is the elevated mount, not the floor");
  assert.equal(sim.impulse("lamp-arm", {x:.08,y:.1,z:0}), true);
  assert.equal(sim.stats().awake, 1);
  settle(sim, .25);
  assert.ok(Math.hypot(body.pos.x-target.x, body.pos.y-target.y, body.pos.z-target.z) > .002);
  settle(sim, 6);
  assert.equal(sim.stats().awake, 0);
});
