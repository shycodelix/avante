import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  CAPTION_DEFAULTS,
  captionLines,
  reframeCrops,
  scoreWindow,
} from "../packages/avante-engine-sdk/src/media-compute.js";

/**
 * The fixture `crates/avante-engine/src/media.rs` reads too.
 *
 * One file, both languages: a term, a reason, a caption break or a rounding rule
 * that moves on either side fails a build on the other. Two ports of one table
 * stay one table only while they answer the same recorded numbers.
 */
const FIXTURE = JSON.parse(
  readFileSync(
    new URL("../crates/avante-engine/tests/fixtures/media-golden.json", import.meta.url),
    "utf8",
  ),
);

const score = () => scoreWindow(FIXTURE.window);

test("the SDK answers the shared fixture's total and sub-scores", () => {
  const result = score();
  assert.equal(result.total, FIXTURE.expected.total);
  assert.equal(result.hook, FIXTURE.expected.hook);
  assert.equal(result.pacing, FIXTURE.expected.pacing);
  assert.equal(result.retention, FIXTURE.expected.retention);
  assert.equal(result.clarity, FIXTURE.expected.clarity, "no word carries a confidence");
  assert.equal(result.hookLine, FIXTURE.expected.hookLine);
  assert.deepEqual(result.reasons, FIXTURE.expected.reasons);
});

test("the SDK fires the fixture's terms in the fixture's order", () => {
  assert.deepEqual(score().terms, FIXTURE.expected.terms);
  // The recorded terms have to explain the recorded total, or the fixture is
  // only two numbers that happen to agree.
  const deltas = FIXTURE.expected.terms.reduce((sum, term) => sum + term.delta, 0);
  assert.equal(FIXTURE.expected.total, 28 + deltas);
});

test("the SDK breaks the fixture's captions the same way", () => {
  const lines = captionLines(
    FIXTURE.window.words,
    {
      maxChars: CAPTION_DEFAULTS.maxChars,
      maxSeconds: CAPTION_DEFAULTS.maxSeconds,
      maxGap: CAPTION_DEFAULTS.maxGap,
    },
  );
  assert.deepEqual(lines, FIXTURE.expected.captions);
});

test("the SDK frames the fixture's crop inside the source", () => {
  const [rect] = reframeCrops({ width: 3840, height: 2160 }, "9:16");
  const want = FIXTURE.expected.crop[0];
  assert.equal(rect.x, want.x);
  assert.equal(rect.y, want.y);
  assert.equal(rect.width, want.width);
  assert.equal(rect.height, want.height);
  assert.equal(rect.height, 2160, "a crop keeps the source's full height");
  assert.ok(rect.x >= 0 && rect.x + rect.width <= 3840, "a crop never leaves the source");
});
