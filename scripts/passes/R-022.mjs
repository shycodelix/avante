/* ---------------------------------------------------------------------------
   R-022 — the workbench phone.

   The site's browser check waits 15 s for `.ow-phone` and times out, and the
   state it prints says `phonePressed: "true"` with `phoneOverlays: 0`: the rail
   button reports itself pressed, and no overlay is in the DOM. Two readings fit
   that: the press never reached the world, or it reached it and the overlay's
   host was not mounted at that size.

   **This pass does not guess which.** A browser that can open the page is
   needed to tell them apart, and this machine cannot start one (no libglib, no
   root to install it). So the pass does the two things that cannot be wrong and
   leave the answer to the next site CI run:

     1. `__avante()` publishes `phone: Boolean(phone)` — the world's own state,
        not an attribute read back out of the DOM as a string;
     2. the workbench reads that boolean, and on a timeout prints the whole desk
        state as an annotation, so the next red run names the cause instead of
        reporting "timeout".

   It publishes a patch set; it never pushes to the site.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const ROOM = "components/RoomWalk.js";
const WORKBENCH = "scripts/workbench-browser.mjs";
const TEST = "scripts/test-phone-state.mjs";

const STATE_ANCHOR = "        paused: Boolean(state.paused),";
const STATE_ADDED = `        paused: Boolean(state.paused),
        // The world's own answer, as a boolean. The rail's \`aria-pressed\` is an
        // attribute, so reading it back gave the string "true" — true-looking
        // and useless to a check that wants to know whether the phone is open.
        phone: Boolean(phone),`;

const OLD_PROBE = "            phonePressed: phoneButton()?.getAttribute(\"aria-pressed\") ?? null,";
const NEW_PROBE =
  "            phonePressed: phoneButton()?.getAttribute(\"aria-pressed\") === \"true\",\n            phoneOpen: typeof state?.phone === \"boolean\" ? state.phone : null,";

const SITE_TEST = `/**
 * The phone's state is a boolean, and the workbench reads it as one.
 *
 * This is a source check, not a browser flow: the flow needs a browser, and the
 * patch set says plainly that it is unproven here. What this proves is the part
 * that cannot depend on a viewport — the world publishes a boolean, and the
 * check consumes a boolean instead of a string read back from an attribute.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const room = readFileSync(new URL("../components/RoomWalk.js", import.meta.url), "utf8");
const workbench = readFileSync(new URL("./workbench-browser.mjs", import.meta.url), "utf8");

test("the world publishes the phone's state as a boolean", () => {
  assert.match(room, /phone: Boolean\\(phone\\)/, "the debug state carries a boolean, not an attribute");
  assert.match(room, /aria-pressed=\\{phone\\}/, "the rail button still carries the state for axe");
});

test("the workbench reads a boolean, and can tell 'open' from 'pressed'", () => {
  assert.match(workbench, /phonePressed: .*=== "true"/, "the attribute is compared, not passed through");
  assert.match(workbench, /phoneOpen:/, "the world's own state is read");
});
`;

export default async function pass({ argv = process.argv } = {}) {
  return publishPatchSet({
    name: "workbench-phone",
    slug: "workbench-phone",
    consumer: "shycodelix/shycodelix-site",
    dry: argv.includes("--check"),
    write(dir) {
      const roomPath = join(dir, ROOM);
      const room = readFileSync(roomPath, "utf8");
      if (!room.includes(STATE_ANCHOR)) throw new Error(`${ROOM}: the debug state is not where this pass expects it`);
      if (!room.includes("phone: Boolean(phone)")) {
        writeFileSync(roomPath, room.replace(STATE_ANCHOR, STATE_ADDED));
      }

      const benchPath = join(dir, WORKBENCH);
      const bench = readFileSync(benchPath, "utf8");
      if (!bench.includes(OLD_PROBE) && !bench.includes("phoneOpen:")) {
        throw new Error(`${WORKBENCH}: the phone probe is not where this pass expects it`);
      }
      if (bench.includes(OLD_PROBE)) writeFileSync(benchPath, bench.replace(OLD_PROBE, NEW_PROBE));

      writeFileSync(join(dir, TEST), SITE_TEST);
    },
    gate(dir) {
      process.stdout.write(
        execFileSync(process.execPath, ["--test", TEST], { cwd: dir, encoding: "utf8" }),
      );
    },
    readme: baseReadme({
      title: "the workbench phone, and a failure that says why",
      body: `The browser check times out on \`.ow-phone\` and prints
\`phonePressed: "true"\` with \`phoneOverlays: 0\`. That says the rail button
reports itself pressed and no overlay exists; it does not say why.

**The browser flow is unproven here.** This machine cannot start a browser (the
headless shell needs \`libglib-2.0.so.0\`, and \`playwright install-deps\` needs
root, which this sandbox does not have). So this patch changes the two things
that cannot be wrong — a boolean from the world, and a probe that reads it — and
adds \`${TEST}\`, a source check that runs anywhere.

If the string was only a symptom, the site's own browser check will say so on the
next run, and the annotation will name whether the press reached the world
(\`phoneOpen: true\`) or never did.`,
    }),
  });
}
