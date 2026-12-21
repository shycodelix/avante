/* ---------------------------------------------------------------------------
   Deterministic street dressing for Lantern Lane.

   One seed gives one byte-identical set of curb props. No clock, no Math.random:
   every value comes from a 32-bit integer hash of (seed, slot, field), so a
   replay or a screenshot test can reproduce the same street exactly.
   --------------------------------------------------------------------------- */

const fnv = (text) => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
};

/** One field in [0, 1) from a seed, a slot and a field name. */
export function seededValue(seed, slot, field) {
  let x = (Number(seed) >>> 0) ^ fnv(`${slot}.${field}`);
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 0x100000000;
}

/** The kinds of low-cost curb dressing the lane reuses from existing geometry. */
export const DRESSING_KINDS = Object.freeze(["crate", "tin", "sack"]);
export const DRESSING_SLOTS = 8;
// The walkable lane runs |x| < 2.6; dressing sits against the walls.
export const DRESSING_CLEAR_X = 2.72;
export const DRESSING_Z_LIMIT = 7.5;

/**
 * The seeded street dressing. Each item carries the existing material key to
 * reuse, its position and scale, and a deterministic tone index. Nothing here
 * requests an asset or adds a material.
 */
export function streetDressing(seed) {
  const props = [];
  for (let slot = 0; slot < DRESSING_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? 1 : -1;
    const kind = DRESSING_KINDS[Math.floor(seededValue(seed, slot, "kind") * DRESSING_KINDS.length) % DRESSING_KINDS.length];
    const x = side * (DRESSING_CLEAR_X + seededValue(seed, slot, "x") * 0.34);
    const z = -DRESSING_Z_LIMIT + seededValue(seed, slot, "z") * DRESSING_Z_LIMIT * 2;
    const unit = 0.26 + seededValue(seed, slot, "size") * 0.2;
    const height = kind === "crate" ? unit * (0.9 + seededValue(seed, slot, "tall") * 0.5) : kind === "tin" ? unit * 0.72 : unit * 0.55;
    const depth = unit * (0.8 + seededValue(seed, slot, "depth") * 0.4);
    const material = kind === "crate" ? "walnut" : kind === "tin" ? "shutter" : "stone";
    const rot = (seededValue(seed, slot, "rot") - 0.5) * 0.7;
    props.push(Object.freeze({ slot, kind, side, x: +x.toFixed(4), z: +z.toFixed(4), width: +unit.toFixed(4), height: +height.toFixed(4), depth: +depth.toFixed(4), rot: +rot.toFixed(4), material }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, props: Object.freeze(props) });
}
