#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-creators — offline status and discovery for the creator-talent toolkit.

   Parts stay whole under vendor/<id>; this script never edits them and never
   calls a vendor network tool. A missing optional Meta token prints one plain
   line and exits 0.
   --------------------------------------------------------------------------- */

import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CREATOR_PARTS,
  CREATOR_PART_IDS,
  creatorPartStatus,
  creatorStatusLines,
  creatorTokenLine,
  discoverCreatorParts,
} from "../packages/avante-engine-sdk/src/creator-tools.js";
import { ROOT } from "./vendor-agents.mjs";

export function creatorParts({ env = process.env, root = ROOT } = {}) {
  const status = new Map(creatorPartStatus(env).map((item) => [item.id, item]));
  return CREATOR_PARTS.map((part) => ({
    ...part,
    folderPresent: existsSync(join(root, part.folder)),
    status: status.get(part.id),
  }));
}

export function creatorTokenFor(id, { env = process.env } = {}) {
  if (!CREATOR_PART_IDS.includes(id)) return null;
  return creatorTokenLine(id, env);
}

export function main(argv = process.argv.slice(2), { env = process.env, root = ROOT } = {}) {
  const [command = "parts", ...rest] = argv;
  if (command === "parts") {
    console.log(JSON.stringify(creatorParts({ env, root }), null, 2));
    return 0;
  }
  if (command === "status") {
    for (const line of creatorStatusLines(env)) console.log(line);
    return 0;
  }
  if (command === "token" || command === "check") {
    const id = rest[0];
    const line = creatorTokenFor(id, { env });
    if (!line) {
      console.error("ava-creators — usage: token <part-id>");
      return 2;
    }
    console.log(line);
    return 0;
  }
  if (command === "discover") {
    const matches = discoverCreatorParts(rest.join(" "), env);
    console.log(JSON.stringify(matches.map(({ part, ...status }) => ({ ...part, status })), null, 2));
    return 0;
  }
  console.error("ava-creators — usage: status | parts | token <part-id> | discover <need>");
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
