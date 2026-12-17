#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-proposal — offline proposal status and local deck builder.

   Parts stay whole under vendor/<id>; this script never edits them and never
   calls the network. A missing optional key prints one plain line and exits 0.
   The deck input is a JSON file with { brief, creators, tiers? }.
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_PACKAGE_TIERS,
  GLITCH_STYLE,
  PROPOSAL_PART_IDS,
  PROPOSAL_PARTS,
  buildProposal,
  proposalKeyLine,
  proposalPartStatus,
  proposalStatusLines,
  renderProposalHtml,
} from "../packages/avante-engine-sdk/src/proposal-tools.js";
import { ROOT } from "./vendor-agents.mjs";

export function proposalParts({ env = process.env, root = ROOT } = {}) {
  const status = new Map(proposalPartStatus(env).map((item) => [item.id, item]));
  return PROPOSAL_PARTS.map((part) => ({
    ...part,
    folderPresent: existsSync(join(root, part.folder)),
    status: status.get(part.id),
  }));
}

export function proposalKeyFor(id, { env = process.env } = {}) {
  if (!PROPOSAL_PART_IDS.includes(id)) return null;
  return proposalKeyLine(id, env);
}

export function main(argv = process.argv.slice(2), { env = process.env, root = ROOT } = {}) {
  const [command = "status", ...rest] = argv;
  if (command === "status") {
    for (const line of proposalStatusLines(env)) console.log(line);
    return 0;
  }
  if (command === "parts") {
    console.log(JSON.stringify(proposalParts({ env, root }), null, 2));
    return 0;
  }
  if (command === "key" || command === "check") {
    const line = proposalKeyFor(rest[0], { env });
    if (!line) {
      console.error("ava-proposal — usage: key <part-id>");
      return 2;
    }
    console.log(line);
    return 0;
  }
  if (command === "tiers") {
    console.log(JSON.stringify(DEFAULT_PACKAGE_TIERS, null, 2));
    return 0;
  }
  if (command === "style") {
    console.log(JSON.stringify(GLITCH_STYLE, null, 2));
    return 0;
  }
  if (command === "build") {
    const outAt = rest.indexOf("--out");
    const inputPath = rest[0];
    const outPath = outAt >= 0 ? rest[outAt + 1] : null;
    if (!inputPath || inputPath === "--out" || !outPath) {
      console.error("ava-proposal — usage: build <brief.json> --out <deck.html>");
      return 2;
    }
    try {
      const text = inputPath === "-" ? readFileSync(0, "utf8") : readFileSync(resolve(inputPath), "utf8");
      let payload;
      try {
        payload = JSON.parse(text);
      } catch (error) {
        console.error(`ava-proposal — input is not valid JSON: ${String(error.message || error).split("\n")[0]}`);
        return 2;
      }
      const proposal = buildProposal(payload);
      const html = renderProposalHtml(proposal);
      writeFileSync(resolve(outPath), html, "utf8");
      console.log(JSON.stringify({
        out: resolve(outPath),
        client: proposal.client,
        creators: proposal.shortlist.length,
        recommendedTierId: proposal.recommendedTierId,
        slides: proposal.slides.length,
      }));
      return 0;
    } catch (error) {
      console.error(`ava-proposal — ${String(error?.message || error).split("\n")[0]}`);
      return 2;
    }
  }
  console.error("ava-proposal — usage: status | parts | key <part-id> | tiers | style | build <brief.json> --out <deck.html>");
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
