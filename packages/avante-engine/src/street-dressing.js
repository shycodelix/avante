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

/** The next visible detail step: four low planters at the lane edges. */
export const PLANTER_SLOTS = 4;
export const PLANTER_CLEAR_X = 2.72;
// Fixed z stations clear of the counter, vending machine and end walls; the
// seed varies placement inside a small band and the leaf fronds.
const PLANTER_Z = Object.freeze([-6.5, 2.2, 2.55, 5.9]);
export const PLANTER_LEAVES = 3;

/**
 * Seeded planters. Each one is a stone box and three shutter-green fronds
 * (original procedural blocks), so the lane batches them with materials it
 * already draws: no asset request, no new material and no extra draw call.
 */
export function streetPlanters(seed) {
  const planters = [];
  for (let slot = 0; slot < PLANTER_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? 1 : -1;
    const x = side * (PLANTER_CLEAR_X + seededValue(seed, slot, "planter.x") * 0.2);
    const z = PLANTER_Z[slot] + (seededValue(seed, slot, "planter.z") - 0.5) * 0.3;
    const width = 0.34 + seededValue(seed, slot, "planter.width") * 0.12;
    const height = 0.26 + seededValue(seed, slot, "planter.height") * 0.1;
    const depth = 0.62 + seededValue(seed, slot, "planter.depth") * 0.2;
    const leaves = [];
    for (let leaf = 0; leaf < PLANTER_LEAVES; leaf += 1) {
      const t = leaf / (PLANTER_LEAVES - 1) - 0.5;
      leaves.push(Object.freeze({
        x: +(x + side * (seededValue(seed, slot, `leaf.x.${leaf}`) - 0.5) * 0.16).toFixed(4),
        y: +(height + 0.12 + seededValue(seed, slot, `leaf.y.${leaf}`) * 0.16).toFixed(4),
        z: +(z + t * depth * 0.62 + (seededValue(seed, slot, `leaf.z.${leaf}`) - 0.5) * 0.1).toFixed(4),
        w: +(0.055 + seededValue(seed, slot, `leaf.w.${leaf}`) * 0.035).toFixed(4),
        h: +(0.2 + seededValue(seed, slot, `leaf.h.${leaf}`) * 0.18).toFixed(4),
        d: +(0.09 + seededValue(seed, slot, `leaf.d.${leaf}`) * 0.05).toFixed(4),
      }));
    }
    planters.push(Object.freeze({
      slot, kind: "planter", side, x: +x.toFixed(4), z: +z.toFixed(4),
      width: +width.toFixed(4), height: +height.toFixed(4), depth: +depth.toFixed(4),
      material: "stone", leafMaterial: "shutter", leaves: Object.freeze(leaves),
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, planters: Object.freeze(planters) });
}

/** The next visible detail step: six low curb bollards along the lane edges. */
export const BOLLARD_SLOTS = 6;
export const BOLLARD_CLEAR_X = 2.74;
// Fixed z stations clear of the counter, planters and end walls; the seed varies
// placement inside a small band and the post height.
const BOLLARD_Z = Object.freeze([-6.9, -4.6, -2.6, 3.4, 5.5, 6.9]);

/**
 * Seeded curb bollards. Each one is a stone base and a rail post (original
 * procedural blocks, CC0), so the lane batches them with materials it already
 * draws: no asset request, no new material and no extra draw call.
 */
export function streetBollards(seed) {
  const bollards = [];
  for (let slot = 0; slot < BOLLARD_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? 1 : -1;
    const x = side * (BOLLARD_CLEAR_X + seededValue(seed, slot, "bollard.x") * 0.08);
    const z = BOLLARD_Z[slot] + (seededValue(seed, slot, "bollard.z") - 0.5) * 0.24;
    const baseWidth = 0.14 + seededValue(seed, slot, "bollard.base") * 0.04;
    const baseHeight = 0.05 + seededValue(seed, slot, "bollard.baseH") * 0.02;
    const postWidth = 0.07 + seededValue(seed, slot, "bollard.post") * 0.015;
    const postHeight = 0.4 + seededValue(seed, slot, "bollard.height") * 0.08;
    bollards.push(Object.freeze({
      slot, kind: "bollard", side, x: +x.toFixed(4), z: +z.toFixed(4),
      baseWidth: +baseWidth.toFixed(4), baseHeight: +baseHeight.toFixed(4),
      postWidth: +postWidth.toFixed(4), postHeight: +postHeight.toFixed(4),
      material: "rail", baseMaterial: "stone",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, bollards: Object.freeze(bollards) });
}

/** The next visible detail step: four low curb menu boards at the lane edges. */
export const MENU_BOARD_SLOTS = 4;
export const MENU_BOARD_CLEAR_X = 2.76;
// Fixed z stations clear of the counter, vending machine, planters, bollards
// and end walls; the seed varies placement inside a small band and the board.
const MENU_BOARD_Z = Object.freeze([-5.8, 0.6, 4.0, 6.2]);

/**
 * Seeded curb A-frame menu boards. Each one is a rail foot and a walnut board
 * (original procedural blocks, CC0), so the lane batches them with materials it
 * already draws: no asset request, no new material and no extra draw call.
 */
export function streetMenuBoards(seed) {
  const boards = [];
  for (let slot = 0; slot < MENU_BOARD_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? 1 : -1;
    const x = side * (MENU_BOARD_CLEAR_X + seededValue(seed, slot, "menu.x") * 0.08);
    const z = MENU_BOARD_Z[slot] + (seededValue(seed, slot, "menu.z") - 0.5) * 0.24;
    const baseWidth = 0.36 + seededValue(seed, slot, "menu.base") * 0.06;
    const baseHeight = 0.05 + seededValue(seed, slot, "menu.baseH") * 0.015;
    const boardWidth = 0.3 + seededValue(seed, slot, "menu.board") * 0.06;
    const boardHeight = 0.4 + seededValue(seed, slot, "menu.height") * 0.08;
    boards.push(Object.freeze({
      slot, kind: "menu-board", side, x: +x.toFixed(4), z: +z.toFixed(4),
      baseWidth: +baseWidth.toFixed(4), baseHeight: +baseHeight.toFixed(4),
      baseDepth: +(0.3 + seededValue(seed, slot, "menu.depth") * 0.06).toFixed(4),
      boardWidth: +boardWidth.toFixed(4), boardHeight: +boardHeight.toFixed(4),
      boardDepth: +(0.04 + seededValue(seed, slot, "menu.boardD") * 0.015).toFixed(4),
      material: "walnut", frameMaterial: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, boards: Object.freeze(boards) });
}

/** R-238: road dressing cat's-eye studs along both lane edges. */
export const ROAD_STUD_SLOTS = 8;
export const ROAD_STUD_X = 1.55;
const ROAD_STUD_Z = Object.freeze([-6.2, -4.4, -2.6, -0.8, 1.0, 2.8, 4.6, 6.4]);

/**
 * Seeded road cat's-eye studs. Each one is a flat box (original procedural
 * geometry, CC0) that reuses the existing warm glow material, so the lane
 * adds triangles only: no asset request, no new material and no extra draw.
 */
export function roadCatEyes(seed) {
  const studs = [];
  for (let slot = 0; slot < ROAD_STUD_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? 1 : -1;
    const x = side * (ROAD_STUD_X + (seededValue(seed, slot, "stud.x") - 0.5) * 0.05);
    const z = ROAD_STUD_Z[slot] + (seededValue(seed, slot, "stud.z") - 0.5) * 0.16;
    const width = 0.1 + seededValue(seed, slot, "stud.w") * 0.02;
    const depth = 0.16 + seededValue(seed, slot, "stud.d") * 0.03;
    studs.push(Object.freeze({
      slot, kind: "road-stud", side, x: +x.toFixed(4), y: 0.006, z: +z.toFixed(4),
      width: +width.toFixed(4), height: 0.012, depth: +depth.toFixed(4), material: "warm",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, studs: Object.freeze(studs) });
}

/** R-244 / Afterlight: shallow curb glints on the road edge near the shopfront. */
export const AFTERLIGHT_SLOTS = 8;
export const AFTERLIGHT_CLEAR_X = 2.32;
const AFTERLIGHT_Z = Object.freeze([-6.5, -4.8, -3.1, -1.4, 0.3, 2.0, 3.7, 5.4]);

/**
 * Seeded Afterlight curb glints. Each glint is a thin flat original procedural
 * box (CC0) using the existing paper glow material, so Afterlight adds
 * triangles only: no asset request, no new material and no extra draw.
 */
export function afterlightGlints(seed) {
  const glints = [];
  for (let slot = 0; slot < AFTERLIGHT_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_CLEAR_X + (seededValue(seed, slot, "after.x") - 0.5) * 0.05);
    const z = AFTERLIGHT_Z[slot] + (seededValue(seed, slot, "after.z") - 0.5) * 0.18;
    const width = 0.34 + seededValue(seed, slot, "after.w") * 0.12;
    const depth = 0.06 + seededValue(seed, slot, "after.d") * 0.02;
    glints.push(Object.freeze({
      slot, kind: "curb-glint", side, x: +x.toFixed(4), y: 0.006, z: +z.toFixed(4),
      width: +width.toFixed(4), height: 0.01, depth: +depth.toFixed(4), material: "paper",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, glints: Object.freeze(glints) });
}

/** R-248 / Afterlight: small awning beads along the shopfront edge. */
export const AFTERLIGHT_BEAD_SLOTS = 6;
export const AFTERLIGHT_BEAD_X = 2.58;
const AFTERLIGHT_BEAD_Z = Object.freeze([-6.1, -3.8, -1.5, 0.8, 3.1, 5.4]);

/**
 * Seeded Afterlight awning beads. Each bead is a small original procedural box
 * (CC0) using the existing paper glow material, so Afterlight adds triangles
 * only: no asset request, no new material and no extra draw.
 */
export function afterlightAwningBeads(seed) {
  const beads = [];
  for (let slot = 0; slot < AFTERLIGHT_BEAD_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_BEAD_X + (seededValue(seed, slot, "bead.x") - 0.5) * 0.05);
    const z = AFTERLIGHT_BEAD_Z[slot] + (seededValue(seed, slot, "bead.z") - 0.5) * 0.16;
    const width = 0.08 + seededValue(seed, slot, "bead.w") * 0.02;
    const height = 0.07 + seededValue(seed, slot, "bead.h") * 0.02;
    beads.push(Object.freeze({
      slot, kind: "awning-bead", side, x: +x.toFixed(4), y: 2.55, z: +z.toFixed(4),
      width: +width.toFixed(4), height: +height.toFixed(4), depth: 0.09, material: "paper",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, beads: Object.freeze(beads) });
}

/** R-253 / Afterlight: small awning clips that hold the beads to the shopfront rail. */
export const AFTERLIGHT_CLIP_SLOTS = 4;
export const AFTERLIGHT_CLIP_X = 2.72;
const AFTERLIGHT_CLIP_Z = Object.freeze([-5.2, -1.9, 1.7, 4.8]);

/**
 * Seeded Afterlight awning clips. Each clip is a small original procedural box
 * (CC0) using the existing rail material, so Afterlight adds triangles only:
 * no asset request, no new material and no extra draw.
 */
export function afterlightAwningClips(seed) {
  const clips = [];
  for (let slot = 0; slot < AFTERLIGHT_CLIP_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_CLIP_X + (seededValue(seed, slot, "clip.x") - 0.5) * 0.04);
    const z = AFTERLIGHT_CLIP_Z[slot] + (seededValue(seed, slot, "clip.z") - 0.5) * 0.14;
    const width = 0.1 + seededValue(seed, slot, "clip.w") * 0.02;
    const height = 0.06 + seededValue(seed, slot, "clip.h") * 0.015;
    clips.push(Object.freeze({
      slot, kind: "awning-clip", side, x: +x.toFixed(4), y: 2.68, z: +z.toFixed(4),
      width: +width.toFixed(4), height: +height.toFixed(4), depth: 0.08, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, clips: Object.freeze(clips) });
}

/** R-259 / Afterlight: four shallow curb drain grates on the road edge. */
export const AFTERLIGHT_DRAIN_SLOTS = 4;
export const AFTERLIGHT_DRAIN_X = 2.36;
const AFTERLIGHT_DRAIN_Z = Object.freeze([-5.65, -2.25, 1.15, 4.55]);

/**
 * Seeded Afterlight curb drain grates. Each grate is a thin flat original
 * procedural box (CC0) using the existing rail material, so Afterlight adds
 * triangles only: no asset request, no new material and no extra draw.
 */
export function afterlightCurbDrains(seed) {
  const drains = [];
  for (let slot = 0; slot < AFTERLIGHT_DRAIN_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_DRAIN_X + (seededValue(seed, slot, "drain.x") - 0.5) * 0.04);
    const z = AFTERLIGHT_DRAIN_Z[slot] + (seededValue(seed, slot, "drain.z") - 0.5) * 0.16;
    const width = 0.34 + seededValue(seed, slot, "drain.w") * 0.06;
    const depth = 0.2 + seededValue(seed, slot, "drain.d") * 0.04;
    drains.push(Object.freeze({
      slot, kind: "curb-drain", side, x: +x.toFixed(4), y: 0.006, z: +z.toFixed(4),
      width: +width.toFixed(4), height: 0.012, depth: +depth.toFixed(4), material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, drains: Object.freeze(drains) });
}

/** R-265 / Afterlight: four low curb utility boxes on the road edge. */
export const AFTERLIGHT_BOX_SLOTS = 4;
export const AFTERLIGHT_BOX_X = 2.74;
const AFTERLIGHT_BOX_Z = Object.freeze([-6.35, -3.1, 0.4, 5.75]);

/**
 * Seeded Afterlight curb utility boxes. Each box is an original procedural
 * block (CC0) using the existing rail material, set outside the walk line, so
 * Afterlight adds triangles only: no asset request, no new material and no
 * extra draw.
 */
export function afterlightCurbBoxes(seed) {
  const boxes = [];
  for (let slot = 0; slot < AFTERLIGHT_BOX_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_BOX_X + (seededValue(seed, slot, "box.x") - 0.5) * 0.04);
    const z = AFTERLIGHT_BOX_Z[slot] + (seededValue(seed, slot, "box.z") - 0.5) * 0.18;
    const width = 0.16 + seededValue(seed, slot, "box.w") * 0.04;
    const height = 0.14 + seededValue(seed, slot, "box.h") * 0.08;
    const depth = 0.28 + seededValue(seed, slot, "box.d") * 0.08;
    boxes.push(Object.freeze({
      slot, kind: "curb-box", side, x: +x.toFixed(4), y: +(height / 2).toFixed(4), z: +z.toFixed(4),
      width: +width.toFixed(4), height: +height.toFixed(4), depth: +depth.toFixed(4), material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, boxes: Object.freeze(boxes) });
}

/** R-274 / Afterlight: four thin curb reflectors on the road edge. */
export const AFTERLIGHT_REFLECTOR_SLOTS = 4;
export const AFTERLIGHT_REFLECTOR_X = 2.66;
const AFTERLIGHT_REFLECTOR_Z = Object.freeze([-7.1, -1.35, 2.95, 6.55]);

/**
 * Seeded Afterlight curb reflectors. Each reflector is a thin original
 * procedural box (CC0) using the existing rail material, set outside the walk
 * line, so Afterlight adds triangles only: no asset request, no new material
 * and no extra draw.
 */
export function afterlightCurbReflectors(seed) {
  const reflectors = [];
  for (let slot = 0; slot < AFTERLIGHT_REFLECTOR_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_REFLECTOR_X + (seededValue(seed, slot, "reflector.x") - 0.5) * 0.04);
    const z = AFTERLIGHT_REFLECTOR_Z[slot] + (seededValue(seed, slot, "reflector.z") - 0.5) * 0.16;
    const width = +(0.11 + seededValue(seed, slot, "reflector.w") * 0.03).toFixed(4);
    const height = +(0.035 + seededValue(seed, slot, "reflector.h") * 0.015).toFixed(4);
    const depth = +(0.2 + seededValue(seed, slot, "reflector.d") * 0.05).toFixed(4);
    reflectors.push(Object.freeze({
      slot, kind: "curb-reflector", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, reflectors: Object.freeze(reflectors) });
}


/** R-282 / Afterlight: four low curb tie bolts on the road edge. */
export const AFTERLIGHT_BOLT_SLOTS = 4;
export const AFTERLIGHT_BOLT_X = 2.72;
const AFTERLIGHT_BOLT_Z = Object.freeze([-6.75, -1.75, 2.35, 6.15]);

/**
 * Seeded Afterlight curb tie bolts. Each bolt is a small original procedural
 * box (CC0) using the existing rail material, set outside the walk line, so
 * Afterlight adds triangles only: no asset request, no new material and no
 * extra draw.
 */
export function afterlightCurbBolts(seed) {
  const bolts = [];
  for (let slot = 0; slot < AFTERLIGHT_BOLT_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_BOLT_X + (seededValue(seed, slot, "bolt.x") - 0.5) * 0.04);
    const z = AFTERLIGHT_BOLT_Z[slot] + (seededValue(seed, slot, "bolt.z") - 0.5) * 0.14;
    const width = +(0.09 + seededValue(seed, slot, "bolt.w") * 0.025).toFixed(4);
    const height = +(0.028 + seededValue(seed, slot, "bolt.h") * 0.012).toFixed(4);
    const depth = +(0.12 + seededValue(seed, slot, "bolt.d") * 0.03).toFixed(4);
    bolts.push(Object.freeze({
      slot, kind: "curb-bolt", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, bolts: Object.freeze(bolts) });
}

/** R-290 / Afterlight: four low curb edge pavers outside the walk line. */
export const AFTERLIGHT_PAVER_SLOTS = 4;
export const AFTERLIGHT_PAVER_X = 2.76;
const AFTERLIGHT_PAVER_Z = Object.freeze([-5.55, -0.35, 3.65, 5.45]);

/**
 * Seeded Afterlight curb edge pavers. Each paver is a small original
 * procedural box (CC0) using the existing rail material, set outside the walk
 * line, so Afterlight adds triangles only: no asset request, no new material
 * and no extra draw.
 */
export function afterlightCurbPavers(seed) {
  const pavers = [];
  for (let slot = 0; slot < AFTERLIGHT_PAVER_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_PAVER_X + (seededValue(seed, slot, "paver.x") - 0.5) * 0.03);
    const z = AFTERLIGHT_PAVER_Z[slot] + (seededValue(seed, slot, "paver.z") - 0.5) * 0.18;
    const width = +(0.17 + seededValue(seed, slot, "paver.w") * 0.04).toFixed(4);
    const height = +(0.018 + seededValue(seed, slot, "paver.h") * 0.006).toFixed(4);
    const depth = +(0.23 + seededValue(seed, slot, "paver.d") * 0.05).toFixed(4);
    pavers.push(Object.freeze({
      slot, kind: "curb-paver", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, pavers: Object.freeze(pavers) });
}

/** R-300 / Afterlight: four thin curb seam caps outside the walk line. */
export const AFTERLIGHT_SEAM_SLOTS = 4;
export const AFTERLIGHT_SEAM_X = 2.78;
const AFTERLIGHT_SEAM_Z = Object.freeze([-6.05, -0.85, 2.05, 4.9]);

/**
 * Seeded Afterlight curb seam caps. Each seam is a thin original procedural
 * box (CC0) using the existing rail material, set outside the walk line, so
 * Afterlight adds triangles only: no asset request, no new material and no
 * extra draw.
 */
export function afterlightCurbSeams(seed) {
  const seams = [];
  for (let slot = 0; slot < AFTERLIGHT_SEAM_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_SEAM_X + (seededValue(seed, slot, "seam.x") - 0.5) * 0.03);
    const z = AFTERLIGHT_SEAM_Z[slot] + (seededValue(seed, slot, "seam.z") - 0.5) * 0.16;
    const width = +(0.05 + seededValue(seed, slot, "seam.w") * 0.015).toFixed(4);
    const height = +(0.01 + seededValue(seed, slot, "seam.h") * 0.006).toFixed(4);
    const depth = +(0.3 + seededValue(seed, slot, "seam.d") * 0.06).toFixed(4);
    seams.push(Object.freeze({
      slot, kind: "curb-seam", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, seams: Object.freeze(seams) });
}

/** R-309 / Afterlight: four small curb edge caps outside the walk line. */
export const AFTERLIGHT_EDGE_CAP_SLOTS = 4;
export const AFTERLIGHT_EDGE_CAP_X = 2.77;
const AFTERLIGHT_EDGE_CAP_Z = Object.freeze([-6.35, -2.55, 0.75, 6.15]);

/**
 * Seeded Afterlight curb edge caps. Each cap is a small original procedural
 * box (CC0) using the existing rail material, set outside the walk line, so
 * Afterlight adds triangles only: no asset request, no new material and no
 * extra draw.
 */
export function afterlightCurbEdgeCaps(seed) {
  const caps = [];
  for (let slot = 0; slot < AFTERLIGHT_EDGE_CAP_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_EDGE_CAP_X + (seededValue(seed, slot, "cap.x") - 0.5) * 0.03);
    const z = AFTERLIGHT_EDGE_CAP_Z[slot] + (seededValue(seed, slot, "cap.z") - 0.5) * 0.14;
    const width = +(0.11 + seededValue(seed, slot, "cap.w") * 0.03).toFixed(4);
    const height = +(0.012 + seededValue(seed, slot, "cap.h") * 0.006).toFixed(4);
    const depth = +(0.09 + seededValue(seed, slot, "cap.d") * 0.03).toFixed(4);
    caps.push(Object.freeze({
      slot, kind: "curb-edge-cap", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, caps: Object.freeze(caps) });
}


/** R-317 / Afterlight: four small original curb utility lids outside the walk line. */
export const AFTERLIGHT_LID_SLOTS = 4;
export const AFTERLIGHT_LID_X = 2.8;
const AFTERLIGHT_LID_Z = Object.freeze([-5.55, -1.3, 2.45, 5.45]);

/**
 * Seeded Afterlight curb utility lids. Each lid is a small original procedural
 * box (CC0) using the existing rail material, set outside the walk line, so it
 * adds triangles only: no asset request, no new material and no extra draw.
 */
export function afterlightCurbUtilityLids(seed) {
  const lids = [];
  for (let slot = 0; slot < AFTERLIGHT_LID_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_LID_X + (seededValue(seed, slot, "lid.x") - 0.5) * 0.03);
    const z = AFTERLIGHT_LID_Z[slot] + (seededValue(seed, slot, "lid.z") - 0.5) * 0.14;
    const width = +(0.14 + seededValue(seed, slot, "lid.w") * 0.03).toFixed(4);
    const height = +(0.015 + seededValue(seed, slot, "lid.h") * 0.004).toFixed(4);
    const depth = +(0.16 + seededValue(seed, slot, "lid.d") * 0.04).toFixed(4);
    lids.push(Object.freeze({
      slot, kind: "curb-utility-lid", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, lids: Object.freeze(lids) });
}


/** R-325 / Afterlight: two small original curb gauge plates outside the walk line. */
export const AFTERLIGHT_GAUGE_SLOTS = 2;
export const AFTERLIGHT_GAUGE_X = 2.79;
const AFTERLIGHT_GAUGE_Z = Object.freeze([-3.05, 3.65]);

/**
 * Seeded Afterlight curb gauge plates. Each plate is a small original
 * procedural box (CC0) using the existing rail material, set outside the walk
 * line, so it adds triangles only: no asset request, no new material and no
 * extra draw.
 */
export function afterlightCurbGaugePlates(seed) {
  const plates = [];
  for (let slot = 0; slot < AFTERLIGHT_GAUGE_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_GAUGE_X + (seededValue(seed, slot, "gauge.x") - 0.5) * 0.03);
    const z = AFTERLIGHT_GAUGE_Z[slot] + (seededValue(seed, slot, "gauge.z") - 0.5) * 0.12;
    const width = +(0.1 + seededValue(seed, slot, "gauge.w") * 0.03).toFixed(4);
    const height = +(0.01 + seededValue(seed, slot, "gauge.h") * 0.004).toFixed(4);
    const depth = +(0.11 + seededValue(seed, slot, "gauge.d") * 0.03).toFixed(4);
    plates.push(Object.freeze({
      slot, kind: "curb-gauge-plate", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, plates: Object.freeze(plates) });
}

/** R-334 / Afterlight: two small original curb drain clips outside the walk line. */
export const AFTERLIGHT_DRAIN_CLIP_SLOTS = 2;
export const AFTERLIGHT_DRAIN_CLIP_X = 2.79;
const AFTERLIGHT_DRAIN_CLIP_Z = Object.freeze([-2.35, 4.25]);

/**
 * Seeded Afterlight curb drain clips. Each clip is a small original procedural
 * box (CC0) using the existing rail material, set outside the walk line, so it
 * adds triangles only: no asset request, no new material and no extra draw.
 */
export function afterlightCurbDrainClips(seed) {
  const clips = [];
  for (let slot = 0; slot < AFTERLIGHT_DRAIN_CLIP_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_DRAIN_CLIP_X + (seededValue(seed, slot, "drain-clip.x") - 0.5) * 0.03);
    const z = AFTERLIGHT_DRAIN_CLIP_Z[slot] + (seededValue(seed, slot, "drain-clip.z") - 0.5) * 0.12;
    const width = +(0.11 + seededValue(seed, slot, "drain-clip.w") * 0.03).toFixed(4);
    const height = +(0.014 + seededValue(seed, slot, "drain-clip.h") * 0.004).toFixed(4);
    const depth = +(0.13 + seededValue(seed, slot, "drain-clip.d") * 0.03).toFixed(4);
    clips.push(Object.freeze({
      slot, kind: "curb-drain-clip", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, clips: Object.freeze(clips) });
}

/** R-343 / Afterlight: two small original curb valve caps outside the walk line. */
export const AFTERLIGHT_VALVE_CAP_SLOTS = 2;
export const AFTERLIGHT_VALVE_CAP_X = 2.79;
const AFTERLIGHT_VALVE_CAP_Z = Object.freeze([-4.15, 5.55]);

/**
 * Seeded Afterlight curb valve caps. Each cap is a small original procedural
 * box (CC0) using the existing rail material, set outside the walk line, so it
 * adds triangles only: no asset request, no new material and no extra draw.
 */
export function afterlightCurbValveCaps(seed) {
  const caps = [];
  for (let slot = 0; slot < AFTERLIGHT_VALVE_CAP_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_VALVE_CAP_X + (seededValue(seed, slot, "valve-cap.x") - 0.5) * 0.03);
    const z = AFTERLIGHT_VALVE_CAP_Z[slot] + (seededValue(seed, slot, "valve-cap.z") - 0.5) * 0.12;
    const width = +(0.09 + seededValue(seed, slot, "valve-cap.w") * 0.03).toFixed(4);
    const height = +(0.012 + seededValue(seed, slot, "valve-cap.h") * 0.003).toFixed(4);
    const depth = +(0.11 + seededValue(seed, slot, "valve-cap.d") * 0.03).toFixed(4);
    caps.push(Object.freeze({
      slot, kind: "curb-valve-cap", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, caps: Object.freeze(caps) });
}

/** R-352 / Afterlight: two small original curb lock lugs outside the walk line. */
export const AFTERLIGHT_LOCK_LUG_SLOTS = 2;
export const AFTERLIGHT_LOCK_LUG_X = 2.79;
const AFTERLIGHT_LOCK_LUG_Z = Object.freeze([-4.75, 6.35]);

/**
 * Seeded Afterlight curb lock lugs. Each lug is a small original procedural
 * box (CC0) using the existing rail material, set outside the walk line, so it
 * adds triangles only: no asset request, no new material and no extra draw.
 */
export function afterlightCurbLockLugs(seed) {
  const lugs = [];
  for (let slot = 0; slot < AFTERLIGHT_LOCK_LUG_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_LOCK_LUG_X + (seededValue(seed, slot, "lock-lug.x") - 0.5) * 0.03);
    const z = AFTERLIGHT_LOCK_LUG_Z[slot] + (seededValue(seed, slot, "lock-lug.z") - 0.5) * 0.12;
    const width = +(0.085 + seededValue(seed, slot, "lock-lug.w") * 0.025).toFixed(4);
    const height = +(0.012 + seededValue(seed, slot, "lock-lug.h") * 0.004).toFixed(4);
    const depth = +(0.1 + seededValue(seed, slot, "lock-lug.d") * 0.03).toFixed(4);
    lugs.push(Object.freeze({
      slot, kind: "curb-lock-lug", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, lugs: Object.freeze(lugs) });
}

/** R-360 / Afterlight: two small original curb collar caps outside the walk line. */
export const AFTERLIGHT_COLLAR_CAP_SLOTS = 2;
export const AFTERLIGHT_COLLAR_CAP_X = 2.8;
const AFTERLIGHT_COLLAR_CAP_Z = Object.freeze([-3.55, 5.25]);

/**
 * Seeded Afterlight curb collar caps. Each cap is a small original procedural
 * box (CC0) using the existing rail material, set outside the walk line, so it
 * adds triangles only: no asset request, no new material and no extra draw.
 */
export function afterlightCurbCollarCaps(seed) {
  const caps = [];
  for (let slot = 0; slot < AFTERLIGHT_COLLAR_CAP_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_COLLAR_CAP_X + (seededValue(seed, slot, "collar-cap.x") - 0.5) * 0.03);
    const z = AFTERLIGHT_COLLAR_CAP_Z[slot] + (seededValue(seed, slot, "collar-cap.z") - 0.5) * 0.12;
    const width = +(0.08 + seededValue(seed, slot, "collar-cap.w") * 0.025).toFixed(4);
    const height = +(0.013 + seededValue(seed, slot, "collar-cap.h") * 0.004).toFixed(4);
    const depth = +(0.105 + seededValue(seed, slot, "collar-cap.d") * 0.03).toFixed(4);
    caps.push(Object.freeze({
      slot, kind: "curb-collar-cap", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, caps: Object.freeze(caps) });
}

/** R-368 / Afterlight: two small original curb tie plates outside the walk line. */
export const AFTERLIGHT_TIE_PLATE_SLOTS = 2;
export const AFTERLIGHT_TIE_PLATE_X = 2.8;
const AFTERLIGHT_TIE_PLATE_Z = Object.freeze([-1.95, 4.75]);

/**
 * Seeded Afterlight curb tie plates. Each plate is a small original procedural
 * box (CC0) using the existing rail material, set outside the walk line, so it
 * adds triangles only: no asset request, no new material and no extra draw.
 */
export function afterlightCurbTiePlates(seed) {
  const plates = [];
  for (let slot = 0; slot < AFTERLIGHT_TIE_PLATE_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_TIE_PLATE_X + (seededValue(seed, slot, "tie-plate.x") - 0.5) * 0.03);
    const z = AFTERLIGHT_TIE_PLATE_Z[slot] + (seededValue(seed, slot, "tie-plate.z") - 0.5) * 0.12;
    const width = +(0.095 + seededValue(seed, slot, "tie-plate.w") * 0.025).toFixed(4);
    const height = +(0.012 + seededValue(seed, slot, "tie-plate.h") * 0.004).toFixed(4);
    const depth = +(0.085 + seededValue(seed, slot, "tie-plate.d") * 0.03).toFixed(4);
    plates.push(Object.freeze({
      slot, kind: "curb-tie-plate", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, plates: Object.freeze(plates) });
}

/** R-376 / Afterlight: two small original curb anchor shims outside the walk line. */
export const AFTERLIGHT_ANCHOR_SHIM_SLOTS = 2;
export const AFTERLIGHT_ANCHOR_SHIM_X = 2.8;
const AFTERLIGHT_ANCHOR_SHIM_Z = Object.freeze([-2.75, 5.85]);

/**
 * Seeded Afterlight curb anchor shims. Each shim is a small original procedural
 * box (CC0) using the existing rail material, set outside the walk line, so it
 * adds triangles only: no asset request, no new material and no extra draw.
 */
export function afterlightCurbAnchorShims(seed) {
  const shims = [];
  for (let slot = 0; slot < AFTERLIGHT_ANCHOR_SHIM_SLOTS; slot += 1) {
    const side = slot % 2 === 0 ? -1 : 1;
    const x = side * (AFTERLIGHT_ANCHOR_SHIM_X + (seededValue(seed, slot, "anchor-shim.x") - 0.5) * 0.03);
    const z = AFTERLIGHT_ANCHOR_SHIM_Z[slot] + (seededValue(seed, slot, "anchor-shim.z") - 0.5) * 0.12;
    const width = +(0.09 + seededValue(seed, slot, "anchor-shim.w") * 0.025).toFixed(4);
    const height = +(0.012 + seededValue(seed, slot, "anchor-shim.h") * 0.004).toFixed(4);
    const depth = +(0.09 + seededValue(seed, slot, "anchor-shim.d") * 0.03).toFixed(4);
    shims.push(Object.freeze({
      slot, kind: "curb-anchor-shim", side, x: +x.toFixed(4), y: +(height / 2).toFixed(5), z: +z.toFixed(4),
      width, height, depth, material: "rail",
    }));
  }
  return Object.freeze({ seed: Number(seed) >>> 0, shims: Object.freeze(shims) });
}

/** R-212: whole texture-free CC0 props adopted from kit-cidade-lowpoly. */
export const KIT_KIT_REPO = "https://github.com/kayquer/kit-cidade-lowpoly";
export const KIT_KIT_COMMIT = "4545073dfe82620e6ebaf4173121d79f39f48e3f";

export const KANDA_KIT_PROPS = Object.freeze([
  Object.freeze({
    id: "lixeira",
    name: "Sidewalk trash bin",
    file: "lixeira.glb",
    url: "/assets/kanda/props/lixeira.glb",
    bytes: 17484,
    digest: "8c56063df2f365ecdd4136cc6ae9ee76c392ac894c18eb2dcaed74f9fc973a1c",
    tris: 284,
    licence: "CC0-1.0",
    position: Object.freeze([2.9, 0, 1.4]),
    rotationY: 0,
    scale: 1,
  }),
  Object.freeze({
    id: "placa_pare",
    name: "Stop sign",
    file: "placa_pare.glb",
    url: "/assets/kanda/props/placa_pare.glb",
    bytes: 9996,
    digest: "80d9e49db7de740ce6a2252d1440aa72857bcde8223538be12a4ad1f1b681893",
    tris: 136,
    licence: "CC0-1.0",
    position: Object.freeze([-2.88, 0, -7.15]),
    rotationY: Math.PI / 2,
    scale: 1,
  }),
]);

export const KANDA_KIT_TRIS = KANDA_KIT_PROPS.reduce((sum, prop) => sum + prop.tris, 0);

/** R-217: whole CC0 street-life props adopted from retro-town-buildings-low-poly-3d. */
export const STREET_LIFE_REPO = "https://github.com/kayquer/retro-town-buildings-low-poly-3d";
export const STREET_LIFE_COMMIT = "f77b3e770fbb6b662576ff9bba34a7a101541426";

export const KANDA_STREET_LIFE_PROPS = Object.freeze([
  Object.freeze({
    id: "street_palm_tree",
    name: "Street palm tree",
    file: "street_palm_tree.glb",
    url: "/assets/kanda/street-life/street_palm_tree.glb",
    bytes: 18500,
    digest: "8ed1d8987be6efe77b32874a1d3dac4c218051fa2161c5e572e6bcc3b3a9676d",
    tris: 128,
    licence: "CC0-1.0",
    position: Object.freeze([-3.0, 0, 4.6]),
    rotationY: Math.PI / 2,
    scale: 0.34,
  }),
  Object.freeze({
    id: "traffic_cone",
    name: "Traffic cone",
    file: "traffic_cone.glb",
    url: "/assets/kanda/street-life/traffic_cone.glb",
    bytes: 21036,
    digest: "2b77d1759d609af0ab19ea154e04b2996ef299b4aef826c0030ce2cba817adba",
    tris: 148,
    licence: "CC0-1.0",
    position: Object.freeze([2.88, 0, -4.4]),
    rotationY: 0.35,
    scale: 1,
  }),
]);

export const KANDA_STREET_LIFE_TRIS = KANDA_STREET_LIFE_PROPS.reduce((sum, prop) => sum + prop.tris, 0);
