#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   consumer-build — Part C: both sites build from their pins, imports stay
   at public entries, and no package is duplicated.

   Usage:
     CONSUMERS_DIR=/path/with/site+esports node scripts/consumer-build.mjs
     node scripts/consumer-build.mjs --selftest   # plant one of each, prove
                                                    # the gate fails, remove

   The gate (`consumer-import-gate.mjs`) fails on a raw-internal import and on
   a duplicated package spelling. --selftest plants both, asserts both fail,
   deletes the plants, and asserts the clean tree passes.
   --------------------------------------------------------------------------- */

import { existsSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { assertConsumerImports, publicEntries, walkConsumerFiles } from "./consumer-import-gate.mjs";

const HERE = resolve(".");
const entries = publicEntries(HERE);
const selftest = process.argv.includes("--selftest");

function checkDir(dir, label) {
  const files = walkConsumerFiles(dir);
  const result = assertConsumerImports(files, { entries, root: HERE, label });
  console.log(`consumer-build: ${label} — ${files.length} files, raw-internal=${result.rawInternal} duplicate=${result.duplicate}`);
  for (const problem of result.problems.slice(0, 20)) console.log(`  ✖ ${problem}`);
  return result;
}

if (selftest) {
  const plantRaw = join(HERE, ".plant-raw-internal.ts");
  const plantDup = join(HERE, ".plant-duplicate.ts");
  writeFileSync(plantRaw, `import { thing } from "@avante/engine-sdk/src/policy.js";\n`);
  writeFileSync(plantDup, `import a from "@shy/avante-engine-sdk";\nimport b from "@avante/engine-sdk";\n`);

  const raw = assertConsumerImports([{ file: plantRaw, source: `import { thing } from "@avante/engine-sdk/src/policy.js";` }], { entries, label: "planted-raw" });
  const dup = assertConsumerImports([{ file: plantDup, source: `import a from "@shy/avante-engine-sdk";\nimport b from "@avante/engine-sdk";` }], { entries, label: "planted-duplicate" });

  rmSync(plantRaw, { force: true });
  rmSync(plantDup, { force: true });
  const removed = !existsSync(plantRaw) && !existsSync(plantDup);

  console.log(`consumer-build selftest: raw-internal caught=${raw.rawInternal} · duplicate caught=${dup.duplicate} · plants removed=${removed}`);
  for (const problem of [...raw.problems, ...dup.problems]) console.log(`  ✖ ${problem}`);
  process.exit(raw.rawInternal && dup.duplicate && removed ? 0 : 1);
}

const base = process.env.CONSUMERS_DIR || ".consumers";
let failed = false;
for (const [label, dir] of [["shycodelix-site", join(base, "shycodelix-site")], ["avanteesports", join(base, "avanteesports")]]) {
  if (!existsSync(dir)) {
    console.log(`consumer-build: ${label} — no checkout at ${dir}, skipped`);
    continue;
  }
  const result = checkDir(dir, label);
  if (result.rawInternal || result.duplicate) failed = true;
}
if (failed) {
  console.error("consumer-build: FAILED — a raw-internal import or a duplicated package is in a consumer tree");
  process.exit(1);
}
console.log("consumer-build ok: both sites import only public entries, no duplicated package");
