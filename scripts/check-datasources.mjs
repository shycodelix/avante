#!/usr/bin/env node
/* Engine-side gate, mirrored into the site CI: the three data packages exist,
   export the contract, and the engine check script calls the shared validator. */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateDatasources } from "./lib/datasource-gate.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { problems } = await validateDatasources(root);

if (problems.length) {
  console.error(`check-datasources (engine) — ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  process.exit(1);
}
console.log("check-datasources ok (engine): packages present, contracts import, gate wired into check-avante");
