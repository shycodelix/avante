/* ---------------------------------------------------------------------------
   test-dead-export-sweep — the dead-export gate proves both directions.

   - In a synthetic package, an unreferenced export fails the gate and a
     referenced public export passes it.
   - The real repository has zero unreferenced internal exports.

   The second test is the fail-before property for R-503: it fails with the
   current dead exports and passes only after each one is deleted or recorded
   with its named consumer.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(ROOT, "scripts", "dead-export-sweep.mjs");

function runGate(cwd) {
  return spawnSync(process.execPath, [SCRIPT, "--check"], { cwd, encoding: "utf8" });
}

test("property: an unreferenced package export fails and a referenced one passes", () => {
  const dir = mkdtempSync(join(tmpdir(), "dead-export-"));
  try {
    mkdirSync(join(dir, "packages", "demo", "src"), { recursive: true });
    mkdirSync(join(dir, "scripts"), { recursive: true });
    writeFileSync(
      join(dir, "packages", "demo", "src", "index.js"),
      "export const usedThing = 1;\nexport const deadThing = 2;\nexport const publicThing = 3;\n",
    );
    writeFileSync(
      join(dir, "scripts", "use.mjs"),
      'import { usedThing } from "../packages/demo/src/index.js";\nconsole.log(usedThing);\n',
    );

    const failed = runGate(dir);
    assert.notEqual(failed.status, 0, "the unreferenced exports fail the gate");
    assert.match(failed.stderr, /deadThing/);
    assert.match(failed.stderr, /publicThing/);
    assert.doesNotMatch(failed.stderr, /usedThing/);

    writeFileSync(
      join(dir, "scripts", "use.mjs"),
      'import { usedThing, publicThing, deadThing } from "../packages/demo/src/index.js";\nconsole.log(usedThing, publicThing, deadThing);\n',
    );
    const passed = runGate(dir);
    assert.equal(passed.status, 0, passed.stderr || passed.stdout);
    assert.match(passed.stdout, /0 unreferenced internal exports/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-503 repository gate: every package export has a caller or named consumer", () => {
  const result = runGate(ROOT);
  assert.equal(result.status, 0, `dead-export-sweep failed:\n${result.stderr}${result.stdout}`);
  assert.match(result.stdout, /0 unreferenced internal exports/);
});
