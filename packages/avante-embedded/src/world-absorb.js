/* ---------------------------------------------------------------------------
   Absorbed world techniques, independently written for Avante Engine.

   Chunk A (links 52–63, 2026-12-16) put seven permissive third-party repos
   whole under vendor/ and left restricted ones as notes/links only. Nothing
   in this file is copied from a vendor tree; the algorithms are original
   implementations of ideas credited in docs/absorb-game-chunk-a.md:

   - chunked voxel storage + greedy blocky meshing (godot_voxel, MIT)
   - tile wave-function-collapse propagation, entropy choice, backtracking
     (marian42/wavefunctioncollapse, MIT)
   - procedural world graph rules and sector/landmark placement
     (infinigen, BSD-3-Clause)
   - renderer/mesh data boundaries (LumixEngine MIT, Armory Zlib)

   Everything here is opt-in: `AVANTE_WORLD_GRAPH=1` (or `worldGraph: true`)
   turns the graph on in sandbox `createWorld`; default behaviour stays as it
   was, so Streamer Room is untouched.
   --------------------------------------------------------------------------- */

import { SECTOR_M, sectorPlan } from "./procgen.js";

export const WORLD_GRAPH_FLAG = "AVANTE_WORLD_GRAPH";
export const WORLD_GRAPH_FORMAT = "avante.world-graph";
export const VOXEL_CHUNK_SIZE = 16;
export const WORLD_GRAPH_LIMITS = Object.freeze({
  maxRadiusSectors: 4,
  maxSectors: 81,
  maxVoxelChunks: 256,
  maxWfcSide: 64,
  maxWfcTiles: 30,
  maxWfcBacktracks: 512,
  maxWfcSteps: 200000,
});

/** Whether the world-graph flag is on. Unknown or absent is off. */
export function isWorldGraphEnabled(env = typeof process !== "undefined" ? process.env : null) {
  const raw = env?.[WORLD_GRAPH_FLAG];
  return raw === true || raw === 1 || raw === "1" || String(raw).toLowerCase() === "true" || String(raw).toLowerCase() === "on";
}

/* ------------------------------ voxel storage ------------------------------ */

const chunkKey = (cx, cy, cz) => `${cx},${cy},${cz}`;
const localIndex = (x, y, z) => x + VOXEL_CHUNK_SIZE * (y + VOXEL_CHUNK_SIZE * z);
const int = (value, name) => {
  if (!Number.isInteger(value)) throw new TypeError(`voxels: ${name} must be an integer`);
  return value;
};

/**
 * Sparse voxel store split into 16^3 chunks. A chunk exists only while it
 * holds at least one solid voxel; material 0 is empty. Coordinates may be
 * negative. The chunk cap is a hard safe limit, not a hint.
 */
export function createVoxelStore({ maxChunks = WORLD_GRAPH_LIMITS.maxVoxelChunks } = {}) {
  const chunks = new Map();
  let solid = 0;

  const coords = (cx, cy, cz) => [
    Math.floor(cx / VOXEL_CHUNK_SIZE) * VOXEL_CHUNK_SIZE,
    Math.floor(cy / VOXEL_CHUNK_SIZE) * VOXEL_CHUNK_SIZE,
    Math.floor(cz / VOXEL_CHUNK_SIZE) * VOXEL_CHUNK_SIZE,
  ];

  const store = {
    maxChunks,
    get chunkCount() { return chunks.size; },
    get solidCount() { return solid; },
    chunkKeys() { return [...chunks.keys()]; },
    get(x, y, z) {
      int(x, "x"); int(y, "y"); int(z, "z");
      const [ox, oy, oz] = coords(x, y, z);
      const data = chunks.get(chunkKey(ox / VOXEL_CHUNK_SIZE, oy / VOXEL_CHUNK_SIZE, oz / VOXEL_CHUNK_SIZE));
      return data ? data[localIndex(x - ox, y - oy, z - oz)] : 0;
    },
    set(x, y, z, material = 1) {
      int(x, "x"); int(y, "y"); int(z, "z"); int(material, "material");
      if (material < 0 || material > 255) throw new RangeError("voxels: material must be 0..255");
      const [ox, oy, oz] = coords(x, y, z);
      const key = chunkKey(ox / VOXEL_CHUNK_SIZE, oy / VOXEL_CHUNK_SIZE, oz / VOXEL_CHUNK_SIZE);
      const at = localIndex(x - ox, y - oy, z - oz);
      let data = chunks.get(key);
      const before = data ? data[at] : 0;
      if (material === 0) {
        if (!data || before === 0) return store;
        data[at] = 0;
        solid -= 1;
        if (!data.some((value) => value !== 0)) chunks.delete(key);
        return store;
      }
      if (!data) {
        if (chunks.size >= maxChunks) throw new RangeError(`voxels: chunk limit ${maxChunks} reached`);
        data = new Uint8Array(VOXEL_CHUNK_SIZE ** 3);
        chunks.set(key, data);
      }
      if (before === 0) solid += 1;
      data[at] = material;
      return store;
    },
  };
  return store;
}

/** Emit a greedy-meshed blocky surface for solid voxels inside [min, max). */
export function blockyMesh(store, { min = [0, 0, 0], max = [16, 16, 16], scale = 1 } = {}) {
  if (!store || typeof store.get !== "function") throw new TypeError("blockyMesh: a voxel store is required");
  if (![min, max].every((p) => Array.isArray(p) && p.length === 3 && p.every(Number.isInteger))) {
    throw new TypeError("blockyMesh: min and max must be integer triples");
  }
  if (!Number.isFinite(scale) || scale <= 0) throw new RangeError("blockyMesh: scale must be positive");
  for (let axis = 0; axis < 3; axis += 1) {
    if (max[axis] <= min[axis]) throw new RangeError("blockyMesh: max must exceed min on every axis");
  }
  const positions = [];
  const normals = [];
  const indices = [];
  const dirs = [
    [1, 0, 0], [-1, 0, 0],
    [0, 1, 0], [0, -1, 0],
    [0, 0, 1], [0, 0, -1],
  ];
  let quads = 0;
  for (const [normalIndex, normal] of dirs.entries()) {
    const axis = normal.findIndex((n) => n !== 0);
    const sign = normal[axis];
    const uAxis = (axis + 1) % 3;
    const vAxis = (axis + 2) % 3;
    const uSize = max[uAxis] - min[uAxis];
    const vSize = max[vAxis] - min[vAxis];
    for (let slice = min[axis]; slice < max[axis]; slice += 1) {
      const mask = new Uint8Array(uSize * vSize);
      for (let v = 0; v < vSize; v += 1) {
        for (let u = 0; u < uSize; u += 1) {
          const cell = [0, 0, 0];
          cell[axis] = slice;
          cell[uAxis] = min[uAxis] + u;
          cell[vAxis] = min[vAxis] + v;
          const material = store.get(cell[0], cell[1], cell[2]);
          if (!material) continue;
          const neighbor = [...cell];
          neighbor[axis] += sign;
          if (store.get(neighbor[0], neighbor[1], neighbor[2]) !== 0) continue;
          mask[u + v * uSize] = material;
        }
      }
      for (let v = 0; v < vSize; v += 1) {
        for (let u = 0; u < uSize;) {
          const material = mask[u + v * uSize];
          if (!material) { u += 1; continue; }
          let width = 1;
          while (u + width < uSize && mask[u + width + v * uSize] === material) width += 1;
          let height = 1;
          outer: while (v + height < vSize) {
            for (let k = 0; k < width; k += 1) {
              if (mask[u + k + (v + height) * uSize] !== material) break outer;
            }
            height += 1;
          }
          const plane = slice + (sign > 0 ? 1 : 0);
          const corner = (du, dv) => {
            const point = [0, 0, 0];
            point[axis] = plane;
            point[uAxis] = min[uAxis] + u + du;
            point[vAxis] = min[vAxis] + v + dv;
            return point.map((n) => n * scale);
          };
          const corners = [corner(0, 0), corner(width, 0), corner(width, height), corner(0, height)];
          const flip = normalIndex === 1 || normalIndex === 2 || normalIndex === 4;
          const order = flip ? [0, 3, 2, 1] : corners.map((_, i) => i);
          const baseVertex = positions.length / 3;
          for (const index of order) {
            positions.push(...corners[index]);
            normals.push(...normal);
          }
          indices.push(baseVertex, baseVertex + 1, baseVertex + 2, baseVertex, baseVertex + 2, baseVertex + 3);
          quads += 1;
          for (let dv = 0; dv < height; dv += 1) {
            for (let du = 0; du < width; du += 1) mask[u + du + (v + dv) * uSize] = 0;
          }
          u += width;
        }
      }
    }
  }
  return { positions, normals, indices, quadCount: quads, vertexCount: positions.length / 3, triangleCount: indices.length / 3 };
}

/* ------------------------------ WFC solver -------------------------------- */

const DIRS = ["north", "east", "south", "west"];
const DIR_INDEX = Object.freeze({ north: 0, east: 1, south: 2, west: 3 });
const DIR_DELTA = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const OPPOSITE = [2, 3, 0, 1];

function makeRng(seed) {
  let state = (Number(seed) >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeWfcRules(tiles, rules) {
  const ids = tiles.map((tile) => (typeof tile === "string" ? tile : tile?.id));
  if (ids.some((id) => typeof id !== "string" || !id)) throw new Error("wfc: every tile needs a string id");
  if (new Set(ids).size !== ids.length) throw new Error("wfc: tile ids must be unique");
  const n = ids.length;
  if (n < 1 || n > WORLD_GRAPH_LIMITS.maxWfcTiles) throw new Error(`wfc: 1..${WORLD_GRAPH_LIMITS.maxWfcTiles} tiles are supported`);
  const comp = Array.from({ length: n }, () => [0, 0, 0, 0]);
  const allowed = (from, dir, to) => {
    const rule = rules?.[ids[from]];
    if (rule === undefined) return from === to;
    if (Array.isArray(rule)) return rule.includes(ids[to]);
    const key = DIRS[dir];
    const list = rule[key] ?? rule[DIRS[OPPOSITE[dir]]];
    return Array.isArray(list) && list.includes(ids[to]);
  };
  for (let a = 0; a < n; a += 1) {
    for (let dir = 0; dir < 4; dir += 1) {
      let mask = 0;
      for (let b = 0; b < n; b += 1) if (allowed(a, dir, b)) mask |= 1 << b;
      comp[a][dir] = mask;
    }
  }
  return { ids, comp, n };
}

const popcount = (mask) => {
  let count = 0;
  let value = mask;
  while (value) { value &= value - 1; count += 1; }
  return count;
};

/**
 * Solve a tile grid with arc-consistency propagation, minimum-entropy choice
 * and bounded backtracking. Returns `{ ok: true, width, height, grid }` where
 * `grid` is row-major tile ids, or `{ ok: false, error, steps, backtracks }`.
 */
export function solveWfc({ width, height, tiles, rules = {}, seed = 1, maxBacktracks = WORLD_GRAPH_LIMITS.maxWfcBacktracks, maxSteps = WORLD_GRAPH_LIMITS.maxWfcSteps, weights = {} } = {}) {
  const size = WORLD_GRAPH_LIMITS.maxWfcSide;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > size || height > size) {
    throw new RangeError(`wfc: width and height must be integers in 1..${size}`);
  }
  if (!Array.isArray(tiles) || tiles.length === 0) throw new TypeError("wfc: tiles must be a non-empty array");
  const { ids, comp, n } = normalizeWfcRules(tiles, rules);
  const all = (1 << n) - 1;
  const cellCount = width * height;
  const random = makeRng(seed);
  const weightOf = ids.map((id, index) => {
    const value = weights[id] ?? tiles[index]?.weight ?? 1;
    return Number.isFinite(value) && value > 0 ? value : 1;
  });
  const state = { steps: 0, backtracks: 0 };

  const propagate = (domains, queue) => {
    while (queue.length) {
      const cell = queue.pop();
      const cx = cell % width;
      const cy = Math.floor(cell / width);
      const from = domains[cell];
      for (let dir = 0; dir < 4; dir += 1) {
        const nx = cx + DIR_DELTA[dir][0];
        const ny = cy + DIR_DELTA[dir][1];
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const neighbor = nx + ny * width;
        let support = 0;
        for (let tile = 0; tile < n; tile += 1) {
          if (from & (1 << tile)) support |= comp[tile][dir];
        }
        const before = domains[neighbor];
        const after = before & support;
        if (after === 0) return false;
        if (after !== before) {
          domains[neighbor] = after;
          queue.push(neighbor);
        }
      }
    }
    return true;
  };

  const search = (domains) => {
    state.steps += 1;
    if (state.steps > maxSteps) return null;
    let best = -1;
    let bestCount = n + 1;
    for (let cell = 0; cell < cellCount; cell += 1) {
      const count = popcount(domains[cell]);
      if (count === 0) return null;
      if (count > 1 && count < bestCount) {
        best = cell;
        bestCount = count;
      }
    }
    if (best === -1) return domains;
    const options = [];
    for (let tile = 0; tile < n; tile += 1) if (domains[best] & (1 << tile)) options.push(tile);
    // Weighted shuffle: a weighted ticket is drawn without replacement.
    const remaining = options.map((tile) => ({ tile, weight: weightOf[tile] }));
    while (remaining.length) {
      const total = remaining.reduce((sum, entry) => sum + entry.weight, 0);
      let pick = random() * total;
      let at = remaining.length - 1;
      for (let i = 0; i < remaining.length; i += 1) {
        pick -= remaining[i].weight;
        if (pick <= 0) { at = i; break; }
      }
      const [{ tile }] = remaining.splice(at, 1);
      const next = domains.slice();
      next[best] = 1 << tile;
      if (propagate(next, [best])) {
        const solved = search(next);
        if (solved) return solved;
      }
      if (state.steps > maxSteps || state.backtracks >= maxBacktracks) return null;
      state.backtracks += 1;
    }
    return null;
  };

  const solved = search(new Array(cellCount).fill(all));
  if (!solved) {
    return { ok: false, error: state.steps > maxSteps ? "wfc: step limit reached" : "wfc: contradiction", steps: state.steps, backtracks: state.backtracks };
  }
  const grid = solved.map((mask) => ids[Math.log2(mask & -mask)]);
  return { ok: true, width, height, grid, steps: state.steps, backtracks: state.backtracks };
}

/** Derive symmetric neighbour rules and the tile list from a solved sample grid. */
export function wfcRulesFromGrid(grid, width, height) {
  const at = (x, y) => (Array.isArray(grid[0]) ? grid[y][x] : grid[x + y * width]);
  const tiles = [...new Set(Array.from({ length: width * height }, (_, i) => at(i % width, Math.floor(i / width))))];
  const rules = Object.fromEntries(tiles.map((tile) => [tile, new Set()]));
  const add = (a, b) => { rules[a].add(b); rules[b].add(a); };
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const tile = at(x, y);
      if (x + 1 < width) add(tile, at(x + 1, y));
      if (y + 1 < height) add(tile, at(x, y + 1));
    }
  }
  return {
    tiles,
    rules: Object.fromEntries(Object.entries(rules).map(([tile, set]) => [tile, [...set]])),
  };
}

/* ------------------------------ world graph ------------------------------- */

/**
 * A deterministic graph over the existing procgen sector plans: sector nodes,
 * prop nodes, landmark nodes and typed edges. It does not touch sector plans;
 * the builder is pure data on top of them. Placement rule: a prop or landmark
 * node is owned by its sector; neighbouring sectors link both ways.
 */
export function buildWorldGraph({ seed = 24301, center = [0, 0], radius = 1, lod = 0 } = {}) {
  const limit = WORLD_GRAPH_LIMITS.maxRadiusSectors;
  if (!Array.isArray(center) || center.length !== 2 || !center.every(Number.isInteger)) {
    throw new TypeError("world graph: center must be two integers");
  }
  if (!Number.isInteger(radius) || radius < 0 || radius > limit) throw new RangeError(`world graph: radius must be 0..${limit}`);
  if (!Number.isInteger(lod) || lod < 0 || lod > 2) throw new RangeError("world graph: lod must be 0..2");
  const [cx, cy] = center;
  if ((radius * 2 + 1) ** 2 > WORLD_GRAPH_LIMITS.maxSectors) throw new RangeError("world graph: too many sectors");
  const nodes = [];
  const edges = [];
  const sectors = new Set();
  const addEdge = (from, to, kind) => edges.push({ from, to, kind });
  for (let sy = cy - radius; sy <= cy + radius; sy += 1) {
    for (let sx = cx - radius; sx <= cx + radius; sx += 1) {
      const plan = sectorPlan(seed, sx, sy, lod);
      const sectorId = `sector:${sx},${sy}`;
      sectors.add(sectorId);
      nodes.push({
        id: sectorId,
        kind: "sector",
        at: [sx * SECTOR_M, plan.height.meanCm / 100, sy * SECTOR_M],
        biome: plan.biome,
        height: plan.height,
        digest: plan.digest,
      });
      plan.props.forEach((prop, index) => {
        const id = `prop:${sx},${sy}:${index}`;
        nodes.push({
          id, kind: "prop", asset: prop.asset,
          at: [prop.x, prop.yCm / 100, prop.z],
          scaleQ8: prop.scaleQ8, yawMilli: prop.yawMilli,
          owner: sectorId,
        });
        addEdge(sectorId, id, "contains");
      });
      plan.landmarks.forEach((landmark, index) => {
        const id = `landmark:${sx},${sy}:${index}`;
        nodes.push({
          id, kind: "landmark", landmarkKind: landmark.kind,
          at: [landmark.x, landmark.yCm / 100, landmark.z],
          radiusM: landmark.radiusM, owner: sectorId,
        });
        addEdge(sectorId, id, "contains");
      });
    }
  }
  for (const id of sectors) {
    const [, coords] = id.split(":");
    const [sx, sy] = coords.split(",").map(Number);
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const neighbor = `sector:${sx + dx},${sy + dy}`;
      if (sectors.has(neighbor)) addEdge(id, neighbor, "neighbor");
    }
  }
  return {
    format: WORLD_GRAPH_FORMAT,
    version: 1,
    seed, center: [cx, cy], radius, lod,
    nodes, edges,
    nodeCount: nodes.length,
    edgeCount: edges.length,
    rules: [
      "each prop and landmark belongs to exactly one sector via a contains edge",
      "neighbor edges connect only cardinal sectors inside the radius",
      "sector positions and heights come from procgen sectorPlan(seed, sx, sy, lod)",
    ],
  };
}

/** Whether a world graph's edges all resolve and owner fields match contains edges. */
export function validateWorldGraph(graph) {
  const errors = [];
  if (!graph || graph.format !== WORLD_GRAPH_FORMAT || graph.version !== 1) return { ok: false, errors: ["world graph: wrong format or version"] };
  const ids = new Set();
  for (const node of graph.nodes || []) {
    if (!node?.id || ids.has(node.id)) errors.push(`world graph: duplicate or missing node id ${node?.id}`);
    else ids.add(node.id);
  }
  const contained = new Map();
  for (const edge of graph.edges || []) {
    if (!ids.has(edge.from)) errors.push(`world graph: edge from unknown ${edge.from}`);
    if (!ids.has(edge.to)) errors.push(`world graph: edge to unknown ${edge.to}`);
    if (edge.kind === "contains") contained.set(edge.to, edge.from);
  }
  for (const node of graph.nodes || []) {
    if (node.kind === "prop" || node.kind === "landmark") {
      if (node.owner !== contained.get(node.id)) errors.push(`world graph: ${node.id} owner ${node.owner} does not match contains edge`);
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true, errors: [] };
}

/** Convert a procgen sector plan's heightfield into a small voxel preview. */
export function voxelPreviewForPlan(plan, { step = 16, heightChunks = 4, thickness = 2 } = {}) {
  if (!plan || !Number.isInteger(plan.sx) || !Number.isInteger(plan.sy)) throw new TypeError("world graph: a sector plan is required");
  if (!Number.isInteger(step) || step < 1 || SECTOR_M % step !== 0) throw new RangeError(`world graph: step must divide ${SECTOR_M}`);
  const store = createVoxelStore();
  const maxY = heightChunks * VOXEL_CHUNK_SIZE - 1;
  for (let lx = 0; lx < SECTOR_M; lx += step) {
    for (let lz = 0; lz < SECTOR_M; lz += step) {
      const wx = plan.originM[0] + lx;
      const wz = plan.originM[1] + lz;
      // Procgen heights are deterministic integers; sample through sector height.
      // The plan carries mean/min/max only, so use linear rule from mean height
      // plus the smallest digest-free slope: a constant block column.
      const top = Math.max(0, Math.min(maxY, Math.round(plan.height.meanCm / 100 * 4)));
      for (let y = Math.max(0, top - thickness + 1); y <= top; y += 1) {
        store.set(Math.floor(lx / step), y, Math.floor(lz / step), plan.digest % 255 + 1);
      }
    }
  }
  const extent = SECTOR_M / step;
  const mesh = blockyMesh(store, { min: [0, 0, 0], max: [extent, maxY + 1, extent] });
  return { store, mesh, step };
}
