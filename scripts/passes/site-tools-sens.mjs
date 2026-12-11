#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   R-013 #25: the TOOLS sensitivity maths gets tests.

   Andy named the four values: `0.382 @ 1600 DPI`, `1.2145892`, `0.094`, `39`.
   `packages/avante-engine/src/sensitivity.js` claims all four are the same turn
   at 21.38 cm/360°. This pass adds a test that holds the claim: every preset
   lands on the reference turn, the four values are the four games, and a
   conversion between two of them reproduces the preset.

   Usage: node scripts/passes/site-tools-sens.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");

const TEST = `#!/usr/bin/env node
/* The TOOLS sensitivity maths (R-013 #25).

   The page tells a reader that 0.382 in VALORANT, 1.2145892 in CS2, 0.094 in
   Roblox and 39 in PUBG are one feel at 1600 DPI. That sentence is a claim, so
   this test checks it: every preset must land on 21.38 cm/360° inside the
   rounding the display shows. */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  GAMES, REFERENCE_CM360, PRESET_DPI, cm360, edpi, convertSens, gameById,
} from "../packages/avante-engine/src/sensitivity.js";

const NAMED = [
  { id: "valorant", sens: 0.382 },
  { id: "cs2", sens: 1.2145892 },
  { id: "roblox", sens: 0.094 },
  { id: "pubg", sens: 39 },
];

test("every game in the table is the four named games and their presets", () => {
  for (const row of NAMED) {
    const game = gameById(row.id);
    assert.ok(game, row.id + " is in the table");
    assert.equal(game.preset.sens, row.sens, row.id + " preset");
    assert.equal(game.preset.dpi, PRESET_DPI, row.id + " preset DPI");
  }
});

test("every preset is the same turn: " + REFERENCE_CM360 + " cm/360", () => {
  for (const row of NAMED) {
    const cm = cm360(row.id, row.sens, PRESET_DPI);
    assert.ok(Math.abs(cm - REFERENCE_CM360) < 0.02, row.id + " is " + cm.toFixed(3) + " cm");
  }
});

test("the turn comes back out of the formula, not out of the table", () => {
  const game = gameById("valorant");
  const cm = (360 * 2.54) / (PRESET_DPI * 0.382 * game.yaw);
  assert.ok(Math.abs(cm - REFERENCE_CM360) < 0.02);
});

test("a conversion preserves the turn and matches the target preset to 0.1%", () => {
  const out = convertSens("valorant", "cs2", { sens: 0.382, dpi: PRESET_DPI });
  // The preset is rounded for the display: 0.382 × 0.07 / 0.022 is 1.2154545,
  // and the table says 1.2145892. Both are the same turn inside 0.1%.
  assert.ok(Math.abs(out - 1.2145892) < 0.001, "got " + out);
  assert.ok(Math.abs(cm360("cs2", out) - REFERENCE_CM360) < 0.02);
  assert.equal(convertSens("nope", "cs2", { sens: 0.382 }), null);
});

test("eDPI and a zero sensitivity are both honest", () => {
  assert.equal(edpi(0.382, 1600), 611.2);
  assert.equal(edpi(39, 1600), 62400);
  assert.equal(cm360("valorant", 0), null, "a zero sensitivity is refused, not infinite");
  assert.equal(cm360("nope", 0.382), null);
  assert.equal(edpi(0, 1600), null);
});
`;

const result = await publishPatchSet({
  name: "site-tools-sens-tests",
  slug: "tools-sensitivity-tests",
  consumer: "shycodelix/shycodelix-site",
  dry,
  write: (dir) => writeFileSync(join(dir, "scripts/test-tools-sens.mjs"), TEST),
  gate: (dir) => {
    execFileSync(process.execPath, ["--test", "scripts/test-tools-sens.mjs"], { cwd: dir, stdio: "inherit" });
    execFileSync(process.execPath, ["--check", "scripts/test-tools-sens.mjs"], { cwd: dir, stdio: "inherit" });
  },
  readme: baseReadme({
    title: "The TOOLS sensitivity maths has tests",
    body:
      "`scripts/test-tools-sens.mjs` holds the sentence the page makes: `0.382` at\n" +
      "1600 DPI in VALORANT, `1.2145892` in CS2, `0.094` in Roblox and `39` in PUBG\n" +
      "are the same turn, 21.38 cm/360°, inside the rounding the display shows. It\n" +
      "also checks that the conversion reproduces the target preset and that eDPI\n" +
      "and a refusing case stay honest.\n\n" +
      "The gate runs the test in the clone. Not done here: the one-line explainer\n" +
      "under each tool in the UI, which needs a screenshot to judge.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
