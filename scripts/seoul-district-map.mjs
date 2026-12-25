#!/usr/bin/env node
/* Write the deterministic JSON plan and generated diagnostic SVG for R-479.
   Both files come from buildSeoulDistrict(seed), so the map is never a
   separate hand-drawn truth. Usage: node scripts/seoul-district-map.mjs [seed] */
import { mkdirSync, writeFileSync } from "node:fs";
import { buildSeoulDistrict, renderSeoulDistrictSvg, serializeSeoulDistrict } from "../packages/avante-engine/src/seoul-district.js";

const seed = process.argv[2] || "20261225";
const plan = buildSeoulDistrict(seed);
mkdirSync("docs", { recursive: true });
writeFileSync("docs/seoul-district-map.json", JSON.stringify(plan, null, 2) + "\n");
writeFileSync("docs/seoul-district-map.svg", renderSeoulDistrictSvg(plan));
console.log(`seoul-district-map: seed ${plan.seed} ${plan.districtId}: ${plan.parcels.length} parcels, ${plan.establishments.length} establishments, ${plan.graph.nodes.length} nodes, ${plan.graph.edges.length} edges, ${serializeSeoulDistrict(plan).length} JSON bytes`);
