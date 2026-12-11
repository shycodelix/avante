#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   R-012: hold native resolution, shed effects.

   Andy's decision, 2026-12-11: "hold native resolution and shed effects. Never
   drop the render scale. The frame governor keeps 1.0 and cuts shadow resolution,
   post effects and draw distance first, in that order, and check-fidelity.mjs
   drops the 0.5 exception row. His rule is zero downscale, and an exception in a
   checker is how zero becomes 0.5 without anyone deciding it."

   What moved:

     packages/avante-engine/src/device.js   the ladder is DETAIL_STEPS — full,
                                            half-resolution shadows, no post
                                            effects, shorter draw distance. The
                                            governor's `scale` is 1 and stays 1;
                                            every profile's `scale` is 1 too.
     components/openworld/render3d.js       `setScale` floors at 1 and a new
                                            `setDetail` allocates the shadow map,
                                            sheds pools/glows/vignette and
                                            thickens the fog. Restoring walks the
                                            same list backwards.
     components/RoomWalk.js                 the governor's decision drives
                                            `setDetail`, not a smaller backing
                                            store.
     components/creator-room/scene.js       `Math.min(devicePixelRatio, 2)` was a
                                            DPR ceiling that contradicted its own
                                            comment. It reads the device's report.
     scripts/check-fidelity.mjs             the render3d.js exemption is gone.
     scripts/test-openworld.mjs             the governor test asserts the new
                                            order and that the scale never drops.

   What this pass can and cannot prove: `check:fidelity` (no exemption, no cap),
   `node --check`, eslint on all six files, and the governor assertions in
   `scripts/passes/data/governor-check.mjs` — a module with no dependencies, so
   it runs without `npm ci`. The picture itself is not seen here: there is no
   browser on this machine (Chromium needs `libglib-2.0.so.0`, and installing it
   needs root). Captures at 390 and 1440 are Andy's read, not this pass's claim.

   Usage: node scripts/passes/R-012.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { baseReadme, git, publishPatchSet, ROOT } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");
const PATCH = "scripts/passes/data/graphics-native-scale.patch";
const CHECK = "scripts/passes/data/governor-check.mjs";

const result = await publishPatchSet({
  name: "graphics-native-scale",
  slug: "graphics-hold-native-resolution",
  consumer: "shycodelix/shycodelix-site",
  dry,
  write: (dir) => {
    git(dir, ["apply", join(ROOT, PATCH)]);
  },
  gate: (dir) => {
    const run = (args, options = {}) =>
      execFileSync(args[0], args.slice(1), { cwd: dir, stdio: "inherit", ...options });
    for (const file of [
      "packages/avante-engine/src/device.js",
      "components/openworld/render3d.js",
      "components/creator-room/scene.js",
      "scripts/check-fidelity.mjs",
      "scripts/test-openworld.mjs",
    ]) {
      run([process.execPath, "--check", file]);
    }
    // RoomWalk is JSX, so `node --check` cannot read it; eslint can.
    run(["npx", "--yes", "eslint@9.39.2",
      "components/RoomWalk.js",
      "components/openworld/render3d.js",
      "components/creator-room/scene.js",
      "scripts/check-fidelity.mjs",
      "scripts/test-openworld.mjs",
      "packages/avante-engine/src/device.js",
    ]);
    // The zero-downscale gate, with the 3D renderer's exception removed. If any
    // surface still caps below the display, this is where it stops.
    run([process.execPath, "scripts/check-fidelity.mjs"]);
    // The governor's own order, from a file with no dependencies: the real test
    // needs three.js, and installing the site's toolchain is not this gate.
    const check = join(tmpdir(), "avante-governor-check.mjs");
    copyFileSync(join(ROOT, CHECK), check);
    run([process.execPath, check]);
  },
  readme: baseReadme({
    title: "Hold native resolution and shed effects instead of pixels",
    body:
      "The frame governor no longer lowers the render scale. It keeps the picture at\n" +
      "the display's own resolution and takes cost off in one order: half-resolution\n" +
      "shadows, then the post effects (light pools, glows, vignette), then a thicker\n" +
      "fog that reads as a shorter draw distance. Restoring walks the same list\n" +
      "backwards after three clean windows.\n\n" +
      "The 0.5 render-scale exception in `scripts/check-fidelity.mjs` is deleted, and\n" +
      "`components/creator-room/scene.js` loses a `Math.min(devicePixelRatio, 2)`\n" +
      "ceiling that contradicted its own comment. `check:fidelity` now passes on 266\n" +
      "source files with one exemption left (the reader's decorative field).\n\n" +
      "Not proven here: the picture. There is no browser on this machine, so no\n" +
      "capture at 390 or 1440 was taken. The proof is `check:fidelity`, eslint on the\n" +
      "six files, and the governor assertions in the gate; the visual check is a\n" +
      "screenshot review after it lands.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
