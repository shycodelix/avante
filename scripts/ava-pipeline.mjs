#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-pipeline — offline status and privacy rules for the outreach parts.

   Parts stay whole under vendor/<id>; this script never edits them and never
   sends mail. A missing optional token prints one plain line and exits 0.
   --------------------------------------------------------------------------- */

import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  OUTREACH_PARTS,
  OUTREACH_PART_IDS,
  PIPELINE_STAGES,
  PRIVACY_RULES,
  outreachPartStatus,
  outreachStatusLines,
  outreachTokenLine,
} from "../packages/avante-engine-sdk/src/outreach-tools.js";
import { ROOT } from "./vendor-agents.mjs";

export function pipelineParts({ env = process.env, root = ROOT } = {}) {
  const status = new Map(outreachPartStatus(env).map((item) => [item.id, item]));
  return OUTREACH_PARTS.map((part) => ({
    ...part,
    folderPresent: existsSync(join(root, part.folder)),
    status: status.get(part.id),
  }));
}

export function pipelineTokenFor(id, { env = process.env } = {}) {
  if (!OUTREACH_PART_IDS.includes(id)) return null;
  return outreachTokenLine(id, env);
}

export function main(argv = process.argv.slice(2), { env = process.env, root = ROOT } = {}) {
  const [command = "status", ...rest] = argv;
  if (command === "status") {
    for (const line of outreachStatusLines(env)) console.log(line);
    return 0;
  }
  if (command === "parts") {
    console.log(JSON.stringify(pipelineParts({ env, root }), null, 2));
    return 0;
  }
  if (command === "token" || command === "check") {
    const line = pipelineTokenFor(rest[0], { env });
    if (!line) {
      console.error("ava-pipeline — usage: token <part-id>");
      return 2;
    }
    console.log(line);
    return 0;
  }
  if (command === "policy") {
    for (const line of PRIVACY_RULES) console.log(line);
    return 0;
  }
  if (command === "stages") {
    console.log(JSON.stringify(PIPELINE_STAGES));
    return 0;
  }
  console.error("ava-pipeline — usage: status | parts | token <part-id> | policy | stages");
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
