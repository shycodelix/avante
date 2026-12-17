#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-webdesign — offline status, site record, design notes and local controls
   for the web design absorb pass.

   Parts stay whole under vendor/<id>. Idea-only sites have no code and no
   vendor folder. Every command is offline. Motion stays on in every control.
   --------------------------------------------------------------------------- */

import { existsSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  ANIMATED_BACKGROUNDS,
  DESIGN_CONTROLS,
  DESIGN_SITES,
  ICON_SET,
  MOTION_POLICY,
  SLIDE_PATTERNS,
  WEB_DESIGN_PART_IDS,
  WEB_DESIGN_PARTS,
  designNotes,
  designSiteLine,
  renderDesktopControlsHtml,
  textToAscii,
  webDesignPartLine,
  webDesignPartStatus,
  webDesignStatusLines,
} from "../packages/avante-engine-sdk/src/web-design-tools.js";
import { ROOT } from "./vendor-agents.mjs";

export function webDesignParts({ root = ROOT } = {}) {
  const status = new Map(webDesignPartStatus().map((item) => [item.id, item]));
  return WEB_DESIGN_PARTS.map((part) => ({
    ...part,
    folderPresent: existsSync(join(root, part.folder)),
    status: status.get(part.id),
  }));
}

export function webDesignPartFor(id) {
  if (!WEB_DESIGN_PART_IDS.includes(id)) return null;
  return webDesignPartLine(id);
}

export function main(argv = process.argv.slice(2), { root = ROOT } = {}) {
  const [command = "status", ...rest] = argv;
  if (command === "status") {
    for (const line of webDesignStatusLines()) console.log(line);
    return 0;
  }
  if (command === "parts") {
    console.log(JSON.stringify(webDesignParts({ root }), null, 2));
    return 0;
  }
  if (command === "sites") {
    console.log(JSON.stringify(DESIGN_SITES, null, 2));
    return 0;
  }
  if (command === "notes") {
    console.log(JSON.stringify(designNotes(), null, 2));
    return 0;
  }
  if (command === "part" || command === "check") {
    const line = webDesignPartFor(rest[0]);
    if (!line) {
      console.error("ava-webdesign — usage: part <part-id>");
      return 2;
    }
    console.log(line);
    return 0;
  }
  if (command === "site") {
    if (!rest[0]) {
      console.error("ava-webdesign — usage: site <site-id>");
      return 2;
    }
    const line = designSiteLine(rest[0]);
    if (line.includes("unknown design site")) {
      console.error("ava-webdesign — usage: site <site-id>");
      return 2;
    }
    console.log(line);
    return 0;
  }
  if (command === "controls") {
    console.log(JSON.stringify({
      controls: DESIGN_CONTROLS,
      motion: MOTION_POLICY,
      backgrounds: ANIMATED_BACKGROUNDS,
      icons: ICON_SET.map((icon) => ({ id: icon.id, name: icon.name })),
      slides: SLIDE_PATTERNS,
    }, null, 2));
    return 0;
  }
  if (command === "ascii") {
    const text = rest.join(" ");
    if (!text) {
      console.error("ava-webdesign — usage: ascii <text>");
      return 2;
    }
    try {
      console.log(textToAscii(text));
      return 0;
    } catch (error) {
      console.error(`ava-webdesign — ${String(error?.message || error).split("\n")[0]}`);
      return 2;
    }
  }
  if (command === "desktop") {
    const outAt = rest.indexOf("--out");
    const outPath = outAt >= 0 ? rest[outAt + 1] : null;
    if (!outPath) {
      console.error("ava-webdesign — usage: desktop --out <controls.html>");
      return 2;
    }
    try {
      const html = renderDesktopControlsHtml();
      writeFileSync(resolve(outPath), html, "utf8");
      console.log(JSON.stringify({ out: resolve(outPath), controls: DESIGN_CONTROLS, motion: MOTION_POLICY }));
      return 0;
    } catch (error) {
      console.error(`ava-webdesign — ${String(error?.message || error).split("\n")[0]}`);
      return 2;
    }
  }
  console.error("ava-webdesign — usage: status | parts | sites | notes | part <id> | site <id> | controls | ascii <text> | desktop --out <file>");
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
