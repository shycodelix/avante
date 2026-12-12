#!/usr/bin/env node
/* Engine-side gate, mirrored into the site CI: the three data packages exist,
   export the contract, and the engine check script wires this gate in. */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];
for (const pkg of ["datasource", "feed", "esports"]) {
  const dir = path.join(root, "packages", pkg);
  if (!existsSync(path.join(dir, "index.js"))) { problems.push(`${pkg}: index.js missing`); continue; }
  if (!existsSync(path.join(dir, "package.json"))) problems.push(`${pkg}: package.json missing`);
}
const check = readFileSync(path.join(root, "scripts/check-avante.mjs"), "utf8");
if (!check.includes("check-datasources")) problems.push("check-avante.mjs does not run check-datasources.mjs");
const ds = await import(path.join(root, "packages/datasource/index.js"));
if (typeof ds.hasRenderableRows !== "function") problems.push("datasource: hasRenderableRows missing");

if (problems.length) {
  console.error(`check-datasources (engine) — ${problems.length} problem(s):`);
  for (const p of problems) console.error(`  ✖ ${p}`);
  process.exit(1);
}
console.log("check-datasources ok (engine): packages present, gate wired into check-avante");
