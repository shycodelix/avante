/* ---------------------------------------------------------------------------
   Avante Engine — R-479 versioned Seoul district plan and accessibility graph.

   A pure, seed-deterministic descriptor of a fictional central-Seoul-inspired
   district. Sketch only: no renderer, no physics loop and no NPC motion claim.
   R-465 consumes the first playable block; R-480 consumes this accessibility
   graph for pedestrian and traffic routines. All coordinates are integer
   centimetres; cells follow the 64 m procgen sector grid and hash2.

   Every field is drawn from its own ID+field substream, so changing or
   reordering decorations cannot move roads, parcel IDs or NPC schedules.
   --------------------------------------------------------------------------- */

import { SECTOR_M, hash2, sectorKey } from "../../avante-engine-sdk/src/procgen.js";

export const SEOUL_DISTRICT_VERSION = "seoul-district-v1";
export const SEOUL_ACCESS_GRAPH_VERSION = "seoul-access-graph-v1";
export const SEOUL_DISTRICT_GRID = 5;
export const SEOUL_CELL_CM = SECTOR_M * 100;
export const SEOUL_DISTRICT_CM = SEOUL_DISTRICT_GRID * SEOUL_CELL_CM;
export const SEOUL_DAY_TICKS = 5_184_000;
export const SEOUL_PEDESTRIAN_EDGE_KINDS = Object.freeze(["sidewalk", "door", "crossing", "portal", "interior"]);
export const SEOUL_VEHICLE_EDGE_KINDS = Object.freeze(["vehicle-lane"]);

const UINT32 = 0xffffffff;
const SALT_CELL = 0x5e01;
const SALT_DECOR = 0xdec0;
const MAX_QUEUE_CAPACITY = 64;

const ASSET_CATALOG = Object.freeze([
  { id: "original:blender/ps2-tower", kind: "building", licence: "CC0-1.0", provenance: "original", source: "original Blender mesh authored for Avante" },
  { id: "original:blender/ps2-block", kind: "building", licence: "CC0-1.0", provenance: "original", source: "original Blender mesh authored for Avante" },
  { id: "original:blender/ps2-market-block", kind: "building", licence: "CC0-1.0", provenance: "original", source: "original Blender mesh authored for Avante" },
  { id: "original:blender/ps2-print-block", kind: "building", licence: "CC0-1.0", provenance: "original", source: "original Blender mesh authored for Avante" },
  { id: "original:blender/ps2-hill-ridge", kind: "terrain", licence: "CC0-1.0", provenance: "original", source: "original Blender terrain authored for Avante" },
  { id: "original:atlas/ps2-dusk", kind: "atlas", licence: "CC0-1.0", provenance: "original", source: "original PS2-era dusk atlas authored for Avante" },
  { id: "original:pbr/ps2-plaster", kind: "pbr", licence: "CC0-1.0", provenance: "original", source: "original plaster PBR variant authored for Avante" },
  { id: "cc0:water/stream", kind: "terrain", licence: "CC0-1.0", provenance: "CC0", source: "CC0 procedural stream material" },
  { id: "cc0:pbr/asphalt-dusk", kind: "pbr", licence: "CC0-1.0", provenance: "CC0", source: "CC0 asphalt PBR variant" },
  { id: "cc0:prop/bench", kind: "decor", licence: "CC0-1.0", provenance: "CC0", source: "CC0 street bench" },
  { id: "cc0:prop/planter", kind: "decor", licence: "CC0-1.0", provenance: "CC0", source: "CC0 planter" },
  { id: "cc0:prop/lantern-frame", kind: "decor", licence: "CC0-1.0", provenance: "CC0", source: "CC0 lantern frame" },
  { id: "original:prop/utility-box", kind: "decor", licence: "CC0-1.0", provenance: "original", source: "original utility-box mesh authored for Avante" },
  { id: "original:prop/signage-frame", kind: "decor", licence: "CC0-1.0", provenance: "original", source: "original blank signage frame authored for Avante" },
  { id: "original:npc/shared-rig", kind: "character", licence: "CC0-1.0", provenance: "original", source: "original shared NPC rig descriptor" },
  { id: "original:vehicle/compact", kind: "vehicle", licence: "CC0-1.0", provenance: "original", source: "original compact vehicle descriptor" },
]);

// The reserved skeleton is fixed before seed variants: centre tower, two loops,
// northern stream, southern hill, market west and print/repair east.
const PARCEL_DEFS = Object.freeze([
  ...Array.from({ length: 5 }, (_, sx) => ({
    slug: `stream-${sx}`,
    sx, sz: 0, kind: "stream", zone: "northern-stream",
    bounds: [sx * SEOUL_CELL_CM + 200, 600, sx * SEOUL_CELL_CM + 6200, 1600],
    assetRef: "cc0:water/stream",
  })),
  { slug: "north-block", sx: 2, sz: 1, kind: "neutral", zone: "north-block", bounds: [13400, 6600, 18600, 10200], assetRef: "original:blender/ps2-block" },
  { slug: "tower", sx: 2, sz: 2, kind: "tower", zone: "central-tower", bounds: [13700, 13700, 18300, 18300], assetRef: "original:blender/ps2-tower" },
  { slug: "west-north", sx: 1, sz: 1, kind: "establishment", zone: "west-market", bounds: [6800, 6600, 10200, 10400], assetRef: "original:blender/ps2-market-block" },
  { slug: "west-mid", sx: 1, sz: 2, kind: "establishment", zone: "west-market", bounds: [6800, 13200, 10200, 19000], assetRef: "original:blender/ps2-market-block" },
  { slug: "west-south", sx: 1, sz: 3, kind: "establishment", zone: "west-market", bounds: [6800, 21600, 10200, 25200], assetRef: "original:blender/ps2-market-block" },
  { slug: "east-north", sx: 3, sz: 1, kind: "establishment", zone: "east-print-repair", bounds: [21800, 6600, 25200, 10400], assetRef: "original:blender/ps2-print-block" },
  { slug: "east-mid", sx: 3, sz: 2, kind: "establishment", zone: "east-print-repair", bounds: [21800, 13200, 25200, 19000], assetRef: "original:blender/ps2-print-block" },
  { slug: "east-south", sx: 3, sz: 3, kind: "neutral", zone: "east-print-repair", bounds: [21800, 21600, 25200, 25200], assetRef: "original:blender/ps2-block" },
  { slug: "south-hill", sx: 2, sz: 3, kind: "hill", zone: "southern-hill", bounds: [13400, 21600, 18600, 25200], assetRef: "original:blender/ps2-hill-ridge" },
]);

const ESTABLISHMENT_DEFS = Object.freeze([
  {
    slug: "central-tower-hub", parcel: "tower", name: "Central Tower Hub", category: "tower",
    door: [16000, 18300], facing: "south", inward: [0, -400],
    service: { action: "wayfinding", verb: "ask-hub-info", inputs: ["destination"], outputs: ["route-hint"] },
    connector: { kind: "crossing", toNode: "sidewalk:inner-s", points: [[16000, 18300], [16000, 21000]], crossesKind: "lane", crossesId: "lane:inner-south" },
  },
  {
    slug: "market-corner-store", parcel: "west-north", name: "Corner Store", category: "convenience",
    door: [10200, 8500], facing: "east", inward: [-350, 0],
    service: { action: "buy-snack-drink", verb: "purchase", inputs: ["itemId", "quantity"], outputs: ["inventoryDelta", "receipt"] },
    connector: { kind: "door", toNode: "sidewalk:inner-nw", points: [[10200, 8500], [10500, 8500], [10500, 11000], [11000, 11000]] },
  },
  {
    slug: "market-cafe", parcel: "west-mid", name: "Market Cafe", category: "cafe",
    door: [10200, 16000], facing: "east", inward: [-350, 0],
    service: { action: "order-food-sit", verb: "order-and-sit", inputs: ["menuItem"], outputs: ["inventoryDelta", "seatedState"] },
    connector: { kind: "door", toNode: "sidewalk:inner-w", points: [[10200, 16000], [11000, 16000]] },
  },
  {
    slug: "market-produce", parcel: "west-south", name: "Produce Stall", category: "market",
    door: [10200, 23400], facing: "east", inward: [-350, 0],
    service: { action: "buy-produce", verb: "purchase", inputs: ["itemId", "quantity"], outputs: ["inventoryDelta", "receipt"] },
    connector: { kind: "door", toNode: "sidewalk:inner-sw", points: [[10200, 23400], [10500, 23400], [10500, 21000], [11000, 21000]] },
  },
  {
    slug: "east-print-shop", parcel: "east-north", name: "Print Shop", category: "print",
    door: [21800, 8500], facing: "west", inward: [350, 0],
    service: { action: "print-documents", verb: "print", inputs: ["documentId", "copies"], outputs: ["printJob", "receipt"] },
    connector: { kind: "door", toNode: "sidewalk:inner-ne", points: [[21800, 8500], [21500, 8500], [21500, 11000], [21000, 11000]] },
  },
  {
    slug: "east-repair-shop", parcel: "east-mid", name: "Electronics Repair", category: "repair",
    door: [21800, 16000], facing: "west", inward: [350, 0],
    service: { action: "repair-device", verb: "repair", inputs: ["deviceId", "faultCode"], outputs: ["deviceState", "serviceReceipt"] },
    connector: { kind: "door", toNode: "sidewalk:inner-e", points: [[21800, 16000], [21000, 16000]] },
  },
]);

const NPC_ROLE_ROTATION = Object.freeze(["shopkeeper", "shopkeeper", "shopkeeper", "shopkeeper", "shopkeeper", "shopkeeper", "resident", "courier", "walker", "resident", "courier", "walker"]);

function normalizeSeed(seed) {
  if (typeof seed === "string") {
    let hash = 2166136261;
    for (const char of seed) {
      hash ^= char.codePointAt(0);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return hash >>> 0;
  }
  const number = Number(seed);
  if (!Number.isFinite(number)) throw new Error("seoul-district: seed must be a finite number or string");
  return Math.trunc(number) >>> 0;
}

export function seoulSeedHash(seed) {
  return normalizeSeed(seed).toString(16).padStart(8, "0");
}

function textWord(text) {
  let hash = 2166136261;
  for (const char of String(text)) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}

function fieldUnit(seed, id, field, salt = 0) {
  return hash2(seed, textWord(id), textWord(field), salt) / 4294967296;
}

function fieldStream(seed, id, field) {
  let turn = 0;
  return {
    next() {
      const value = fieldUnit(seed, id, field, turn);
      turn += 1;
      return value;
    },
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}

function cellIdFor(districtId, sx, sz) {
  return `${districtId}/cell:${sectorKey(sx, sz)}`;
}

function cellZone(sx, sz) {
  if (sz === 0) return "northern-stream";
  if (sz === 4) return "southern-hill";
  if (sx === 0 && sz >= 1 && sz <= 3) return "west-market";
  if (sx === 4 && sz >= 1 && sz <= 3) return "east-print-repair";
  if (sx === 2 && sz === 2) return "central-tower";
  return "mixed";
}

function oppositeSide(side) {
  return { north: "south", south: "north", east: "west", west: "east" }[side] || "west";
}

function sideBetween(from, to) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  if (Math.abs(dx) >= Math.abs(dz)) return dx >= 0 ? "east" : "west";
  return dz >= 0 ? "south" : "north";
}

function node(id, point, kind, extra = {}) {
  return { id, point: [...point], kind, ...extra };
}

function edge(planNodes, id, kind, from, to, points, options = {}) {
  const fromNode = planNodes.get(from);
  const toNode = planNodes.get(to);
  if (!fromNode || !toNode) throw new Error(`seoul-district: edge ${id} has unknown node`);
  const aSide = sideBetween(fromNode.point, toNode.point);
  const sockets = [
    { id: `${id}:a`, node: from, side: aSide, opposite: `${id}:b` },
    { id: `${id}:b`, node: to, side: oppositeSide(aSide), opposite: `${id}:a` },
  ];
  const queue = {
    mode: "bounded-fifo",
    capacity: options.capacity ?? (kind === "vehicle-lane" ? 24 : kind === "crossing" ? 12 : kind === "portal" ? 2 : 48),
    collision: "exclusive",
  };
  return {
    id, kind, from, to,
    points: points.map((point) => [...point]),
    widthCm: options.widthCm ?? (kind === "vehicle-lane" ? 800 : kind === "crossing" ? 400 : 300),
    oneWay: Boolean(options.oneWay),
    sockets,
    queue,
    ...(options.crossesKind ? { crossesKind: options.crossesKind, crossesId: options.crossesId } : {}),
    ...(options.pairedPortals ? { pairedPortals: options.pairedPortals } : {}),
  };
}

function makeBaseGraph() {
  const nodes = new Map();
  const edges = [];
  const addNode = (id, point, kind, extra) => nodes.set(id, node(id, point, kind, extra));
  const addEdge = (...args) => edges.push(edge(nodes, ...args));

  // Sidewalk rings: outer loop and inner loop around the central tower.
  const outerRing = [
    ["sidewalk:outer-nw", [2000, 2000]], ["sidewalk:outer-n1", [9600, 2000]], ["sidewalk:outer-n2", [16000, 2000]],
    ["sidewalk:outer-n3", [22400, 2000]], ["sidewalk:outer-ne", [30000, 2000]], ["sidewalk:outer-e", [30000, 16000]],
    ["sidewalk:outer-se", [30000, 30000]], ["sidewalk:outer-s", [16000, 30000]], ["sidewalk:outer-sw", [2000, 30000]],
    ["sidewalk:outer-w", [2000, 16000]],
  ];
  const innerRing = [
    ["sidewalk:inner-nw", [11000, 11000]], ["sidewalk:inner-n", [16000, 11000]], ["sidewalk:inner-ne", [21000, 11000]],
    ["sidewalk:inner-e", [21000, 16000]], ["sidewalk:inner-se", [21000, 21000]], ["sidewalk:inner-s", [16000, 21000]],
    ["sidewalk:inner-sw", [11000, 21000]], ["sidewalk:inner-w", [11000, 16000]],
  ];
  for (const [id, point] of [...outerRing, ...innerRing]) addNode(id, point, "sidewalk");
  for (let i = 0; i < outerRing.length; i += 1) {
    const [from, a] = outerRing[i];
    const [to, b] = outerRing[(i + 1) % outerRing.length];
    addEdge(`sidewalk:outer-${i}`, "sidewalk", from, to, [a, b], { widthCm: 600, capacity: 64 });
  }
  for (let i = 0; i < innerRing.length; i += 1) {
    const [from, a] = innerRing[i];
    const [to, b] = innerRing[(i + 1) % innerRing.length];
    addEdge(`sidewalk:inner-${i}`, "sidewalk", from, to, [a, b], { widthCm: 600, capacity: 64 });
  }

  // North promenade and four radial connectors; crossings bridge the lanes.
  const promenade = [["sidewalk:promenade-n1", [9600, 300]], ["sidewalk:promenade-n2", [16000, 300]], ["sidewalk:promenade-n3", [22400, 300]]];
  for (const [id, point] of promenade) addNode(id, point, "sidewalk");
  addEdge("sidewalk:promenade-0", "sidewalk", "sidewalk:promenade-n1", "sidewalk:promenade-n2", [[9600, 300], [16000, 300]], { widthCm: 400, capacity: 32 });
  addEdge("sidewalk:promenade-1", "sidewalk", "sidewalk:promenade-n2", "sidewalk:promenade-n3", [[16000, 300], [22400, 300]], { widthCm: 400, capacity: 32 });
  for (const [n, point] of [["sidewalk:n-radial-s", [16000, 3500]], ["sidewalk:s-radial-n", [16000, 28500]], ["sidewalk:w-radial-e", [3500, 16000]], ["sidewalk:e-radial-w", [28500, 16000]]]) {
    addNode(n, point, "sidewalk");
  }
  addEdge("sidewalk:radial-n", "sidewalk", "sidewalk:inner-n", "sidewalk:n-radial-s", [[16000, 11000], [16000, 3500]], { widthCm: 400 });
  addEdge("sidewalk:radial-s", "sidewalk", "sidewalk:inner-s", "sidewalk:s-radial-n", [[16000, 21000], [16000, 28500]], { widthCm: 400 });
  addEdge("sidewalk:radial-w", "sidewalk", "sidewalk:inner-w", "sidewalk:w-radial-e", [[11000, 16000], [3500, 16000]], { widthCm: 400 });
  addEdge("sidewalk:radial-e", "sidewalk", "sidewalk:inner-e", "sidewalk:e-radial-w", [[21000, 16000], [28500, 16000]], { widthCm: 400 });

  const crossing = (id, from, to, a, b, crossesKind, crossesId) => {
    const side = sideBetween(a, b);
    const pairedPortals = [
      { node: from, side, socket: `${id}:a` },
      { node: to, side: oppositeSide(side), socket: `${id}:b` },
    ];
    addEdge(id, "crossing", from, to, [a, b], { widthCm: 400, capacity: 12, crossesKind, crossesId, pairedPortals });
  };
  crossing("crossing:stream-1", "sidewalk:promenade-n1", "sidewalk:outer-n1", [9600, 300], [9600, 2000], "stream", "feature:northern-stream");
  crossing("crossing:stream-2", "sidewalk:promenade-n2", "sidewalk:outer-n2", [16000, 300], [16000, 2000], "stream", "feature:northern-stream");
  crossing("crossing:stream-3", "sidewalk:promenade-n3", "sidewalk:outer-n3", [22400, 300], [22400, 2000], "stream", "feature:northern-stream");
  crossing("crossing:outer-north", "sidewalk:n-radial-s", "sidewalk:outer-n2", [16000, 3500], [16000, 2000], "lane", "lane:outer-north");
  crossing("crossing:outer-south", "sidewalk:s-radial-n", "sidewalk:outer-s", [16000, 28500], [16000, 30000], "lane", "lane:outer-south");
  crossing("crossing:outer-west", "sidewalk:w-radial-e", "sidewalk:outer-w", [3500, 16000], [2000, 16000], "lane", "lane:outer-west");
  crossing("crossing:outer-east", "sidewalk:e-radial-w", "sidewalk:outer-e", [28500, 16000], [30000, 16000], "lane", "lane:outer-east");

  // Separate vehicle lanes; bounded queues and one-way ring direction.
  const laneNodes = {
    "lane:outer-nw": [3000, 3000], "lane:outer-ne": [29000, 3000], "lane:outer-se": [29000, 29000], "lane:outer-sw": [3000, 29000],
    "lane:inner-nw": [12000, 12000], "lane:inner-ne": [20000, 12000], "lane:inner-se": [20000, 20000], "lane:inner-sw": [12000, 20000],
  };
  for (const [id, point] of Object.entries(laneNodes)) addNode(id, point, "vehicle-lane");
  const laneRing = [
    ["lane:outer-north", "lane:outer-nw", "lane:outer-ne", 800, 24],
    ["lane:outer-east", "lane:outer-ne", "lane:outer-se", 800, 24],
    ["lane:outer-south", "lane:outer-se", "lane:outer-sw", 800, 24],
    ["lane:outer-west", "lane:outer-sw", "lane:outer-nw", 800, 24],
    ["lane:inner-north", "lane:inner-nw", "lane:inner-ne", 700, 16],
    ["lane:inner-east", "lane:inner-ne", "lane:inner-se", 700, 16],
    ["lane:inner-south", "lane:inner-se", "lane:inner-sw", 700, 16],
    ["lane:inner-west", "lane:inner-sw", "lane:inner-nw", 700, 16],
  ];
  for (const [id, from, to, widthCm, capacity] of laneRing) {
    const a = laneNodes[from];
    const b = laneNodes[to];
    addEdge(id, "vehicle-lane", from, to, [a, b], { widthCm, capacity, oneWay: true });
  }
  return { nodes, edges };
}

function defaultDecorations(seed, parcels, assets) {
  const decorAssets = assets.filter((asset) => asset.kind === "decor").map((asset) => asset.id);
  const out = [];
  for (const parcel of parcels) {
    if (parcel.kind === "stream" || parcel.kind === "hill") continue;
    const stream = fieldStream(seed, parcel.id, "decoration");
    const count = 1 + stream.int(0, 1);
    const [x0, z0, x1, z1] = parcel.bounds;
    for (let i = 0; i < count; i += 1) {
      const offset = [
        stream.int(x0 + 100, x1 - 100),
        stream.int(z0 + 100, z1 - 100),
      ];
      out.push({
        id: `${parcel.id}/decoration:${String(i + 1).padStart(2, "0")}`,
        targetId: parcel.id,
        assetRef: stream.pick(decorAssets),
        offset,
        variant: stream.int(0, 3),
      });
    }
  }
  return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function normalizeDecorations(parcels, assets, decorations, seed) {
  const parcelIds = new Set(parcels.map((parcel) => parcel.id));
  const assetIds = new Set(assets.filter((asset) => asset.kind === "decor").map((asset) => asset.id));
  if (decorations === undefined || decorations === null) return defaultDecorations(seed, parcels, assets);
  if (!Array.isArray(decorations)) throw new Error("seoul-district: decorations must be an array");
  const out = decorations.map((entry, index) => {
    if (!entry || typeof entry !== "object") throw new Error(`seoul-district: decoration ${index} is not an object`);
    if (typeof entry.id !== "string" || !entry.id) throw new Error(`seoul-district: decoration ${index} needs an id`);
    if (!parcelIds.has(entry.targetId)) throw new Error(`seoul-district: decoration ${entry.id} has unknown target ${entry.targetId}`);
    if (!assetIds.has(entry.assetRef)) throw new Error(`seoul-district: decoration ${entry.id} has unknown asset ${entry.assetRef}`);
    const offset = Array.isArray(entry.offset) && entry.offset.length === 2 ? entry.offset : [0, 0];
    return {
      id: entry.id,
      targetId: entry.targetId,
      assetRef: entry.assetRef,
      offset: [offset[0], offset[1]],
      variant: Number.isInteger(entry.variant) ? entry.variant : 0,
    };
  });
  return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function buildNpcs(seed, districtId, parcelById, nodeIds) {
  const npcs = [];
  const walkNodes = [...nodeIds].filter((id) => id.startsWith("sidewalk:")).sort();
  for (let i = 0; i < NPC_ROLE_ROTATION.length; i += 1) {
    const role = NPC_ROLE_ROTATION[i];
    const npcId = `${districtId}/npc:${role}-${String(i + 1).padStart(2, "0")}`;
    const stream = fieldStream(seed, npcId, "schedule");
    const shopkeeper = role === "shopkeeper" && i < ESTABLISHMENT_DEFS.length;
    const est = shopkeeper ? ESTABLISHMENT_DEFS[i] : null;
    const waypointNodeId = est ? `station:${est.slug}:${est.service.action}` : stream.pick(walkNodes);
    const startTick = stream.int(0, 72000);
    const endTick = startTick + stream.int(600, 18000);
    const parcel = est ? parcelById.get(est.parcel) : null;
    npcs.push({
      id: npcId,
      role,
      establishmentId: parcel ? `${parcel.id}/establishment:${est.slug}` : null,
      assetRef: "original:npc/shared-rig",
      schedule: [
        { startTick, endTick: Math.min(endTick, SEOUL_DAY_TICKS), nodeId: waypointNodeId, action: est ? est.service.action : "walk" },
        { startTick: 144000 + stream.int(0, 48000), endTick: 144000 + stream.int(49000, 86400), nodeId: stream.pick(walkNodes), action: est ? "return-offer" : "walk" },
      ],
    });
  }
  return npcs;
}

function buildVehicles(seed, districtId, parcels) {
  const parkedParcels = parcels.filter((parcel) => parcel.kind === "establishment" || parcel.kind === "neutral");
  const vehicles = [];
  for (let i = 0; i < 4; i += 1) {
    const parcel = parkedParcels[i % parkedParcels.length];
    const stream = fieldStream(seed, `${districtId}/vehicle:parked-0${i + 1}`, "parked");
    const [x0, z0, x1, z1] = parcel.bounds;
    vehicles.push({
      id: `${districtId}/vehicle:parked-0${i + 1}`,
      kind: "parked",
      parcelId: parcel.id,
      point: [i % 2 === 0 ? x0 - 250 : x1 + 250, stream.int(z0, z1)],
      assetRef: "original:vehicle/compact",
      variant: stream.int(0, 3),
      spawnTick: stream.int(0, 6000),
    });
  }
  for (const ring of ["outer", "inner"]) {
    const stream = fieldStream(seed, `${districtId}/vehicle:loop-${ring}`, "loop");
    vehicles.push({
      id: `${districtId}/vehicle:loop-${ring}`,
      kind: "loop",
      laneRing: ring,
      laneIds: ring === "outer"
        ? ["lane:outer-north", "lane:outer-east", "lane:outer-south", "lane:outer-west"]
        : ["lane:inner-north", "lane:inner-east", "lane:inner-south", "lane:inner-west"],
      assetRef: "original:vehicle/compact",
      variant: stream.int(0, 3),
      spawnTick: stream.int(0, 6000),
    });
  }
  return vehicles;
}

export function buildSeoulDistrict(seed, { decorations } = {}) {
  const seedValue = normalizeSeed(seed);
  const seedText = seoulSeedHash(seed);
  const districtId = `district:${SEOUL_DISTRICT_VERSION}:${seedText}`;
  const cells = [];
  for (let sz = 0; sz < SEOUL_DISTRICT_GRID; sz += 1) {
    for (let sx = 0; sx < SEOUL_DISTRICT_GRID; sx += 1) {
      const x0 = sx * SEOUL_CELL_CM;
      const z0 = sz * SEOUL_CELL_CM;
      cells.push({
        id: cellIdFor(districtId, sx, sz),
        sx, sz,
        key: sectorKey(sx, sz),
        hash: hash2(seedValue, sx, sz, SALT_CELL),
        zone: cellZone(sx, sz),
        bounds: [x0, z0, x0 + SEOUL_CELL_CM, z0 + SEOUL_CELL_CM],
      });
    }
  }
  const cellByKey = new Map(cells.map((cell) => [cell.key, cell]));

  const parcels = PARCEL_DEFS.map((def) => {
    const cell = cellByKey.get(sectorKey(def.sx, def.sz));
    const parcelId = `${cell.id}/parcel:${def.slug}`;
    const stream = fieldStream(seedValue, parcelId, "variant");
    const isSolid = def.kind !== "stream" && def.kind !== "hill";
    return {
      id: parcelId,
      slug: def.slug,
      cellId: cell.id,
      sectorKey: cell.key,
      zone: def.zone,
      kind: def.kind,
      bounds: [...def.bounds],
      collider: isSolid ? [...def.bounds] : null,
      assetRef: def.assetRef,
      variant: stream.int(0, 3),
    };
  });
  const parcelBySlug = new Map(parcels.map((parcel) => [parcel.slug, parcel]));

  const exteriorPortals = [];
  const interiorPortals = [];
  const establishments = [];
  const stations = [];
  const interiors = [];
  const graph = makeBaseGraph();
  const addNode = (id, point, kind, extra) => graph.nodes.set(id, node(id, point, kind, extra));
  const addEdge = (...args) => graph.edges.push(edge(graph.nodes, ...args));

  for (const def of ESTABLISHMENT_DEFS) {
    const parcel = parcelBySlug.get(def.parcel);
    const establishmentId = `${parcel.id}/establishment:${def.slug}`;
    const exteriorPortalId = `${establishmentId}/exteriorPortal:door`;
    const interiorPortalId = `${establishmentId}/interiorPortal:return`;
    const stationId = `${establishmentId}/station:${def.service.action}`;
    const interiorId = `${establishmentId}/interior:main`;
    const [dx, dz] = def.door;
    const [ix, iz] = def.inward;
    const exteriorNodeId = `portal:${def.slug}:exterior`;
    const interiorNodeId = `portal:${def.slug}:interior`;
    const stationNodeId = `station:${def.slug}:${def.service.action}`;
    const interiorPoint = [dx + ix, dz + iz];
    const stationPoint = [dx + ix * 2, dz + iz * 2];
    addNode(exteriorNodeId, [dx, dz], "portal", { portalId: exteriorPortalId });
    addNode(interiorNodeId, interiorPoint, "interior-portal", { portalId: interiorPortalId });
    addNode(stationNodeId, stationPoint, "station", { stationId });

    exteriorPortals.push({
      id: exteriorPortalId,
      establishmentId,
      parcelId: parcel.id,
      point: [dx, dz],
      facing: def.facing,
      pairedPortalId: interiorPortalId,
      graphNodeId: exteriorNodeId,
    });
    interiorPortals.push({
      id: interiorPortalId,
      establishmentId,
      parcelId: parcel.id,
      point: interiorPoint,
      returnsTo: exteriorPortalId,
      pairedPortalId: exteriorPortalId,
      graphNodeId: interiorNodeId,
    });
    const service = {
      id: `${establishmentId}/service:${def.service.action}`,
      action: def.service.action,
      stationId,
      schema: {
        verb: def.service.verb,
        inputs: [...def.service.inputs],
        outputs: [...def.service.outputs],
        repeatable: true,
        interruptible: true,
      },
    };
    stations.push({
      id: stationId,
      establishmentId,
      action: def.service.action,
      schema: { ...service.schema, inputs: [...service.schema.inputs], outputs: [...service.schema.outputs] },
      point: stationPoint,
      graphNodeId: stationNodeId,
    });
    interiorPortals[interiorPortals.length - 1].returnPortalId = interiorPortalId;
    interiors.push({
      id: interiorId,
      establishmentId,
      parcelId: parcel.id,
      returnPortalId: interiorPortalId,
      bounds: [Math.min(dx, interiorPoint[0], stationPoint[0]) - 100, Math.min(dz, interiorPoint[1], stationPoint[1]) - 100, dx + Math.abs(ix) * 2 + 100, dz + Math.abs(iz) * 2 + 100],
      stations: [stationId],
    });
    establishments.push({
      id: establishmentId,
      parcelId: parcel.id,
      name: def.name,
      category: def.category,
      exteriorPortalId,
      interiorReturnPortalId: interiorPortalId,
      interiorId,
      services: [service],
    });

    const connector = def.connector;
    if (connector.kind === "crossing") {
      const side = sideBetween(connector.points[0], connector.points[connector.points.length - 1]);
      addEdge(`crossing:${def.slug}`, "crossing", exteriorNodeId, connector.toNode, connector.points, {
        widthCm: 400, capacity: 12, crossesKind: connector.crossesKind, crossesId: connector.crossesId,
        pairedPortals: [
          { node: exteriorNodeId, side, socket: `crossing:${def.slug}:a` },
          { node: connector.toNode, side: oppositeSide(side), socket: `crossing:${def.slug}:b` },
        ],
      });
    } else {
      addEdge(`door:${def.slug}`, "door", exteriorNodeId, connector.toNode, connector.points, { widthCm: 300, capacity: 4 });
    }
    addEdge(`portal:${def.slug}`, "portal", exteriorNodeId, interiorNodeId, [[dx, dz], interiorPoint], { widthCm: 180, capacity: 2 });
    addEdge(`interior:${def.slug}`, "interior", interiorNodeId, stationNodeId, [interiorPoint, stationPoint], { widthCm: 220, capacity: 6 });
  }

  const seedText2 = seedText;
  const npcs = buildNpcs(seedValue, districtId, parcelBySlug, new Set(graph.nodes.keys()));
  const vehicles = buildVehicles(seedValue, districtId, parcels);
  const assets = ASSET_CATALOG.map((asset) => ({ ...asset }));
  const decorationList = normalizeDecorations(parcels, assets, decorations, seedValue);

  const plan = {
    version: SEOUL_DISTRICT_VERSION,
    accessGraphVersion: SEOUL_ACCESS_GRAPH_VERSION,
    districtId,
    seed: seedText2,
    seedValue,
    unit: "cm",
    axes: { x: "east", z: "south", north: "low-z" },
    bounds: [0, 0, SEOUL_DISTRICT_CM, SEOUL_DISTRICT_CM],
    cells,
    parcels,
    establishments,
    exteriorPortals,
    interiorPortals,
    interiors,
    stations,
    assets,
    decorations: decorationList,
    npcs,
    vehicles,
    graph: {
      version: SEOUL_ACCESS_GRAPH_VERSION,
      hubNodeId: "portal:central-tower-hub:exterior",
      nodes: [...graph.nodes.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
      edges: graph.edges.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    },
  };
  assertSeoulDistrict(plan);
  return plan;
}

function isIntegerPoint(point) {
  return Array.isArray(point) && point.length === 2 && point.every(Number.isInteger);
}

function isIntegerBounds(bounds) {
  return Array.isArray(bounds) && bounds.length === 4 && bounds.every(Number.isInteger)
    && bounds[2] > bounds[0] && bounds[3] > bounds[1];
}

function rectOverlap(a, b) {
  return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
}

function pointInside(point, bounds, strict = false) {
  const [x, z] = point;
  const [x0, z0, x1, z1] = bounds;
  return strict ? x > x0 && x < x1 && z > z0 && z < z1 : x >= x0 && x <= x1 && z >= z0 && z <= z1;
}

function pointInDistrict(point, bounds = [0, 0, SEOUL_DISTRICT_CM, SEOUL_DISTRICT_CM]) {
  return pointInside(point, bounds);
}

function lineBlocked(a, b, colliders) {
  // Test endpoints and midpoint; crossings and doors are axis-aligned segments.
  const samples = [a, b, [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]];
  return samples.some((point) => colliders.some((collider) => pointInside(point, collider.bounds, true)));
}

export function buildAccessibilityGraph(plan) {
  const nodes = new Map((plan?.graph?.nodes || []).map((entry) => [entry.id, entry]));
  const edgeById = new Map((plan?.graph?.edges || []).map((entry) => [entry.id, entry]));
  const edgesByNode = new Map();
  for (const entry of plan?.graph?.edges || []) {
    for (const end of [entry.from, entry.to]) {
      if (!edgesByNode.has(end)) edgesByNode.set(end, []);
      edgesByNode.get(end).push(entry);
    }
  }
  return { nodes, edgeById, edgesByNode };
}

export function reachableFrom(plan, startNodeId = plan?.graph?.hubNodeId, { kinds = SEOUL_PEDESTRIAN_EDGE_KINDS } = {}) {
  const allowed = new Set(kinds);
  const { nodes, edgesByNode } = buildAccessibilityGraph(plan);
  if (!nodes.has(startNodeId)) return new Set();
  const seen = new Set([startNodeId]);
  const queue = [startNodeId];
  while (queue.length) {
    const current = queue.shift();
    for (const entry of edgesByNode.get(current) || []) {
      if (!allowed.has(entry.kind)) continue;
      const next = entry.from === current ? entry.to : entry.from;
      if (!seen.has(next) && nodes.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

export function canReserveQueue(edgeDescriptor, occupancy = 0, count = 1) {
  const capacity = Number(edgeDescriptor?.queue?.capacity);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > MAX_QUEUE_CAPACITY) return false;
  if (!Number.isInteger(occupancy) || !Number.isInteger(count)) return false;
  return occupancy >= 0 && count > 0 && occupancy + count <= capacity;
}

export function validateSeoulDistrict(plan) {
  const errors = [];
  const fail = (code, detail) => errors.push(`${code}: ${detail}`);
  if (!plan || typeof plan !== "object") return { ok: false, errors: ["plan: not an object"] };
  if (plan.version !== SEOUL_DISTRICT_VERSION) fail("invalid-version", `expected ${SEOUL_DISTRICT_VERSION}`);
  if (!isIntegerBounds(plan.bounds) || plan.bounds.join(",") !== [0, 0, SEOUL_DISTRICT_CM, SEOUL_DISTRICT_CM].join(",")) {
    fail("bounds", "plan bounds must be integer 0..32000 cm");
  }
  if (!Number.isInteger(plan.seedValue)) fail("seed", "seedValue must be an integer");
  const districtId = plan.districtId;
  const ids = new Set();
  const unique = (id, where) => {
    if (typeof id !== "string" || !id) { fail("id", `${where} has no id`); return; }
    if (ids.has(id)) fail("duplicate-id", `${where} repeats ${id}`);
    ids.add(id);
  };

  const cells = Array.isArray(plan.cells) ? plan.cells : [];
  if (cells.length !== SEOUL_DISTRICT_GRID ** 2) fail("cell-coverage", `expected ${SEOUL_DISTRICT_GRID ** 2} cells`);
  const cellKeys = new Set();
  for (const cell of cells) {
    unique(cell.id, "cell");
    if (!Number.isInteger(cell.sx) || !Number.isInteger(cell.sz) || cell.sx < 0 || cell.sx >= SEOUL_DISTRICT_GRID || cell.sz < 0 || cell.sz >= SEOUL_DISTRICT_GRID) {
      fail("cell-coverage", `${cell.id} has out-of-range sector`);
    }
    const key = sectorKey(cell.sx, cell.sz);
    if (cell.key !== key || cellKeys.has(key)) fail("cell-coverage", `${cell.id} key mismatch ${cell.key}`);
    cellKeys.add(key);
    if (!isIntegerBounds(cell.bounds)) fail("non-integer-coordinate", `${cell.id} bounds`);
    if (Number.isInteger(plan.seedValue) && cell.hash !== hash2(plan.seedValue, cell.sx, cell.sz, SALT_CELL)) {
      fail("cell-hash", `${cell.id} hash mismatch`);
    }
    if (cell.id !== cellIdFor(districtId, cell.sx, cell.sz)) fail("hierarchy", `${cell.id} is not under ${districtId}`);
  }

  const parcels = Array.isArray(plan.parcels) ? plan.parcels : [];
  const parcelById = new Map();
  const colliders = [];
  for (const parcel of parcels) {
    unique(parcel.id, "parcel");
    parcelById.set(parcel.id, parcel);
    if (!isIntegerBounds(parcel.bounds)) fail("non-integer-coordinate", `${parcel.id} bounds`);
    if (!cellKeys.has(parcel.sectorKey || "")) fail("hierarchy", `${parcel.id} has no matching cell`);
    const cell = cells.find((entry) => entry.id === parcel.cellId);
    if (!cell) fail("hierarchy", `${parcel.id} cell missing`);
    else if (!isIntegerBounds(parcel.bounds) || parcel.bounds[0] < cell.bounds[0] || parcel.bounds[1] < cell.bounds[1]
      || parcel.bounds[2] > cell.bounds[2] || parcel.bounds[3] > cell.bounds[3]) {
      fail("parcel-cell", `${parcel.id} leaves its cell`);
    }
    if (parcel.collider !== null) {
      if (!isIntegerBounds(parcel.collider)) fail("non-integer-coordinate", `${parcel.id} collider`);
      else {
        colliders.push({ id: parcel.id, bounds: parcel.collider });
        if (parcel.collider[0] < parcel.bounds[0] || parcel.collider[1] < parcel.bounds[1]
          || parcel.collider[2] > parcel.bounds[2] || parcel.collider[3] > parcel.bounds[3]) {
          fail("collider-outside-parcel", `${parcel.id}`);
        }
      }
    }
    for (let i = 0; i < parcels.indexOf(parcel); i += 1) {
      if (isIntegerBounds(parcels[i].bounds) && isIntegerBounds(parcel.bounds) && rectOverlap(parcels[i].bounds, parcel.bounds)) {
        fail("parcel-overlap", `${parcels[i].id} overlaps ${parcel.id}`);
      }
    }
  }
  for (let i = 0; i < colliders.length; i += 1) {
    for (let j = 0; j < i; j += 1) {
      if (rectOverlap(colliders[i].bounds, colliders[j].bounds)) fail("collider-overlap", `${colliders[i].id} overlaps ${colliders[j].id}`);
    }
  }

  const assets = Array.isArray(plan.assets) ? plan.assets : [];
  const assetIds = new Set(assets.map((asset) => asset.id));
  for (const asset of assets) {
    unique(asset.id, "asset");
    if (asset.licence !== "CC0-1.0") fail("asset-licence", `${asset.id} licence ${asset.licence}`);
  }
  for (const parcel of parcels) {
    if (!assetIds.has(parcel.assetRef)) fail("asset-unknown", `${parcel.id} references ${parcel.assetRef}`);
  }

  const establishments = Array.isArray(plan.establishments) ? plan.establishments : [];
  const exteriorPortals = Array.isArray(plan.exteriorPortals) ? plan.exteriorPortals : [];
  const interiorPortals = Array.isArray(plan.interiorPortals) ? plan.interiorPortals : [];
  const stations = Array.isArray(plan.stations) ? plan.stations : [];
  const exteriorById = new Map(exteriorPortals.map((portal) => [portal.id, portal]));
  const interiorById = new Map(interiorPortals.map((portal) => [portal.id, portal]));
  const stationById = new Map(stations.map((station) => [station.id, station]));
  for (const portal of exteriorPortals) {
    unique(portal.id, "exteriorPortal");
    if (!isIntegerPoint(portal.point)) fail("non-integer-coordinate", `${portal.id} point`);
    if (!pointInDistrict(portal.point)) fail("bounds", `${portal.id} point outside district`);
    if (colliders.some((collider) => pointInside(portal.point, collider.bounds, true))) fail("portal-blocked", `${portal.id} inside a collider`);
    if (!interiorById.has(portal.pairedPortalId)) fail("portal-unpaired", `${portal.id} missing interior pair`);
    if (!(establishments || []).some((est) => est.id === portal.establishmentId)) fail("portal-unpaired", `${portal.id} has no establishment`);
  }
  for (const portal of interiorPortals) {
    unique(portal.id, "interiorPortal");
    if (!isIntegerPoint(portal.point)) fail("non-integer-coordinate", `${portal.id} point`);
    if (!exteriorById.has(portal.pairedPortalId)) fail("portal-unpaired", `${portal.id} missing exterior pair`);
    if (portal.returnsTo !== portal.pairedPortalId) fail("portal-unpaired", `${portal.id} does not return to its exterior door`);
    if (!isIntegerPoint(portal.returnPoint || portal.point)) fail("non-integer-coordinate", `${portal.id} return point`);
  }
  const graph = buildAccessibilityGraph(plan);
  const graphNodes = graph.nodes;
  const walkable = reachableFrom(plan, plan?.graph?.hubNodeId, { kinds: SEOUL_PEDESTRIAN_EDGE_KINDS });
  const establishmentCountByParcel = new Map();
  for (const est of establishments) {
    unique(est.id, "establishment");
    const parcel = parcelById.get(est.parcelId);
    if (!parcel) fail("establishment-parcel", `${est.id} has no parcel`);
    else if (!["establishment", "tower"].includes(parcel.kind)) fail("establishment-neutral", `${est.id} is on ${parcel.kind} parcel`);
    establishmentCountByParcel.set(est.parcelId, (establishmentCountByParcel.get(est.parcelId) || 0) + 1);
    const exterior = exteriorById.get(est.exteriorPortalId);
    const interior = interiorById.get(est.interiorReturnPortalId);
    if (!exterior || exterior.establishmentId !== est.id) fail("portal-unpaired", `${est.id} exterior door missing`);
    if (!interior || interior.establishmentId !== est.id || interior.returnsTo !== est.exteriorPortalId) fail("portal-unpaired", `${est.id} return portal missing`);
    if (exterior && !walkable.has(exterior.graphNodeId)) fail("establishment-route-missing", `${est.id} exterior door not reachable from hub`);
    if (interior && !walkable.has(interior.graphNodeId)) fail("establishment-route-missing", `${est.id} interior portal not reachable from hub`);
    if (!Array.isArray(est.services) || est.services.length === 0) fail("establishment-no-station", `${est.id} has no service`);
    for (const service of est.services || []) {
      const station = stationById.get(service.stationId);
      if (!station || station.establishmentId !== est.id) { fail("establishment-no-station", `${est.id} station missing`); continue; }
      if (service.action !== station.action || !service.schema || !service.schema.verb
        || !Array.isArray(service.schema.inputs) || !Array.isArray(service.schema.outputs)) {
        fail("establishment-schema", `${est.id} service schema invalid`);
      }
      if (!isIntegerPoint(station.point)) fail("non-integer-coordinate", `${station.id} point`);
      if (!walkable.has(station.graphNodeId)) fail("establishment-route-missing", `${station.id} not reachable from hub`);
      if (parcel && !pointInside(station.point, parcel.bounds)) fail("station-outside-parcel", `${station.id}`);
    }
  }
  for (const [parcelId, count] of establishmentCountByParcel) {
    if (count > 1) fail("duplicate-establishment", `${parcelId} has ${count} establishments`);
  }
  for (const parcel of parcels) {
    if (["neutral", "stream", "hill"].includes(parcel.kind)) {
      if (establishments.some((est) => est.parcelId === parcel.id)) fail("establishment-neutral", `${parcel.id} must stay unadvertised`);
      if (parcel.name) fail("establishment-neutral", `${parcel.id} carries a name`);
    }
  }
  for (const station of stations) {
    unique(station.id, "station");
    if (!station.schema || typeof station.schema.verb !== "string") fail("establishment-schema", `${station.id} schema`);
  }

  const decorations = Array.isArray(plan.decorations) ? plan.decorations : [];
  const decorationIds = new Set();
  let previousDecorationId = "";
  for (const decoration of decorations) {
    unique(decoration.id, "decoration");
    if (decorationIds.has(decoration.id)) fail("duplicate-id", decoration.id);
    decorationIds.add(decoration.id);
    if (previousDecorationId && decoration.id < previousDecorationId) fail("decoration-unsorted", decoration.id);
    previousDecorationId = decoration.id;
    if (!parcelById.has(decoration.targetId)) fail("decoration-target", decoration.id);
    if (!assets.some((asset) => asset.id === decoration.assetRef && asset.kind === "decor")) fail("asset-unknown", decoration.id);
    if (!isIntegerPoint(decoration.offset)) fail("non-integer-coordinate", `${decoration.id} offset`);
  }

  const graphNodesList = Array.isArray(plan?.graph?.nodes) ? plan.graph.nodes : [];
  const edges = Array.isArray(plan?.graph?.edges) ? plan.graph.edges : [];
  if (plan?.graph?.version !== SEOUL_ACCESS_GRAPH_VERSION) fail("invalid-version", "graph version");
  if (!graphNodes.has(plan?.graph?.hubNodeId)) fail("graph-hub", "hub node missing");
  for (const graphNode of graphNodesList) {
    unique(graphNode.id, "graph-node");
    if (!isIntegerPoint(graphNode.point)) fail("non-integer-coordinate", `${graphNode.id} point`);
    if (!pointInDistrict(graphNode.point)) fail("bounds", `${graphNode.id} outside district`);
  }
  for (const entry of edges) {
    unique(entry.id, "graph-edge");
    if (!graphNodes.has(entry.from) || !graphNodes.has(entry.to)) fail("graph-edge", `${entry.id} endpoint missing`);
    if (!Array.isArray(entry.points) || entry.points.length < 2 || entry.points.some((point) => !isIntegerPoint(point))) {
      fail("non-integer-coordinate", `${entry.id} points`);
    } else if (entry.points.some((point) => !pointInDistrict(point))) {
      fail("bounds", `${entry.id} points outside district`);
    }
    if (!Array.isArray(entry.sockets) || entry.sockets.length !== 2) {
      fail("socket-asymmetry", `${entry.id} needs two sockets`);
    } else {
      const [a, b] = entry.sockets;
      if (a.node !== entry.from || b.node !== entry.to || a.id !== `${entry.id}:a` || b.id !== `${entry.id}:b`
        || a.opposite !== b.id || b.opposite !== a.id || a.side !== oppositeSide(b.side)) {
        fail("socket-asymmetry", `${entry.id} sockets are not symmetric`);
      }
    }
    const capacity = entry.queue?.capacity;
    if (entry.queue?.mode !== "bounded-fifo" || entry.queue?.collision !== "exclusive"
      || !Number.isInteger(capacity) || capacity < 1 || capacity > MAX_QUEUE_CAPACITY) {
      fail("queue-limit", `${entry.id} queue is not bounded`);
    }
    if (entry.kind === "crossing") {
      if (!entry.crossesKind || !entry.crossesId) fail("crossing-target", `${entry.id} crosses nothing`);
      if (entry.crossesKind === "lane" && !edges.some((other) => other.id === entry.crossesId && other.kind === "vehicle-lane")) {
        fail("crossing-target", `${entry.id} lane ${entry.crossesId} missing`);
      }
      if (entry.crossesKind === "stream" && !parcels.some((parcel) => parcel.zone === "northern-stream")) {
        fail("crossing-target", `${entry.id} stream missing`);
      }
      if (!Array.isArray(entry.pairedPortals) || entry.pairedPortals.length !== 2
        || entry.pairedPortals[0].node !== entry.from || entry.pairedPortals[1].node !== entry.to
        || entry.pairedPortals[0].socket !== `${entry.id}:a` || entry.pairedPortals[1].socket !== `${entry.id}:b`
        || entry.pairedPortals[0].side !== oppositeSide(entry.pairedPortals[1].side)) {
        fail("crossing-portals", `${entry.id} paired portals invalid`);
      }
      if (Array.isArray(entry.points) && entry.points.length >= 2) {
        for (let i = 1; i < entry.points.length; i += 1) {
          if (lineBlocked(entry.points[i - 1], entry.points[i], colliders)) {
            fail("blocked-exit", `${entry.id} crosses a solid collider`);
          }
        }
      }
    }
  }

  const npcs = Array.isArray(plan.npcs) ? plan.npcs : [];
  for (const npc of npcs) {
    unique(npc.id, "npc");
    for (const shift of npc.schedule || []) {
      if (!graphNodes.has(shift.nodeId)) fail("npc-route", `${npc.id} waypoint ${shift.nodeId} missing`);
      if (!Number.isInteger(shift.startTick) || !Number.isInteger(shift.endTick)
        || shift.startTick < 0 || shift.endTick > SEOUL_DAY_TICKS || shift.startTick >= shift.endTick) {
        fail("npc-schedule", `${npc.id} shift bounds`);
      }
    }
  }
  const vehicles = Array.isArray(plan.vehicles) ? plan.vehicles : [];
  for (const vehicle of vehicles) {
    unique(vehicle.id, "vehicle");
    if (vehicle.kind === "loop") {
      if (!Array.isArray(vehicle.laneIds) || vehicle.laneIds.some((id) => !edges.some((entry) => entry.id === id && entry.kind === "vehicle-lane"))) {
        fail("vehicle-route", `${vehicle.id} lane missing`);
      }
    } else if (vehicle.kind === "parked") {
      if (!parcelById.has(vehicle.parcelId) || !isIntegerPoint(vehicle.point) || !pointInDistrict(vehicle.point)) fail("vehicle-route", `${vehicle.id} parked point`);
    } else fail("vehicle-route", `${vehicle.id} kind`);
  }
  return { ok: errors.length === 0, errors };
}

export function assertSeoulDistrict(plan) {
  const result = validateSeoulDistrict(plan);
  if (!result.ok) throw new Error(`seoul-district invalid plan: ${result.errors.join("; ")}`);
  return plan;
}

export function serializeSeoulDistrict(plan) {
  return JSON.stringify(plan);
}

function escapeXml(value) {
  return String(value).replace(/[<>&"']/g, (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "\"": "&quot;", "'": "&apos;" }[char]));
}

export function renderSeoulDistrictSvg(plan, { size = 800 } = {}) {
  const esc = escapeXml;
  const [minX, minZ, maxX, maxZ] = plan.bounds;
  const viewW = maxX - minX;
  const viewH = maxZ - minZ;
  const lines = [];
  const push = (line) => lines.push(line);
  push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewW} ${viewH} ${viewW} ${viewH}" width="${size}" height="${size}" role="img" aria-label="${esc(plan.districtId)}">`);
  push(`  <title>${esc(plan.districtId)} — generated diagnostic map from the district graph</title>`);
  push("  <rect x=\"0\" y=\"0\" width=\"32000\" height=\"32000\" fill=\"#0d1016\"/>");
  for (const cell of plan.cells) {
    const [x0, z0, x1, z1] = cell.bounds;
    push(`  <rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" fill="none" stroke="#202733" stroke-width="60"/>`);
    push(`  <text x="${x0 + 250}" y="${z0 + 750}" fill="#4f5d72" font-family="monospace" font-size="650">${esc(cell.key)}</text>`);
  }
  const parcelFill = { stream: "#274b63", hill: "#3f5b3f", neutral: "#2a3040", tower: "#c18b37", establishment: "#b55f3d" };
  for (const parcel of plan.parcels) {
    const [x0, z0, x1, z1] = parcel.bounds;
    push(`  <rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" fill="${parcelFill[parcel.kind] || "#333"}" fill-opacity="0.72" stroke="#d8d2c4" stroke-width="120"/>`);
    const est = plan.establishments.find((entry) => entry.parcelId === parcel.id);
    push(`  <text x="${x0 + (x1 - x0) / 2}" y="${z0 + (z1 - z0) / 2}" text-anchor="middle" fill="#f4efe2" font-family="monospace" font-size="700">${esc(est ? est.name : parcel.slug)}</text>`);
  }
  const edgeStyle = {
    "vehicle-lane": ["#8f7550", 420],
    sidewalk: ["#a9b6c6", 170],
    crossing: ["#e6c35c", 230],
    door: ["#7fd69a", 190],
    portal: ["#6fa8dc", 160],
    interior: ["#6fa8dc", 150],
  };
  for (const entry of plan.graph.edges) {
    const [colour, width] = edgeStyle[entry.kind] || ["#888", 150];
    const points = entry.points.map((point) => `${point[0]},${point[1]}`).join(" ");
    push(`  <polyline points="${points}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-opacity="0.9"${entry.oneWay ? " stroke-dasharray=\"700 250\"" : ""}/>`);
  }
  for (const portal of plan.exteriorPortals) {
    push(`  <circle cx="${portal.point[0]}" cy="${portal.point[1]}" r="230" fill="#7fd69a" stroke="#0d1016" stroke-width="80"/>`);
  }
  for (const station of plan.stations) {
    push(`  <rect x="${station.point[0] - 160}" y="${station.point[1] - 160}" width="320" height="320" fill="#f1d48a" stroke="#0d1016" stroke-width="70"/>`);
  }
  push(`  <text x="500" y="31400" fill="#c8d2e0" font-family="monospace" font-size="620">${esc(plan.districtId)} · ${esc(plan.seed)} · cells ${plan.cells.length} · parcels ${plan.parcels.length} · edges ${plan.graph.edges.length}</text>`);
  push("</svg>");
  return lines.join("\n") + "\n";
}
