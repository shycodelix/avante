#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   notices — one licence source, two outputs.

   `licenses.json` is the only place a licence is written down. This script
   writes THIRD_PARTY_NOTICES.md from it, so the markdown and the in-app panel
   cannot drift: if they ever disagree, the JSON is right and this is re-run.

   Usage:
     node scripts/notices.mjs            # write THIRD_PARTY_NOTICES.md and the panel module
     node scripts/notices.mjs --check    # exit 1 when the file on disk is stale
   --------------------------------------------------------------------------- */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = process.env.LICENCES_FILE || join(ROOT, "licenses.json");
const NOTICES = join(ROOT, "THIRD_PARTY_NOTICES.md");
const MODULE = join(ROOT, "lib", "licences.generated.js");

export const KIND_ORDER = ["fonts", "icons", "3d", "textures", "audio", "libraries", "skills", "code"];
export const KIND_LABELS = {
  fonts: "Fonts",
  icons: "Icons",
  "3d": "3D models",
  textures: "Textures",
  audio: "Audio",
  libraries: "Libraries",
  skills: "Agent skills",
  code: "Code",
};

export function load() {
  return JSON.parse(readFileSync(SOURCE, "utf8"));
}

export function groups(data) {
  return KIND_ORDER.filter((kind) => data.entries.some((entry) => entry.kind === kind)).map((kind) => ({
    kind,
    label: KIND_LABELS[kind],
    entries: data.entries
      .filter((entry) => entry.kind === kind)
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name)),
  }));
}

function markdown(data) {
  const lines = [
    "# Third-party notices",
    "",
    "Every asset and library in this product is free and open source. Nothing paid is used.",
    "",
    "This file is generated from `licenses.json` by `scripts/notices.mjs`. Edit the JSON, not this file.",
    "",
  ];
  for (const group of groups(data)) {
    lines.push(`## ${group.label}`, "");
    for (const entry of group.entries) {
      lines.push(`### ${entry.name}`, "", `- Licence: ${entry.licence}`);
      lines.push(`- Licence text: ${entry.licenceUrl}`);
      lines.push(`- Source: ${entry.source}`);
      lines.push(`- Copyright: ${entry.copyright}`);
      lines.push(`- Modified: ${entry.modified ? "yes" : "no"}`);
      lines.push(`- Added: ${entry.added}`);
      if (entry.note) lines.push(`- Note: ${entry.note}`);
      lines.push("");
    }
  }
  lines.push("## Full licence texts that travel with the files", "");
  lines.push("- Archivo: `public/fonts/archivo-OFL.txt`");
  lines.push("- DM Sans: `public/fonts/dm-sans-OFL.txt`");
  lines.push("");
  lines.push("## Media pipeline (clipfarm autoclipper work, 2026-12-12)", "");
  lines.push(
    "Source URL, licence name and author for every adopted file in the media",
    "packages (`@avante/media`, `@avante/jobs`, `@avante/captions`, `@avante/score`",
    "and the `media-compute` table). Copying is allowed only from",
    "MIT / Apache-2.0 / BSD / Unlicense; `scripts/check-media.mjs` gates the",
    "no-downscale and safe-area invariants alongside this list.",
    "",
    "- Source: https://github.com/shycodelix/clipfarm",
    "- Licence: MIT",
    "- Author: shycodelix",
    "- Note: The additive scoring table (`crates/avante-engine/src/media.rs`,",
    "  `media-compute.js`) originated in clipfarm and is golden-pinned Rust ↔ JS.",
    "",
    "- Source: https://github.com/ghost1412/shortsflow",
    "- Licence: MIT",
    "- Author: ghost1412",
    "- Note: Ideas only (MCP job shape, per-clip note + fix). No code copied.",
    "",
    "- Source: https://github.com/fralapo/clippyme",
    "- Licence: MIT",
    "- Author: fralapo",
    "- Note: Ideas only (resumable jobs, still-camera-in-shot, contain fallback).",
    "",
    "- Source: https://github.com/jameselle/clipper",
    "- Licence: MIT",
    "- Author: jameselle",
    "- Note: QA contract thresholds (word survival, loudness) reimplemented in clipfarm `qa.rs`.",
    "",
    "- Source: https://github.com/mehbul/chopify",
    "- Licence: MIT",
    "- Author: Mehbul Islam",
    "- Note: Ideas only (stage checkpoints, layered brand presets, SRT edit).",
    "",
    "- Source: https://github.com/GrepCut/OpenClipper",
    "- Licence: MIT",
    "- Author: GrepCut",
    "- Note: Ideas only (layout decision reasons retained in the job file).",
    "",
    "- Source: https://github.com/WyattBlue/auto-editor",
    "- Licence: Unlicense",
    "- Author: WyattBlue",
    "- Note: Ideas only (keep/cut labels, dead-air margin).",
    "",
    "Studied, never copied — AGPL-3.0 (reelsaw, neonclipping), noncommercial custom",
    "licence (supoclip) and paid company licence (Remotion) code was read for ideas",
    "and reimplemented from scratch in clipfarm/avante code. See clipfarm",
    "`docs/RESEARCH.md` for the per-project record.",
    "",
  );
  return lines.join("\n");
}

function module(data) {
  // A literal module rather than a fetch: the panel must work with no network.
  const body = JSON.stringify({ entries: data.entries, allowed: data.allowed }, null, 2);
  return `/* Generated by scripts/notices.mjs from licenses.json. Do not edit. */
export const LICENCES = ${body};
export default LICENCES;
`;
}

const data = load();
const nextNotices = markdown(data);
const check = process.argv.includes("--check");

if (check) {
  const current = existsSync(NOTICES) ? readFileSync(NOTICES, "utf8") : "";
  if (current !== nextNotices) {
    console.error("notices: THIRD_PARTY_NOTICES.md is stale — run `node scripts/notices.mjs`");
    process.exit(1);
  }
  console.log(`notices: ${data.entries.length} entries, markdown matches licenses.json`);
  process.exit(0);
}

writeFileSync(NOTICES, nextNotices);
if (existsSync(dirname(MODULE))) writeFileSync(MODULE, module(data));
console.log(`notices: wrote THIRD_PARTY_NOTICES.md (${data.entries.length} entries)${existsSync(dirname(MODULE)) ? " and lib/licences.generated.js" : ""}`);
