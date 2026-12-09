#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-parts — the whole suite, in pieces that each fit in one command.

   `npm test` used to be one long chain: cargo, then the node suites, then the
   smoke runs. On a slow machine it ran past the five-minute limit, so nobody
   could see a total. Each part below finishes on its own, prints its own
   result, and the last line is the sum.

     node scripts/test-parts.mjs            # every part, in order
     node scripts/test-parts.mjs cargo node # named parts only
   --------------------------------------------------------------------------- */

import { spawnSync } from "node:child_process";

const PARTS = [
  { id: "cargo", command: "cargo", args: ["test", "--workspace", "--locked"] },
  { id: "node", command: "npm", args: ["run", "check"] },
  { id: "smoke", command: "npm", args: ["run", "smoke"] },
  { id: "sdk", command: "npm", args: ["run", "smoke:sdk"] },
  { id: "procgen", command: "npm", args: ["run", "procgen:check"] },
];

const wanted = process.argv.slice(2);
const parts = wanted.length ? PARTS.filter((part) => wanted.includes(part.id)) : PARTS;
if (parts.length === 0) {
  console.error(`test-parts: no part called ${wanted.join(", ")}; try ${PARTS.map((p) => p.id).join(", ")}`);
  process.exit(2);
}

const results = [];
for (const part of parts) {
  const started = Date.now();
  const run = spawnSync(part.command, part.args, { stdio: "inherit", shell: process.platform === "win32" });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  results.push({ id: part.id, status: run.status ?? 1, seconds });
  console.log(`\ntest-parts: ${part.id} ${run.status === 0 ? "passed" : "FAILED"} in ${seconds}s\n`);
}

const failed = results.filter((result) => result.status !== 0);
console.log("test-parts: " + results.map((r) => `${r.id} ${r.status === 0 ? "ok" : "fail"} ${r.seconds}s`).join(" · "));
process.exit(failed.length ? 1 : 0);
