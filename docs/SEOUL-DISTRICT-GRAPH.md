# Seoul district graph contract — R-479

Version: `seoul-district-v1`; graph: `seoul-access-graph-v1`.
Module: `packages/avante-engine/src/seoul-district.js`.
Generator: `node scripts/seoul-district-map.mjs 20261225` writes
`docs/seoul-district-map.json` and `docs/seoul-district-map.svg` from the same
`buildSeoulDistrict()` plan.

This is a pure descriptor contract. It does not render, simulate gameplay or
claim true NPC motion, real-time performance or a speed target. R-465 consumes
the plan and verifies the first playable block before expansion. R-480 consumes
the accessibility graph for pedestrian/traffic routines.

## Coordinates and hierarchy

- Integer centimetres everywhere; x runs east and z runs south on a
  32000 × 32000 cm fictional district (320 m, not a real map replica).
- `cells`: 5 × 5 grid on the existing 64 m procgen sector size
  (`SECTOR_M = 64`). Each cell has `key = sectorKey(sx, sz)`, `hash =
  hash2(seedValue, sx, sz, 0x5e01)` and bounds in cm.
- Stable hierarchical IDs: `district:seoul-district-v1:<seedHash>` → `/cell:<sx>,<sz>`
  → `/parcel:<slug>` → `/establishment:<slug>` → `/exteriorPortal:door`,
  `/interiorPortal:return`, `/station:<action>`; NPCs and vehicles hang off the
  district ID (`/npc:<role>-<nn>`, `/vehicle:<kind>-<nn>`).
- Every random value comes from an ID+field substream
  (`hash2(seed, textWord(id), textWord(field), turn)`). Decoration order or
  values cannot move roads, parcel IDs, assets, NPC schedules or vehicles.
- Existing `kanda-seed-v1` (`kanda-seeds.js`) is preserved unchanged.

## Reserved skeleton (present for every seed)

- Central tower parcel `tower` with hub establishment `central-tower-hub`.
- Two walkable loops: inner sidewalk ring around the tower and outer
  sidewalk ring around the district, plus inner and outer one-way vehicle lane
  rings kept separate from pedestrians.
- Northern stream band (`stream-0`..`stream-4`) with three stream crossings.
- Southern hill parcel `south-hill`.
- West market parcels (`west-north`, `west-mid`, `west-south`) and east
  print/repair parcels (`east-north`, `east-mid`, `east-south`).
- Neutral blocks (`north-block`, `east-south`, stream and hill) have no name,
  no establishment and no enterable door. Only the six designated
  establishments have doors, routes, return portals and service schemas.

## Accessibility graph

`plan.graph` has `nodes` and `edges`, sorted by ID, with
`hubNodeId = "portal:central-tower-hub:exterior"`.

Node kinds: `sidewalk`, `vehicle-lane`, `portal`, `interior-portal`,
`station`. Edge kinds: `sidewalk`, `door`, `crossing`, `portal`, `interior`,
`vehicle-lane`.

- Pedestrian traversal uses `sidewalk`, `door`, `crossing`, `portal`,
  `interior` (`SEOUL_PEDESTRIAN_EDGE_KINDS`); `vehicle-lane` edges are excluded.
  `reachableFrom(plan, startNodeId, { kinds })` is the shared BFS helper.
- Outer and inner vehicle lane rings are four `vehicle-lane` edges each,
  `oneWay: true`; their lane nodes are never in the pedestrian reachable set.
- Every edge has two symmetric sockets (`<edge>:a` / `<edge>:b`, opposite node and
  opposite side, mutual `opposite` links). Crossings additionally carry two
  `pairedPortals` matching those sockets and name the `crossesKind`/`crossesId`
  (lane edge or northern stream).
- Building doors are paired: `exteriorPortal.pairedPortalId` ↔
  `interiorPortal.pairedPortalId`, and `interiorPortal.returnsTo` names the
  exterior door. `establishment.interiorReturnPortalId` names that portal.
- Each edge has a bounded collision-safe queue:
  `queue = { mode: "bounded-fifo", collision: "exclusive", capacity }`, with
  integer capacity 1..64. `canReserveQueue(edge, occupancy, count)` rejects
  overflow, negative occupancy, non-positive count and invalid capacity.
- `validateSeoulDistrict(plan)` returns `{ ok, errors }`; `assertSeoulDistrict`
  throws with the first named codes. Error codes include `invalid-version`,
  `non-integer-coordinate`, `duplicate-id`, `cell-coverage`, `cell-hash`,
  `hierarchy`, `parcel-cell`, `parcel-overlap`, `collider-overlap`,
  `portal-blocked`, `portal-unpaired`, `blocked-exit`, `crossing-target`,
  `crossing-portals`, `socket-asymmetry`, `queue-limit`, `asset-unknown`,
  `establishment-neutral`, `establishment-route-missing`,
  `establishment-no-station`, `establishment-schema`, `npc-route`,
  `npc-schedule`, `vehicle-route`, `decoration-unsorted`, `decoration-target`.

## R-480 consumption contract

R-480 may use `plan.graph` and `buildAccessibilityGraph(plan)` for queues and
adjacency. It must use stable entity IDs, respect the lane/sidewalk separation,
cross only at `crossing` edges, keep pedestrian and traffic queues within their
bounded capacities, consume `interiorPortal.returnsTo` for exit/return, and
treat NPC/vehicle schedules as descriptors until an actual fixed-tick simulation
with playable verified services exists. It must not claim frame/memory/speed
numbers without matched tests.

## Verification

`node --test scripts/test-seoul-district.mjs` runs seeded multi-process replay,
BFS reachability, non-overlap/collider/exit checks, paired entrances/crossings,
queue bounds, decoration-order independence, invalid-plan counterexamples,
kanda-seed-v1 preservation and committed map recomputation. No speed target.
