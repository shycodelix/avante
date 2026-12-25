/* ---------------------------------------------------------------------------
   test-kanda-seeds — R-230: seed-deterministic Kanda world, street, interior,
   crowd and encounter generation plus the merge stability gate.

   Invariants:
   1. Same seed -> byte-identical JSON for every generator, in any call order.
   2. Different seeds -> different output for each generator.
   3. Crowd generation is static data only (no instancing/draw-call plan) and
      bounded, so the 49-call lane is untouched.
   4. The stability gate passes only when frame, memory, deterministic state,
      crash and regression checks all pass; one failure blocks merge.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";

import {
  KANDA_SEED_DOMAINS,
  generateCrowd,
  generateEncounter,
  generateInterior,
  generateKandaWorld,
  generateStreet,
  seedHash,
} from "../packages/avante-engine/src/kanda-seeds.js";
import { STABILITY_FAIL_CODES, createStabilityGate } from "../packages/avante-engine-sdk/src/stability-gate.js";

const seeds = [0, 1, 42, 20261222, 0xffffffff];
const generators = [
  ["street", generateStreet],
  ["interior", generateInterior],
  ["crowd", generateCrowd],
  ["encounter", generateEncounter],
  ["world", generateKandaWorld],
];

test("same seed gives byte-identical output for every generator", () => {
  for (const [name, generate] of generators) {
    for (const seed of seeds) {
      const a = JSON.stringify(generate(seed));
      const b = JSON.stringify(generate(seed));
      assert.equal(a, b, `${name} seed ${seed} repeats byte for byte`);
      assert.match(seedHash(seed), /^[0-9a-f]{8}$/);
    }
  }
  const world = generateKandaWorld(42);
  assert.equal(JSON.stringify(world), JSON.stringify(generateKandaWorld(42)));
  assert.deepEqual(Object.keys(world).sort(), ["crowd", "encounter", "interior", "seed", "street", "version"]);
});

test("call order does not leak state between generators", () => {
  const before = JSON.stringify(generateStreet(7));
  generateStreet(8);
  generateCrowd(9);
  const after = JSON.stringify(generateStreet(7));
  assert.equal(after, before);
});

test("different seeds differ and domains are named", () => {
  assert.deepEqual(KANDA_SEED_DOMAINS, ["world", "street", "interior", "crowd", "encounter"]);
  for (const [name, generate] of generators) {
    const values = new Set(seeds.map((seed) => JSON.stringify(generate(seed))));
    assert.equal(values.size, seeds.length, `${name} separates all test seeds`);
  }
});

test("crowd output is bounded static data with no instancing or draw-call plan", () => {
  const crowd = generateCrowd(20261222);
  assert.ok(crowd.people.length > 0 && crowd.people.length <= 48);
  assert.equal(crowd.instanced, false);
  assert.equal(crowd.drawCalls, 0);
  const text = JSON.stringify(crowd);
  assert.doesNotMatch(text, /InstancedMesh|instanced\":true|drawCalls\":[1-9]/);
  for (const person of crowd.people) {
    assert.equal(typeof person.x, "number");
    assert.equal(typeof person.z, "number");
    assert.ok(person.x >= 0 && person.x <= 1);
    assert.ok(person.z >= 0 && person.z <= 1);
  }
});

test("stability gate passes a clean run and blocks every failed invariant", () => {
  const clean = createStabilityGate({ budgets: { frameMs: 16.7, p95Ms: 16, memoryMB: 512 } });
  for (let i = 0; i < 120; i += 1) clean.frame(i % 20 === 0 ? 16 : 9 + (i % 3));
  clean.memory(256);
  clean.state("world", "abc123");
  clean.state("world", "abc123");
  const passed = clean.result();
  assert.equal(passed.ok, true);
  assert.equal(passed.code, null);
  assert.deepEqual(passed.failures, []);

  const slow = createStabilityGate({ budgets: { frameMs: 16.7, p95Ms: 16, memoryMB: 512 } });
  for (let i = 0; i < 100; i += 1) slow.frame(25);
  assert.equal(slow.result().ok, false);
  assert.equal(slow.result().code, STABILITY_FAIL_CODES.FRAME_BUDGET);
  assert.equal(slow.allowsMerge(), false);

  const heavy = createStabilityGate({ budgets: { frameMs: 16.7, p95Ms: 16, memoryMB: 512 } });
  heavy.frame(8);
  heavy.memory(700);
  assert.equal(heavy.result().code, STABILITY_FAIL_CODES.MEMORY_BUDGET);

  const drift = createStabilityGate({ budgets: { frameMs: 16.7, p95Ms: 16, memoryMB: 512 } });
  drift.frame(8);
  drift.state("crowd", "one");
  drift.state("crowd", "two");
  assert.equal(drift.result().code, STABILITY_FAIL_CODES.NON_DETERMINISTIC);

  const crashed = createStabilityGate({ budgets: { frameMs: 16.7, p95Ms: 16, memoryMB: 512 } });
  crashed.frame(8);
  crashed.crash("segfault in interior stream");
  assert.equal(crashed.result().code, STABILITY_FAIL_CODES.CRASH);

  const regressed = createStabilityGate({ budgets: { frameMs: 16.7, p95Ms: 16, memoryMB: 512 } });
  regressed.frame(8);
  regressed.regression("street-tris", 49026, 51000);
  assert.equal(regressed.result().code, STABILITY_FAIL_CODES.REGRESSION);
});

test("an empty gate is not mergeable and a gate with no frames says so", () => {
  const empty = createStabilityGate({ budgets: { frameMs: 16.7, p95Ms: 16, memoryMB: 512 } });
  const result = empty.result();
  assert.equal(result.ok, false);
  assert.equal(result.code, STABILITY_FAIL_CODES.NO_FRAMES);
});
