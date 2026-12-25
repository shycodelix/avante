#!/usr/bin/env node
/* R-429: foldText never ends on a lone surrogate.
   Before the fix a 72-unit slice cut a surrogate pair and left a high surrogate. */
import test from "node:test";
import assert from "node:assert/strict";
import { foldText } from "../packages/avante-engine-sdk/src/thread.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const loneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

test("R-429 invariant: an emoji at the 72-unit fold cut stays whole", () => {
  const text = "a".repeat(71) + "😀" + " tail";
  const out = foldText([{ day: "2026-12-24", who: "buffy", role: "assistant", text }]);
  assert.doesNotMatch(out, loneSurrogate);
  assert.ok(out.includes(`${"a".repeat(71)}…`));
});

test("R-429 property: seeded foldText never emits a lone surrogate", () => {
  const rng = seeded(45);
  const alphabet = ["a", "b", " ", "é", "😀", "🚀", "\n", "\t"];
  for (let round = 0; round < 120; round += 1) {
    const count = 1 + Math.floor(rng() * 4);
    const turns = [];
    for (let i = 0; i < count; i += 1) {
      const length = Math.floor(rng() * 130);
      let text = "";
      for (let j = 0; j < length; j += 1) text += alphabet[Math.floor(rng() * alphabet.length)];
      turns.push({ day: "2026-12-24", who: i % 2 ? "andy" : "buffy", role: i % 2 ? "user" : "assistant", text });
    }
    const out = foldText(turns);
    assert.doesNotMatch(out, loneSurrogate, `round ${round}: ${JSON.stringify(out)}`);
  }
});
