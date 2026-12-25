#!/usr/bin/env node
/* R-431: summarizeFeed stays within max and never ends on a lone surrogate.
   Before the fix a 160-character summary with an emoji at the cut kept the
   high surrogate and pointed it at the ellipsis. */
import test from "node:test";
import assert from "node:assert/strict";
import { summarizeFeed } from "../packages/avante-engine-sdk/src/feeds.js";

const loneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

test("R-431 invariant: an emoji at the feed summary cut stays whole", () => {
  const text = "a".repeat(158) + "😀" + " tail";
  const out = summarizeFeed(text);
  assert.equal(out.length, 159);
  assert.equal(out, `${"a".repeat(158)}…`);
  assert.doesNotMatch(out, loneSurrogate);
});

test("R-431 property: a seeded emoji at every summary cut never leaves a lone surrogate", () => {
  for (let max = 8; max <= 180; max += 1) {
    const text = `${"a".repeat(max - 2)}😀 tail`;
    const out = summarizeFeed(text, max);
    assert.ok(out.length <= max, `max ${max}, got ${out.length}`);
    assert.equal(out, `${"a".repeat(max - 2)}…`, `max ${max}`);
    assert.doesNotMatch(out, loneSurrogate, `max ${max}`);
  }
});
