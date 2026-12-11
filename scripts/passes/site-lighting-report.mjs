#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   R-013 #6: lighting is one HDRI, one sun, ACES and a fog that matches it.

   The renderer already does most of this: a PMREM'd CC0 HDRI per hour, one
   `DirectionalLight` that casts every shadow, `ACESFilmicToneMapping`, and one
   `applyMood()` that sets the fog colour, the fog density, the exposure and the
   sun from the same palette. What it could not do is prove it: nothing on the
   page reported what the lighting settled on, so a capture could not be tied to
   a number and a regression could not be seen.

   This set adds `lighting` to the world snapshot (phase, exposure, fog colour
   and density, environment intensity and whether the HDRI or the synthetic
   fallback is up, the one sun, the shadow settings) and a gate that fails when
   a second sun, a second fog or a tone mapping other than ACES appears.

   No value is tuned here. Andy's capture is what tunes it.

   Usage: node scripts/passes/site-lighting-report.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");

const GATE = `#!/usr/bin/env node
/* The lighting stays one HDRI, one sun, ACES and a fog that follows the palette. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const file = readFileSync("components/openworld/render3d.js", "utf8");

test("tone mapping is ACES, once", () => {
  // The negative lookahead keeps the snapshot's read of renderer.toneMapping out.
  assert.equal((file.match(/toneMapping\\s*=(?!=)/g) || []).length, 1);
  assert.match(file, /renderer\\.toneMapping = THREE\\.ACESFilmicToneMapping;/);
});

test("one sun casts every shadow", () => {
  assert.equal((file.match(/new THREE\\.DirectionalLight/g) || []).length, 1);
  assert.equal((file.match(/new THREE\\.FogExp2/g) || []).length, 1);
});

test("the fog, the exposure and the sun come from the phase palette", () => {
  for (const line of [
    "scene.fog.color.set(palette.fog);",
    "scene.fog.density = fogBase",
    "renderer.toneMappingExposure = palette.exposure",
    "key.intensity = palette.sunI;",
    "key.color.set(palette.sun);",
  ]) {
    assert.ok(file.includes(line), "missing: " + line);
  }
});

test("the environment is a PMREM'd HDRI, with a named fallback", () => {
  assert.match(file, /new THREE\\.PMREMGenerator\\(renderer\\)/);
  assert.match(file, /pmrem\\.fromEquirectangular\\(hdr\\)/);
  assert.ok(file.includes("scene.environment = envMaps[slot];"));
});

test("the snapshot reports what the light settled on", () => {
  for (const key of ["lighting:", "exposure:", "fogDensity:", "environment:", "sun: {", "toneMapping:"]) {
    assert.ok(file.includes(key), "the snapshot does not report " + key);
  }
});
`;

const result = await publishPatchSet({
  name: "site-lighting-report",
  slug: "the-light-as-numbers",
  consumer: "shycodelix/shycodelix-site",
  dry,
  write: (dir) => {
    writeFileSync(join(dir, "scripts/check-lighting.mjs"), GATE);

    const renderer = join(dir, "components/openworld/render3d.js");
    let text = readFileSync(renderer, "utf8");

    const anchor = "        scale: renderScale,\n";
    if (!text.includes(anchor)) throw new Error("the world snapshot moved; read stats() before cutting this patch");
    text = text.replace(
      anchor,
      `${anchor}        // What the light settled on, so a capture can be tied to a number: the
        // phase, the exposure the palette chose, the fog the same palette set, the
        // one sun, and whether the HDRI or the synthetic room is standing in as
        // the environment. "synthetic" is honest, not a failure: it is the first
        // second of every load, and the fallback if the HDR never arrives.
        lighting: {
          phase,
          exposure: renderer.toneMappingExposure,
          toneMapping: renderer.toneMapping === THREE.ACESFilmicToneMapping ? "aces" : String(renderer.toneMapping),
          fogColor: "#" + scene.fog.color.getHexString(),
          fogDensity: Number(scene.fog.density.toFixed(5)),
          environment: envMaps[envWanted] ? "hdri" : "synthetic",
          environmentSlot: envWanted,
          environmentIntensity: scene.environmentIntensity,
          sun: {
            intensity: key.intensity,
            color: "#" + key.color.getHexString(),
            y: Number(key.position.y.toFixed(2)),
            shadowMap: key.shadow.mapSize.x,
            shadowRadius: key.shadow.radius,
            castShadow: key.castShadow,
          },
          hemisphere: { intensity: hemi.intensity, sky: "#" + hemi.color.getHexString() },
        },
`,
    );
    writeFileSync(renderer, text);
  },
  gate: (dir) => {
    execFileSync("npx", ["--yes", "esbuild@0.25.0", "components/openworld/render3d.js", "--format=esm", "--outfile=/tmp/render3d-check.mjs"], { cwd: dir, stdio: "inherit" });
    execFileSync(process.execPath, ["--test", "scripts/check-lighting.mjs"], { cwd: dir, stdio: "inherit" });
  },
  readme: baseReadme({
    title: "The light, as numbers a capture can be tied to",
    body:
      "`stats().lighting` now reports the phase, the exposure, the tone mapping,\n" +
      "the fog colour and density, whether the environment is the HDRI or the\n" +
      "synthetic fallback, the one sun (intensity, colour, height, map size, radius)\n" +
      "and the hemisphere fill.\n\n" +
      "No value changed. This is the measurement the tuning needs, and a gate that\n" +
      "keeps the four rules true: ACES set once, one `DirectionalLight`, one\n" +
      "`FogExp2`, and fog, exposure and sun all read from the phase palette.\n\n" +
      "Gate: esbuild parses the renderer; `node --test scripts/check-lighting.mjs`\n" +
      "5/5.\n\n" +
      "**Not viewed:** whether it reads right is a picture. Capture `/os` (the world,\n" +
      "default hour) at 390 and 1440 wide, devicePixelRatio 2, and send me\n" +
      "`stats().lighting` with it — the numbers say what the capture was taken\n" +
      "under.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
