#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   R-013 #45: a real logo file — an SVG favicon and an avatar for socials.

   The esports site already ships `public/brand/avante-mark.svg` (1080×1080). It
   had no favicon of its own and no square avatar. This set adds:

     src/app/icon.svg                    Next's own favicon convention, so the
                                         link is generated with no metadata edit
     public/brand/avante-avatar.svg      a 512×512 square: the mark, centred on
                                         the site's dark ground

   The avatar is composed from the mark's own drawing, never a redraw: the inner
   content of `avante-mark.svg` is placed in a `<g>` with a scale, so the two
   files cannot disagree about the logo.

   Usage: node scripts/passes/esports-logo-files.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "./../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");

/** The drawing inside an SVG: everything between the outer tags. */
export function innerSvg(text) {
  const open = text.indexOf("<svg");
  const start = text.indexOf(">", open);
  const end = text.lastIndexOf("</svg>");
  if (open < 0 || start < 0 || end < 0) throw new Error("the mark is not an SVG with an outer tag");
  return text.slice(start + 1, end).trim();
}

const result = await publishPatchSet({
  name: "esports-logo-files",
  slug: "favicon-and-avatar",
  consumer: "shycodelix/avanteesports",
  dry,
  write: (dir) => {
    const mark = readFileSync(join(dir, "public/brand/avante-mark.svg"), "utf8");
    const drawing = innerSvg(mark);
    // The favicon is the mark itself: one drawing, two files, no redraw.
    writeFileSync(join(dir, "src/app/icon.svg"), mark);
    mkdirSync(join(dir, "public/brand"), { recursive: true });
    // 512 square: the 1080 drawing at 0.4 scale leaves 56 px of ground on each
    // side, which is the breathing room a round social crop needs.
    const avatar = `<?xml version="1.0" encoding="utf-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" role="img" aria-label="Avante Esports">
  <rect width="512" height="512" fill="#0a0c0d"/>
  <g transform="translate(40 40) scale(0.4)">
${drawing}
  </g>
</svg>
`;
    writeFileSync(join(dir, "public/brand/avante-avatar.svg"), avatar);
  },
  gate: (dir) => {
    // Parse both files for real: svgo refuses malformed XML and bad SVG.
    for (const file of ["src/app/icon.svg", "public/brand/avante-avatar.svg"]) {
      execFileSync("npx", ["--yes", "svgo@3", "--output", `/tmp/${file.split("/").pop()}`, file], { cwd: dir, stdio: "inherit" });
    }
    const avatar = readFileSync(join(dir, "public/brand/avante-avatar.svg"), "utf8");
    if (!avatar.includes('viewBox="0 0 512 512"')) throw new Error("the avatar is not 512 square");
    if (!avatar.includes('fill="#0a0c0d"')) throw new Error("the avatar has no brand ground");
    if (!avatar.includes("scale(0.4)")) throw new Error("the avatar does not carry the mark's drawing at a scale");
    const mark = readFileSync(join(dir, "public/brand/avante-mark.svg"), "utf8");
    const icon = readFileSync(join(dir, "src/app/icon.svg"), "utf8");
    if (icon !== mark) throw new Error("the favicon is not the mark: two drawings would drift");
    console.log("logo: icon.svg is the mark, and the avatar is the same drawing on the brand ground");
  },
  readme: baseReadme({
    title: "An SVG favicon and a square avatar, from the one mark",
    body:
      "`src/app/icon.svg` is Next's favicon convention: the file itself generates\n" +
      "the link, so no metadata edit can forget it. `public/brand/avante-avatar.svg`\n" +
      "is a 512×512 square for social crops: the mark's own drawing on `#0a0c0d`,\n" +
      "scaled to 0.4 with 40 px of ground, so a round crop does not clip it.\n\n" +
      "Both are the mark, not a redraw: the favicon is byte-identical to\n" +
      "`public/brand/avante-mark.svg`, and the avatar embeds its inner drawing, so the\n" +
      "files cannot disagree about the logo.\n\n" +
      "The gate parses both files with `svgo` (malformed XML fails), then checks the\n" +
      "square, the ground, the scale, and the byte-identical favicon. **Not viewed:**\n" +
      "the favicon at 16 px and the social crop are a picture, and there is no browser\n" +
      "here.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
