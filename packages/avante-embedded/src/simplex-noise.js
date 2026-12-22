/* ---------------------------------------------------------------------------
   Simplex noise adapter for deterministic Kanda street and lighting variation.

   jwagner/simplex-noise.js stays whole in `vendor/simplex-noise` (MIT, pin
   6bfff874f5f0efed6375a9bf27fbd39b3cec6b4e). This small adapter seeds the
   vendor's permutation table with a deterministic generator and exposes 2D,
   3D and fractal noise. No vendor file is copied into MIT source.
   --------------------------------------------------------------------------- */

import { createNoise2D, createNoise3D, createNoise4D, buildPermutationTable } from "../../../vendor/simplex-noise/simplex-noise.ts";

export const SIMPLEX_NOISE = Object.freeze({
  repo: "https://github.com/jwagner/simplex-noise.js",
  pin: "6bfff874f5f0efed6375a9bf27fbd39b3cec6b4e",
  licence: "MIT",
  sourcePath: "vendor/simplex-noise/simplex-noise.ts",
});

const UINT32 = 0x100000000;

/** Small deterministic PRNG; the vendor receives only a random function. */
export function seededRandom(seed) {
  if (!Number.isFinite(seed)) throw new Error("simplex-noise: seed must be a finite number");
  let state = (Number(seed) >>> 0) || 0x9e3779b9;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / UINT32;
  };
}

export function simplexPermutation(seed = 1) {
  return buildPermutationTable(seededRandom(seed));
}

/** Deterministic 2D simplex noise in [-1, 1]. */
export function simplexNoise2D(seed = 1) {
  return createNoise2D(seededRandom(seed));
}

/** Deterministic 3D simplex noise in [-1, 1]. */
export function simplexNoise3D(seed = 1) {
  return createNoise3D(seededRandom(seed));
}

/** Deterministic 4D simplex noise in [-1, 1]. */
export function simplexNoise4D(seed = 1) {
  return createNoise4D(seededRandom(seed));
}

/** Fractal 2D noise with 1..8 octaves, kept inside [-1, 1]. */
export function simplexFbm2D(seed = 1, { octaves = 4, lacunarity = 2, gain = 0.5 } = {}) {
  if (!Number.isInteger(octaves) || octaves < 1 || octaves > 8) {
    throw new Error("simplex-noise: octaves must be an integer from 1 to 8");
  }
  if (!Number.isFinite(lacunarity) || lacunarity <= 1) throw new Error("simplex-noise: lacunarity must be above 1");
  if (!Number.isFinite(gain) || gain <= 0 || gain >= 1) throw new Error("simplex-noise: gain must be between 0 and 1");
  const noise = simplexNoise2D(seed);
  return (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error("simplex-noise: x and y must be finite");
    let sum = 0;
    let amplitude = 1;
    let frequency = 1;
    let norm = 0;
    for (let octave = 0; octave < octaves; octave += 1) {
      sum += amplitude * noise(x * frequency, y * frequency);
      norm += amplitude;
      amplitude *= gain;
      frequency *= lacunarity;
    }
    return Math.max(-1, Math.min(1, sum / norm));
  };
}
