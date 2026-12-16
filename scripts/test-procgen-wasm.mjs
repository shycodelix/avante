// R-013 #33: the native Rust generator and the JavaScript mirror agree on the
// pinned seeds, sector for sector, across lods and negative coordinates.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BIOMES, heightCm, sectorPlan } from "../packages/avante-engine-sdk/src/procgen.js";

const bytes = readFileSync("public/avante/avante_engine.wasm");
const { instance } = await WebAssembly.instantiate(bytes, {});
const wasm = instance.exports;

const PINS = [
  { seed: 24301, sx: 0, sy: 0 },
  { seed: 9719, sx: 0, sy: 0 },
  { seed: 424242, sx: -3, sy: -2 },
];

test("the module exports the generator ABI", () => {
  for (const name of ["av_sector_digest", "av_biome", "av_height"]) assert.equal(typeof wasm[name], "function", name);
});

test("JS and wasm agree on sector digest, biome and height for each pin", () => {
  let checked = 0;
  for (const pin of PINS) {
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        const sx = pin.sx + dx, sy = pin.sy + dy;
        for (const lod of [0, 1, 2]) {
          const plan = sectorPlan(pin.seed, sx, sy, lod);
          assert.equal(wasm.av_sector_digest(pin.seed >>> 0, sx, sy, lod) >>> 0, plan.digest, `digest ${pin.seed} ${sx},${sy} lod ${lod}`);
          assert.equal(wasm.av_biome(pin.seed >>> 0, sx, sy), BIOMES.indexOf(plan.biome), `biome ${pin.seed} ${sx},${sy}`);
          checked += 1;
        }
        for (const [x, z] of [[sx * 64, sy * 64], [sx * 64 + 17, sy * 64 - 29]]) {
          assert.equal(wasm.av_height(pin.seed >>> 0, x, z), heightCm(pin.seed, x, z), `height ${pin.seed} ${x},${z}`);
          checked += 1;
        }
      }
    }
  }
  assert.ok(checked >= 75);
});

test("same seed and sector always produce the same digest", () => {
  const a = sectorPlan(24301, 1, -1, 0).digest;
  const b = sectorPlan(24301, 1, -1, 0).digest;
  const c = wasm.av_sector_digest(24301, 1, -1, 0) >>> 0;
  assert.equal(a, b);
  assert.equal(a, c);
});
