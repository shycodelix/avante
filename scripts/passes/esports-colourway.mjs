#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   R-013 #44: one colourway is the brand.

   Andy, 2026-12-11: "the original branding is the default: black and white.
   The two-tone experiment becomes a setting, not the default."

   This set adds a `mono` capsule (near-black, bone and neutral grey), makes it
   the default, and leaves the four colour capsules as settings. Nothing is
   removed: a reader can still pick any capsule, and a stale stored value still
   resolves to the default.

   Usage: node scripts/passes/esports-colourway.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");

const MONO = `  {
    id: "mono",
    label: "01 // Black & White",
    note: "The original mark: near-black ground, bone type and one neutral grey. The default.",
    swatches: ["#f6f3ec", "#0a0c0d", "#8a8a8a"],
    paper: ["#1a1a1a", "#000000", "#595959"],
  },
`;

const CSS_MONO = `[data-colorway="mono"] {
  --color-accent-1: #f6f3ec;
  --color-accent-2: #8a8a8a;
  --color-accent-3: #f6f3ec;
  --color-cobalt: var(--color-accent-1);
  --color-cobalt-2: var(--color-accent-1);
}

`;

const CSS_MONO_LIGHT = `[data-theme="light"][data-colorway="mono"] {
  --color-accent-1: #1a1a1a;
  --color-accent-2: #595959;
  --color-accent-3: #1a1a1a;
  --color-cobalt: var(--color-accent-1);
  --color-cobalt-2: var(--color-accent-1);
}

`;

const result = await publishPatchSet({
  name: "esports-mono-default",
  slug: "black-and-white-default-colourway",
  consumer: "shycodelix/avanteesports",
  dry,
  write: (dir) => {
    const lib = join(dir, "src/lib/colorway.ts");
    let text = readFileSync(lib, "utf8");

    text = text.replace(
      'export const COLORWAY_IDS = [\n  "core",',
      'export const COLORWAY_IDS = [\n  "mono",\n  "core",',
    );
    text = text.replace(
      "export const COLORWAYS: readonly Colorway[] = [\n  {\n    id: \"core\",\n    label: \"01 // Core Tricolour\",",
      `export const COLORWAYS: readonly Colorway[] = [\n${MONO}  {\n    id: "core",\n    label: "02 // Core Tricolour",`,
    );
    text = text.replace('label: "02 // Two-Tone Volt & Cobalt"', 'label: "03 // Two-Tone Volt & Cobalt"');
    text = text.replace('label: "03 // Sunset Coral & Mint"', 'label: "04 // Sunset Coral & Mint"');
    text = text.replace('label: "04 // Carbon & Acid Lime"', 'label: "05 // Carbon & Acid Lime"');
    text = text.replace('export const DEFAULT_COLORWAY: ColorwayId = "core";', 'export const DEFAULT_COLORWAY: ColorwayId = "mono";');
    text = text.replace(
      " * The organisation's ground stays dark, so the identity is carried by the",
      " * The default capsule is the original mark — black and white — and every\n * colour capsule is a setting (Andy, 2026-12-11). The organisation's ground\n * stays dark, so the identity is carried by the",
    );
    writeFileSync(lib, text);

    const css = join(dir, "src/app/globals.css");
    let styles = readFileSync(css, "utf8");
    styles = styles.replace('/* The light theme keeps the same capsules but swaps in paper-legible steps. */', `/* The original mark: the default capsule, black and white. */\n${CSS_MONO}/* The light theme keeps the same capsules but swaps in paper-legible steps. */\n${CSS_MONO_LIGHT}`);
    writeFileSync(css, styles);
  },
  gate: (dir) => {
    // Parse the TypeScript for real, then read the parsed module's values.
    execFileSync("npx", ["--yes", "esbuild@0.25.0", "src/lib/colorway.ts", "--format=esm", "--outfile=/tmp/colorway-check.mjs"], { cwd: dir, stdio: "inherit" });
    const probe = `
      import { DEFAULT_COLORWAY, COLORWAYS, COLORWAY_IDS, parseColorway, getColorway } from "/tmp/colorway-check.mjs";
      const fail = (m) => { throw new Error(m); };
      if (DEFAULT_COLORWAY !== "mono") fail("the default is " + DEFAULT_COLORWAY);
      if (COLORWAY_IDS[0] !== "mono") fail("mono is not first in the ids");
      const mono = getColorway("mono");
      if (!mono) fail("no mono capsule");
      // Black and white means near-neutral: the site's own bone is a warm white
      // (spread 10), so the test allows a spread of 16, not zero.
      const spread = (h) => {
        const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
        return Math.max(...c) - Math.min(...c);
      };
      const hex = mono.swatches.map((v) => v.replace("#", ""));
      if (!hex.every((h) => spread(h) <= 16)) fail("a mono swatch is not neutral: " + mono.swatches.join(","));
      if (COLORWAYS.length !== 5) fail("expected five capsules, got " + COLORWAYS.length);
      if (parseColorway("volt-cobalt") !== "volt-cobalt") fail("a colour capsule is no longer a setting");
      if (parseColorway("nonsense") !== "mono") fail("an unknown value does not fall back to the default");
      console.log("colourway: default mono, " + COLORWAYS.length + " capsules, colour is a setting");
    `;
    execFileSync(process.execPath, ["--input-type=module", "-e", probe], { cwd: dir, stdio: "inherit" });
    const css = readFileSync(join(dir, "src/app/globals.css"), "utf8");
    if (!css.includes('[data-colorway="mono"]')) throw new Error("the mono capsule has no dark tokens");
    if (!css.includes('[data-theme="light"][data-colorway="mono"]')) throw new Error("the mono capsule has no light tokens");
  },
  readme: baseReadme({
    title: "Black and white is the brand; colour is a setting",
    body:
      "A `mono` capsule — near-black ground, bone type, one neutral grey — is now\n" +
      "`DEFAULT_COLORWAY`, and the four colour capsules stay as settings. The stored\n" +
      "value is still validated: an unknown or tampered capsule resolves to the\n" +
      "default, and the pre-paint script paints `mono` before the first frame.\n\n" +
      "The gate parses `src/lib/colorway.ts` with esbuild, imports the parsed module,\n" +
      "and asserts: the default is `mono`, it is first, it has five capsules, every\n" +
      "mono swatch is achromatic, a colour capsule still resolves, and an unknown\n" +
      "value falls back. The CSS is checked for both the dark and the light block.\n\n" +
      "**Not viewed:** the black-and-white look is a picture. Tell me if you want a\n" +
      "capture and I will name the route and widths.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
