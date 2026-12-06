/* ---------------------------------------------------------------------------
   @avante/physics-input — broadphase and calibrated controls.

   Three things live here because they are the same problem from three sides:
   which pairs are worth testing (spatial hash), does a swept ray hit a box
   (slab test, mirroring `ray_aabb` in Rust), and what sensitivity turns a mouse
   into a known 360° distance.
   --------------------------------------------------------------------------- */

/** Degrees of yaw per mouse count, per engine family. */
export const YAW = {
  source: 0.022,
  goldsrc: 0.022,
  apex: 0.022,
  overwatch: 0.0066,
  valorant: 0.07,
};

const round = (value, places = 4) => {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
};

/**
 * Centimetres of mouse travel for one 360° turn — the number players actually
 * compare across games.
 */
export function cm360({ dpi, sensitivity, yaw = YAW.source } = {}) {
  if (!(dpi > 0) || !(sensitivity > 0) || !(yaw > 0)) return null;
  const counts = 360 / (sensitivity * yaw);
  return round((counts / dpi) * 2.54, 2);
}

/** The in-game sensitivity that produces a given cm/360. */
export function sensitivityFor({ dpi, cm360: target, yaw = YAW.source } = {}) {
  if (!(dpi > 0) || !(target > 0) || !(yaw > 0)) return null;
  const counts = (target / 2.54) * dpi;
  return round(360 / (counts * yaw), 6);
}

/**
 * Carry a player's muscle memory from one game to another, optionally at a new
 * DPI. Returns `null` for unusable input rather than a plausible-looking lie.
 */
export function convertSensitivity({ from = "source", to = "source", dpi, sensitivity, targetDpi } = {}) {
  const cm = cm360({ dpi, sensitivity, yaw: YAW[from] ?? YAW.source });
  if (cm === null) return null;
  const converted = sensitivityFor({ dpi: targetDpi ?? dpi, cm360: cm, yaw: YAW[to] ?? YAW.source });
  return converted === null ? null : { cm360: cm, sensitivity: converted };
}

/** Normalise a movement intent so a diagonal is not a free speed boost. */
export function normalizeMove({ forward = 0, right = 0 } = {}) {
  const length = Math.hypot(forward, right);
  if (length <= 1) return { forward, right };
  return { forward: forward / length, right: right / length };
}

const cellKey = (x, y, z) => `${x},${y},${z}`;

/**
 * A uniform-grid broadphase. Insert a box once, then query the cells a box or
 * ray overlaps instead of walking every collider. Ids are caller-owned, so the
 * same grid can index engine entities or decoded timeline segments.
 */
export function createSpatialHash({ cell = 4 } = {}) {
  const size = Math.max(0.5, cell);
  const buckets = new Map();
  const owners = new Map();

  const range = (min, max) => {
    const lo = [Math.floor(min.x / size), Math.floor(min.y / size), Math.floor(min.z / size)];
    const hi = [Math.floor(max.x / size), Math.floor(max.y / size), Math.floor(max.z / size)];
    return { lo, hi };
  };

  return {
    get cell() {
      return size;
    },
    insert(id, min, max) {
      const { lo, hi } = range(min, max);
      const keys = [];
      for (let x = lo[0]; x <= hi[0]; x += 1) {
        for (let y = lo[1]; y <= hi[1]; y += 1) {
          for (let z = lo[2]; z <= hi[2]; z += 1) {
            const key = cellKey(x, y, z);
            if (!buckets.has(key)) buckets.set(key, new Set());
            buckets.get(key).add(id);
            keys.push(key);
          }
        }
      }
      owners.set(id, keys);
      return id;
    },
    remove(id) {
      const keys = owners.get(id);
      if (!keys) return false;
      for (const key of keys) {
        const bucket = buckets.get(key);
        if (!bucket) continue;
        bucket.delete(id);
        if (bucket.size === 0) buckets.delete(key);
      }
      owners.delete(id);
      return true;
    },
    /** Unique ids whose cells overlap the query box. */
    query(min, max) {
      const { lo, hi } = range(min, max);
      const found = new Set();
      for (let x = lo[0]; x <= hi[0]; x += 1) {
        for (let y = lo[1]; y <= hi[1]; y += 1) {
          for (let z = lo[2]; z <= hi[2]; z += 1) {
            const bucket = buckets.get(cellKey(x, y, z));
            if (!bucket) continue;
            for (const id of bucket) found.add(id);
          }
        }
      }
      return found;
    },
    /** Candidate ids along a ray, walked cell by cell at `step` metres. */
    ray(origin, dir, { max = 60, step = size } = {}) {
      const found = new Set();
      const length = Math.hypot(dir.x, dir.y, dir.z) || 1;
      const unit = { x: dir.x / length, y: dir.y / length, z: dir.z / length };
      for (let travelled = 0; travelled <= max; travelled += step) {
        const key = cellKey(
          Math.floor((origin.x + unit.x * travelled) / size),
          Math.floor((origin.y + unit.y * travelled) / size),
          Math.floor((origin.z + unit.z * travelled) / size),
        );
        const bucket = buckets.get(key);
        if (!bucket) continue;
        for (const id of bucket) found.add(id);
      }
      return found;
    },
    get size() {
      return owners.size;
    },
    clear() {
      buckets.clear();
      owners.clear();
    },
  };
}

/**
 * Swept ray against an axis-aligned box — the slab test from
 * `crates/avante-engine/src/physics.rs`, returning the entry distance or null.
 */
export function sweepRay({ origin, dir, max = Infinity }, { min, max: boxMax }) {
  let tmin = 0;
  let tmax = max;
  for (const axis of ["x", "y", "z"]) {
    const d = dir[axis];
    if (Math.abs(d) < 1e-8) {
      if (origin[axis] < min[axis] || origin[axis] > boxMax[axis]) return null;
      continue;
    }
    const inv = 1 / d;
    let t1 = (min[axis] - origin[axis]) * inv;
    let t2 = (boxMax[axis] - origin[axis]) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  return tmin;
}
