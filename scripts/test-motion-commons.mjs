/* ---------------------------------------------------------------------------
   test-motion-commons — R-247 (R-221): the whole MIT motion-commons tree is
   vendored with its licence and a small adapter reads its reveal contract.

   Invariants:
   1. The vendored tree keeps its MIT LICENSE, pinned commit and provenance.
   2. The adapter tokens come from the vendored stylesheet, not a copy.
   3. Reveal CSS variables match motion-commons names and defaults.
   4. Motion stays on; the vendor reduced-motion block is read, not edited.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";

import {
  MOTION_COMMONS,
  motionCommonsTokens,
  motionCommonsRevealVars,
} from "../packages/avante-engine-sdk/src/motion-commons.js";

const PIN = "e933f3270498c875b23775c0d4b1b4b142dda1cb";
const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

test("vendored motion-commons keeps its MIT LICENSE, pin and provenance", () => {
  const root = new URL("../vendor/motion-commons/", import.meta.url).pathname;
  assert.ok(existsSync(`${root}LICENSE`), "vendor LICENSE exists");
  assert.ok(existsSync(`${root}NOTICE`), "vendor NOTICE exists");
  assert.equal(sha256(`${root}LICENSE`), "b67558d887dddecb5e6b23dadabb6914ae8aae896509f3ffb763519adcc0f920");
  const registry = JSON.parse(readFileSync(new URL("../registry/vendor-repos.json", import.meta.url), "utf8"));
  const entry = registry.repos.find((repo) => repo.name === "motion-commons");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  assert.match(provenance, new RegExp(PIN));
  assert.match(provenance, /MIT/);
});

test("adapter reads the reveal tokens from the vendored stylesheet", () => {
  assert.equal(MOTION_COMMONS.pin, PIN);
  assert.equal(MOTION_COMMONS.licence, "MIT");
  const tokens = motionCommonsTokens();
  assert.equal(tokens.ease, "cubic-bezier(0.22, 1, 0.36, 1)");
  assert.equal(tokens.revealDurationMs, 700);
  assert.equal(tokens.imageDurationMs, 900);
  assert.equal(tokens.reducedMotionQuery, "(prefers-reduced-motion: reduce)");
  assert.equal(tokens.focusOutline, "2px solid var(--accent, #0b5fff)");
  const css = readFileSync(new URL("../vendor/motion-commons/packages/motion/src/styles.css", import.meta.url), "utf8");
  assert.match(css, /--hf-ease: cubic-bezier\(0\.22, 1, 0\.36, 1\);/);
});

test("reveal vars use motion-commons names and reject unknown variants or bad timing", () => {
  const vars = motionCommonsRevealVars({ variant: "up", distance: 24, delay: 40, duration: 700 });
  assert.deepEqual(vars, {
    "--hf-delay": "40ms",
    "--hf-duration": "700ms",
    "--hf-x": "0px",
    "--hf-y": "24px",
    "--hf-scale": "1",
    "--hf-blur": "0px",
  });
  assert.equal(motionCommonsRevealVars({ variant: "left", distance: "2rem" })["--hf-x"], "2rem");
  assert.equal(motionCommonsRevealVars({ variant: "right", distance: 16 })["--hf-x"], "-16px");
  assert.equal(motionCommonsRevealVars({ variant: "scale" })["--hf-scale"], "0.92");
  assert.equal(motionCommonsRevealVars({ variant: "fade" })["--hf-blur"], "6px");
  assert.throws(() => motionCommonsRevealVars({ variant: "spin" }), /unknown reveal variant/);
  assert.throws(() => motionCommonsRevealVars({ duration: -1 }), /duration/);
  assert.throws(() => motionCommonsRevealVars({ delay: Number.NaN }), /delay/);
});
