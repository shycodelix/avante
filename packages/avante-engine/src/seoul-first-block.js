/* ---------------------------------------------------------------------------
   Avante Engine — R-465: the penthouse lift, the tower lobby and the first
   walkable block, as one deterministic space over the R-479 district plan.

   Lobby and street share the district's own coordinates, so the lobby door is a
   real doorway. The lift is the only transition: it takes the host's penthouse
   anchor, holds it untouched and hands the same values back.

   Metres and radians, x east and z south. No renderer, clock or random stream.
   The host passes in its 60 Hz room step, as it does for the rain block.
   Only the tower is open. Shops, people and traffic belong to R-466 and R-480.
   --------------------------------------------------------------------------- */

import { SEOUL_PEDESTRIAN_EDGE_KINDS, buildSeoulDistrict, validateSeoulDistrict } from "./seoul-district.js";

export const FIRST_BLOCK_VERSION = "seoul-first-block-v1";
const HUB = "central-tower-hub";
const RADIUS = 0.28;
/** The room step pushes a walker out through the nearest face, so a thin solid can be crossed. */
const THICK = 0.6;
/** Wider than the walker: no exposed face is ever shared by two boxes. */
const NOTCH = 0.3;
const REACH = 1.4, NEAR_DOOR = 3.2;
const RIDE_TICKS = 150, LIFT_DOOR_TICKS = 30, STREET_DOOR_TICKS = 24, PASSABLE = 0.9;
const PHASES = ["riding", "opening", "open", "closing"];

const metres = (point) => point.map((n) => n / 100);
const within = ([x0, z0, x1, z1], x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
const finite = (...values) => values.every((n) => typeof n === "number" && Number.isFinite(n));

function innerRing(plan) {
  const next = new Map(), at = new Map(plan.graph.nodes.map((n) => [n.id, n]));
  for (const e of plan.graph.edges) if (e.id.startsWith("sidewalk:inner-")) next.set(e.from, e.to);
  const ring = [];
  for (let id = "sidewalk:inner-s"; next.has(id) && !ring.some((n) => n.id === id); id = next.get(id)) ring.push(at.get(id));
  return ring;
}

/** Pure layout: solids, doors, route and what fronts the street. Same plan, same bytes. */
export function planFirstBlock(plan) {
  const hub = plan.establishments.find((e) => e.id.endsWith(`establishment:${HUB}`));
  const parcel = plan.parcels.find((p) => p.id === hub.parcelId);
  const exterior = plan.exteriorPortals.find((p) => p.id === hub.exteriorPortalId);
  const interior = plan.interiorPortals.find((p) => p.id === hub.interiorReturnPortalId);
  if (exterior.facing !== "south") throw new Error("seoul-first-block: the lobby needs a south-facing tower door");
  const node = (id) => metres(plan.graph.nodes.find((n) => n.id === id).point);
  const [tx0, tz0, tx1, tz1] = metres(parcel.bounds), [doorX, doorZ] = metres(exterior.point);
  const [stationX, stationZ] = node(`station:${HUB}:wayfinding`);

  // The street runs from the sidewalk ring out to whatever fronts it.
  const ring = innerRing(plan), xs = ring.map((n) => n.point[0]), zs = ring.map((n) => n.point[1]);
  const [rx0, rx1, rz0, rz1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const others = plan.parcels.filter((p) => p.id !== parcel.id);
  const acrossX = others.filter(({ bounds: b }) => b[0] < rx1 && b[2] > rx0), acrossZ = others.filter(({ bounds: b }) => b[1] < rz1 && b[3] > rz0);
  const region = metres([
    Math.max(...acrossZ.map((p) => p.bounds[2]).filter((n) => n <= rx0)), Math.max(...acrossX.map((p) => p.bounds[3]).filter((n) => n <= rz0)),
    Math.min(...acrossZ.map((p) => p.bounds[0]).filter((n) => n >= rx1)), Math.min(...acrossX.map((p) => p.bounds[1]).filter((n) => n >= rz1)),
  ]);
  const [x0, z0, x1, z1] = region;

  const lobby = [doorX - 7, doorZ - 12, doorX + 7, doorZ - 1];
  const doorway = [doorX - 1.2, doorZ - 1, doorX + 1.2, doorZ];
  const mouth = [doorX - 0.8, lobby[1] - 1, doorX + 0.8, lobby[1]];
  const cab = [doorX - 1.2, mouth[1] - 2.4, doorX + 1.2, mouth[1]];
  const solid = (id, bounds, height = 3) => ({ id, bounds, height });
  const solids = [
    solid("edge-west", [x0 - 2, z0 - 2, x0, z1 + 2]), solid("edge-east", [x1, z0 - 2, x1 + 2, z1 + 2]),
    solid("edge-north", [x0 - 2, z0 - 2, x1 + 2, z0]), solid("edge-south", [x0 - 2, z1, x1 + 2, z1 + 2]),
    solid("tower-west", [tx0, tz0 + NOTCH, tx0 + 2, tz1 - NOTCH]), solid("tower-east", [tx1 - 2, tz0 + NOTCH, tx1, tz1 - NOTCH]),
    solid("tower-north", [tx0 + NOTCH, tz0, tx1 - NOTCH, tz0 + 2]),
    solid("front-west", [tx0 + NOTCH, doorway[1], doorway[0], doorZ]), solid("front-east", [doorway[2], doorway[1], tx1 - NOTCH, doorZ]),
    // Inner walls run on behind one another, so their ends are never exposed.
    solid("lobby-west", [lobby[0] - 3, cab[1] - 2, lobby[0], lobby[3] + 0.5]), solid("lobby-east", [lobby[2], cab[1] - 2, lobby[2] + 3, lobby[3] + 0.5]),
    solid("lobby-back-west", [lobby[0] - 3, mouth[1], mouth[0], mouth[3]]), solid("lobby-back-east", [mouth[2], mouth[1], lobby[2] + 3, mouth[3]]),
    solid("cab-west", [lobby[0] - 3, cab[1] - 2, cab[0], cab[3] + 0.5]), solid("cab-east", [cab[2], cab[1] - 2, lobby[2] + 3, cab[3] + 0.5]),
    solid("cab-back", [lobby[0] - 3, cab[1] - 2, lobby[2] + 3, cab[1]]),
    solid("reception", [doorX - 5.8, stationZ - 2, doorX - 2.8, stationZ - 1], 1.1),
    solid("wayfinder", [stationX + 1, stationZ - 0.4, stationX + 1.8, stationZ + 0.4], 1.5),
    solid("bench", [doorX + 4, stationZ + 2, doorX + 6.2, stationZ + 3], 0.5),
  ];

  const frontage = [];
  for (const [side, from, to, along, edge, facing] of [["north", x0, x1, 0, z0, 3], ["south", x0, x1, 0, z1, 1], ["west", z0, z1, 1, x0, 2], ["east", z0, z1, 1, x1, 0]]) {
    let at = from;
    const barrier = (end) => { if (end > at) frontage.push({ side, kind: "barrier", from: at, to: end, parcelId: null }); at = end; };
    const spans = others.map((p) => ({ id: p.id, b: metres(p.bounds) })).filter(({ b }) => b[facing] === edge && b[along + 2] > from && b[along] < to).sort((a, b) => a.b[along] - b.b[along]);
    for (const { id, b } of spans) {
      barrier(Math.max(from, b[along]));
      const end = Math.min(to, b[along + 2]);
      // Scenery until its own service passes enter, use and return (R-466).
      frontage.push({ side, kind: "parcel", from: at, to: end, parcelId: id, playable: false });
      at = end;
    }
    barrier(to);
  }

  const kerb = metres(plan.graph.edges.find((e) => e.id === `crossing:${HUB}`).points.at(-1));
  return {
    version: FIRST_BLOCK_VERSION, districtId: plan.districtId, seedValue: plan.seedValue, region,
    tower: [tx0, tz0, tx1, tz1], lobby, solids,
    cab: { bounds: cab, x: doorX, z: (cab[1] + cab[3]) / 2 },
    doors: { lift: mouth, street: doorway },
    threshold: { exterior: { id: exterior.id, x: doorX, z: doorZ }, interior: { id: interior.id, x: interior.point[0] / 100, z: interior.point[1] / 100 }, returnsTo: interior.returnsTo },
    station: { id: hub.services[0].stationId, x: stationX, z: stationZ },
    route: [[doorX, (cab[1] + cab[3]) / 2], metres(interior.point), [doorX, doorZ], kerb],
    loop: [...ring.slice(1), ring[0]].map((n) => metres(n.point)),
    destinations: ring.map((n) => n.id), open: [hub.id], frontage,
  };
}

/** Is a walker's centre in open space here: on the street, in the lobby, a doorway or the lift? */
export function canStand(layout, x, z) {
  if (!finite(x, z) || !within(layout.region, x, z)) return false;
  const { tower, lobby, cab, doors } = layout;
  if (within(tower, x, z) && ![lobby, cab.bounds, doors.lift, doors.street].some((area) => within(area, x, z))) {
    // The notched corners belong to the street.
    const cornerX = x < tower[0] + NOTCH || x > tower[2] - NOTCH, cornerZ = z < tower[1] + NOTCH || z > tower[3] - NOTCH;
    if (!cornerX || !cornerZ) return false;
  }
  return !layout.solids.some(({ bounds: b }) => x > b[0] && x < b[2] && z > b[1] && z < b[3]);
}

export function validateFirstBlock(layout) {
  const errors = [];
  if (layout?.version !== FIRST_BLOCK_VERSION) return ["invalid-version: not a first block"];
  const { threshold, solids, region } = layout;
  if (threshold.returnsTo !== threshold.exterior.id) errors.push("portal-unpaired: the lobby does not return to its own door");
  for (const { id, bounds: b } of solids) if (!(Math.min(b[2] - b[0], b[3] - b[1]) >= THICK)) errors.push(`thin-solid: ${id}`);
  let [px, pz] = layout.route[0];
  for (const [x, z] of [...layout.route, ...layout.loop]) {
    const parts = Math.max(1, Math.ceil(Math.hypot(x - px, z - pz) / 0.05));
    for (let i = 0; i <= parts; i += 1) {
      const ax = px + (x - px) * i / parts, az = pz + (z - pz) * i / parts;
      const hit = solids.find(({ bounds: b }) => Math.hypot(ax - Math.min(b[2], Math.max(b[0], ax)), az - Math.min(b[3], Math.max(b[1], az))) < RADIUS);
      if (hit || !within(region, ax, az)) { errors.push(`route-blocked: ${hit?.id || "edge"} at ${ax.toFixed(2)}, ${az.toFixed(2)}`); break; }
    }
    [px, pz] = [x, z];
  }
  return errors;
}

/** Shortest way on foot from the lobby station, or null for anywhere this block cannot reach. */
export function directions(plan, layout, to) {
  if (!layout.destinations.includes(to)) return null;
  const from = `station:${HUB}:wayfinding`, best = new Map([[from, 0]]), back = new Map(), open = new Set([from]);
  const edges = plan.graph.edges.filter((e) => SEOUL_PEDESTRIAN_EDGE_KINDS.includes(e.kind));
  while (open.size) {
    // Ties break on the ID, so the answer never depends on edge order.
    const here = [...open].sort((a, b) => best.get(a) - best.get(b) || (a < b ? -1 : 1))[0];
    if (here === to) break;
    open.delete(here);
    for (const e of edges) {
      const there = e.from === here ? e.to : e.to === here && !e.oneWay ? e.from : null;
      if (!there) continue;
      let length = 0;
      for (let i = 1; i < e.points.length; i += 1) length += Math.hypot(e.points[i][0] - e.points[i - 1][0], e.points[i][1] - e.points[i - 1][1]) / 100;
      const total = best.get(here) + length;
      if (total < (best.get(there) ?? Infinity)) { best.set(there, total); back.set(there, here); open.add(there); }
    }
  }
  if (!best.has(to)) return null;
  const nodes = [to];
  while (nodes[0] !== from) nodes.unshift(back.get(nodes[0]));
  return { to, nodes, metres: Math.round(best.get(to)) };
}

/** Bind the block to the host's 60 Hz room step. */
export function createFirstBlock({ ROOM_STEP, box, createRoom, stepRoom }, { seed = 0, layout: given } = {}) {
  if (ROOM_STEP !== 1 / 60) throw new Error("seoul-first-block: needs the 60 Hz room step");
  const plan = buildSeoulDistrict(seed), layout = given || planFirstBlock(plan);
  const ready = validateSeoulDistrict(plan).ok && validateFirstBlock(layout).length === 0;
  const { cab, doors, station } = layout;
  const wall = ([x0, z0, x1, z1], height, id) => box([x0, 0, z0], [x1, height, z1], id);
  const liftDoor = wall(doors.lift, 3, "lift-door"), streetDoor = wall(doors.street, 3, "street-door");
  const room = createRoom({ boxes: [...layout.solids.map((s) => wall(s.bounds, s.height, s.id)), liftDoor, streetDoor] });
  const state = { place: "home", anchor: null, lift: { phase: "riding", to: "lobby", wait: 0, door: 0 }, street: 0, guide: 0, hint: null };
  const inCab = (p = room.player) => within(cab.bounds, p.x, p.z) && p.z <= cab.bounds[3] - RADIUS + 1e-9;

  const setDoors = () => {
    // The lift stays shut while riding or still opening. The street door opens before a runner reaches it.
    liftDoor.solid = state.lift.phase === "riding" || state.lift.phase === "opening";
    streetDoor.solid = state.street < PASSABLE;
  };
  setDoors();

  function available() {
    if (state.place !== "city" || state.lift.phase !== "open") return [];
    const p = room.player;
    if (inCab()) return ["ride-home"];
    return Math.hypot(p.x - station.x, p.z - station.z) < REACH ? ["ask-way"] : [];
  }

  /** Leave the penthouse. False, with nothing changed, unless the whole way out and back is sound. */
  function depart(anchor) {
    if (!ready || state.place !== "home" || !anchor || !finite(anchor.x, anchor.z, anchor.yaw, anchor.pitch)) return false;
    state.anchor = structuredClone(anchor);
    Object.assign(state, { place: "city", lift: { phase: "riding", to: "lobby", wait: RIDE_TICKS, door: 0 }, street: 0, guide: 0, hint: null });
    Object.assign(room.player, { x: cab.x, y: 0, z: cab.z, yaw: Math.PI, pitch: 0 });
    setDoors();
    return true;
  }

  function moveLift() {
    const { lift } = state;
    if (lift.phase === "riding") {
      if (lift.wait > 0) lift.wait -= 1;
      if (lift.wait > 0) return null;
      if (lift.to === "home") {
        const { anchor } = state;
        Object.assign(state, { place: "home", anchor: null });
        return anchor;
      }
      lift.phase = "opening";
    } else if (lift.phase === "opening") {
      lift.door = Math.min(1, lift.door + 1 / LIFT_DOOR_TICKS);
      if (lift.door === 1) lift.phase = "open";
    } else if (lift.phase === "closing") {
      // Anyone back in the doorway reopens it.
      if (!inCab()) lift.phase = "opening";
      else {
        lift.door = Math.max(0, lift.door - 1 / LIFT_DOOR_TICKS);
        if (lift.door === 0) Object.assign(lift, { phase: "riding", to: "home", wait: RIDE_TICKS });
      }
    }
    return null;
  }

  /** One 60 Hz tick. `arrived` carries the untouched penthouse anchor on the tick the lift gets home. */
  function step({ forward = 0, right = 0, turn = 0, look = 0, run = false, action } = {}) {
    if (state.place !== "city") return { accepted: false, arrived: null };
    const arrived = moveLift();
    if (arrived) return { accepted: false, arrived };
    const p = room.player, [dx0, dz0, dx1, dz1] = doors.street;
    const near = Math.hypot(p.x - (dx0 + dx1) / 2, p.z - (dz0 + dz1) / 2) < NEAR_DOOR;
    state.street = Math.min(1, Math.max(0, state.street + (near ? 1 : -1) / STREET_DOOR_TICKS));
    setDoors();
    const scale = 1 / Math.max(1, Math.hypot(forward, right));
    stepRoom(room, { move: { x: right * scale, z: forward * scale }, turn, look, run }, ROOM_STEP);
    if (!available().includes(action)) return { accepted: false, arrived: null };
    if (action === "ride-home") state.lift.phase = "closing";
    else {
      state.hint = directions(plan, layout, layout.destinations[state.guide % layout.destinations.length]);
      state.guide += 1;
    }
    return { accepted: true, arrived: null };
  }

  function snapshot() {
    const { x, z, yaw, pitch } = room.player, { place, anchor, lift, street, guide } = state;
    return structuredClone({ version: FIRST_BLOCK_VERSION, districtId: layout.districtId, steps: room.steps, elapsed: room.elapsed, player: { x, z, yaw, pitch }, place, anchor, lift, street, guide });
  }

  /** Load a snapshot of this same world. False, with nothing changed, for anything else. */
  function restore(saved) {
    if (!ready || saved?.version !== FIRST_BLOCK_VERSION || saved.districtId !== layout.districtId) return false;
    const { player: p, lift, street, guide, place, anchor, steps, elapsed } = saved, whole = (n) => Number.isInteger(n) && n >= 0;
    if (!p || !lift || !finite(p.x, p.z, p.yaw, p.pitch, street, elapsed, lift.door) || !whole(steps) || !whole(guide) || !whole(lift.wait)) return false;
    if (street < 0 || street > 1 || lift.door < 0 || lift.door > 1 || lift.wait > RIDE_TICKS || !PHASES.includes(lift.phase) || !["lobby", "home"].includes(lift.to)) return false;
    if (place === "city") {
      if (!anchor || !finite(anchor.x, anchor.z, anchor.yaw, anchor.pitch) || !canStand(layout, p.x, p.z)) return false;
      if (lift.phase === "riding" && !inCab(p)) return false;
      if (street < PASSABLE && within(doors.street, p.x, p.z)) return false;
    } else if (place !== "home" || anchor !== null) return false;
    Object.assign(room.player, { x: p.x, y: 0, z: p.z, yaw: p.yaw, pitch: p.pitch });
    Object.assign(room, { steps, elapsed });
    Object.assign(state, structuredClone({ place, anchor, lift: { phase: lift.phase, to: lift.to, wait: lift.wait, door: lift.door }, street, guide }));
    state.hint = guide ? directions(plan, layout, layout.destinations[(guide - 1) % layout.destinations.length]) : null;
    setDoors();
    return true;
  }

  return { plan, layout, room, state, ready, available, depart, step, snapshot, restore };
}
