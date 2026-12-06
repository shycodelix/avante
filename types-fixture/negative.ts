/* ---------------------------------------------------------------------------
   Negative fixtures: every line below must fail to compile, which is what
   `@ts-expect-error` asserts. If a declaration silently loosens — a `Vec3`
   becoming `any`, an arity becoming optional — the directive becomes unused and
   `npm run typecheck` fails. A declaration is only as strong as the mistakes it
   refuses.
   --------------------------------------------------------------------------- */

import {
  PRESET_BADGE,
  adaptResolution,
  batchInstances,
  buildSectorMesh,
  createHeightSampler,
  createSectorCache,
  planStream,
  readInChunks,
  sectorPlan,
} from "@avante/sdk";
import type { Engine } from "@avante/sdk";

declare const engine: Engine;

export async function negatives(): Promise<void> {
  // @ts-expect-error — a Vec3 needs all three components
  engine.raycast({ x: 0, y: 0 }, 10);

  // @ts-expect-error — the result is a Hit (or null), never a distance
  const distance: number = engine.raycast({ x: 0, y: 0, z: -1 }, 10);

  // @ts-expect-error — spawnTarget takes four numbers
  engine.spawnTarget(0, 1.65);

  // @ts-expect-error — dispose takes nothing
  engine.dispose(1);

  // @ts-expect-error — frameMs is a number, not a string
  adaptResolution(1, { frameMs: "16" });

  // @ts-expect-error — the badge map is keyed by preset id
  PRESET_BADGE.cinematic;

  // @ts-expect-error — readInChunks needs a source
  await readInChunks();

  // @ts-expect-error — a sector plan needs a seed and both coordinates
  sectorPlan(7, 0);

  // @ts-expect-error — a mesh stride is a number of cells, not a string
  buildSectorMesh(sectorPlan(7, 0, 0), { stride: "8" });

  // @ts-expect-error — the cache limit is a number
  createSectorCache({ limit: "lots" });

  // @ts-expect-error — a sampler is keyed by a numeric seed
  createHeightSampler("7");

  // @ts-expect-error — a stream plan needs a camera position
  planStream({ budget: 4 });

  // @ts-expect-error — motion is one of two words, not a tier name
  batchInstances([], { motion: "cinematic" });

  return void distance;
}
