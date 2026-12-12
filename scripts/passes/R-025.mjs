#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   The caption sweep reads a moving page, and one line reads 2.42:1 for it.

   At site `f0d62b2`, dark theme, 1440 px, the sweep reported

       FAIL worst 2.42:1  5th pct 4.03:1  "Lionne Esports" (13620px)

   The plate under that caption is `rgba(10, 8, 16, 0.86)` over white ink: even
   over a fully white photograph the composite is about 13:1, so no plate can
   produce 2.42:1 on a glyph pixel. What can: the plate is not where the glyph
   was when the second shot was taken. The frames strip is pinned by GSAP and
   scrubbed through `scrollLeft`, so `scrollIntoViewIfNeeded` starts a coast the
   sweep then measures across, and `el.screenshot()` of a rotated, moving line
   lands photo pixels where the plate was a frame earlier. `5th pct 4.03` with a
   `2.42` tail is a mostly-dark box with a moving edge in it, which is exactly
   what that looks like.

   So the sweep waits for the page to hold still — both shots are taken until two
   in a row are byte-identical, CSS transitions are off for the sweep, and a line
   that never settles is reported `unstable` and exits 1 instead of being scored.
   A failing line now names the element stack under its own glyphs, so the next
   fix goes to the element that paints the text. The plate itself is unchanged:
   this is a measurement fault until a still sweep says otherwise.

   Usage: node scripts/passes/R-025.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet, ROOT } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");

const result = await publishPatchSet({
  name: "caption-sweep",
  slug: "caption-sweep-holds-still",
  consumer: "shycodelix/shycodelix-site",
  dry,
  prior: [],
  write: (dir) => {
    copyFileSync(
      join(ROOT, "scripts/passes/data/caption-contrast.mjs"),
      join(dir, "scripts/caption-contrast.mjs"),
    );
  },
  gate: (dir) => {
    // The sweep needs a browser, which this machine does not have, so the gate
    // is what can be proven here: the file parses, and the arithmetic test that
    // sits beside it still passes.
    execFileSync(process.execPath, ["--check", "scripts/caption-contrast.mjs"], { cwd: dir, stdio: "inherit" });
    execFileSync(process.execPath, ["--test", "scripts/test-caption-scrim.mjs"], { cwd: dir, stdio: "inherit" });
  },
  readme: baseReadme({
    title: "The caption sweep waits for the page to hold still",
    body:
      "`scripts/caption-contrast.mjs` now takes both of its shots until two in a row\n" +
      "are byte-identical, with CSS transitions off for the sweep. The frames strip is\n" +
      "pinned and scrubbed, so the old 60 ms gap measured a line across its own coast:\n" +
      "`2.42:1` with a `4.03:1` fifth percentile is a dark plate with a moving photo\n" +
      "edge in it, not a plate that misses the glyphs — the plate's own floor is about\n" +
      "13:1 over a white photograph.\n\n" +
      "Two things follow for the reader of the output: a line that never settles is\n" +
      "printed `???? never held still, not scored` and exits non-zero, and a failing\n" +
      "line prints the element stack under its glyphs (`painted through: b… < figcaption…\n" +
      "< figure… < div…`), so the next change goes to the element that paints the text.\n\n" +
      "The gate here is `node --check` plus `test-caption-scrim.mjs`: the sweep needs a\n" +
      "browser, and this machine has none. Run it where a browser exists:\n\n" +
      "```sh\nnpm run build:export\nnode scripts/serve-static.mjs out &\nnode scripts/caption-contrast.mjs --theme=dark --width=1440\n```\n\n" +
      "A clean run ends `All N caption lines clear 4.5:1 at every pixel`.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
