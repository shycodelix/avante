#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   fcc-doctor — a plain readiness report for the FCC router.

   It prints five things and nothing secret:
     uv present, Python version, deps resolved, router port up,
     one health request result.

   Usage: node scripts/fcc-doctor.mjs [--json]
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { validateFccConfig } from "../packages/avante-engine-sdk/src/fcc.js";
import { redactText } from "../packages/avante-engine-sdk/src/apps.js";
import { fccDoctor } from "./lib/fcc-runtime.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export function loadFccConfig(root = ROOT) {
  return validateFccConfig(JSON.parse(readFileSync(join(root, "registry/fcc.json"), "utf8")));
}

export async function runDoctor({ root = ROOT, env = process.env } = {}) {
  const config = loadFccConfig(root);
  return await fccDoctor(config, { env, root });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = process.argv.includes("--json");
  runDoctor()
    .then((report) => {
      if (json) console.log(JSON.stringify(report, null, 2));
      else for (const line of report.lines) console.log(redactText(line));
      process.exit(report.ok ? 0 : 1);
    })
    .catch((error) => {
      console.error(redactText(`fcc-doctor: ${String(error?.message || error)}`));
      process.exit(1);
    });
}
