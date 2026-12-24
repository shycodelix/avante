#!/usr/bin/env node
/* R-428: every chunkMarkdown chunk stays within its cap.
   Before the fix a single long line was returned whole (1000 > 120), because
   the loop only checked the next line, never the line itself. */
import test from "node:test";
import assert from "node:assert/strict";
import { chunkMarkdown } from "../packages/avante-engine-sdk/src/ava-index.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const loneEdge = /^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/;

test("R-428 invariant: long lines are hard-split to the cap and no surrogate pair is cut", () => {
  for (const cap of [12, 20, 64, 120]) {
    const text = "😀".repeat(cap * 2 + 3) + "é".repeat(13);
    const chunks = chunkMarkdown(`# Long\n\n${text}`, { cap });
    assert.ok(chunks.length > 1, `expected multiple chunks for cap ${cap}`);
    for (const chunk of chunks) {
      assert.ok(chunk.text.length <= cap, `chunk ${chunk.text.length} > cap ${cap}`);
      assert.ok(chunk.text.length > 0, "chunk is not empty");
      assert.doesNotMatch(chunk.text, loneEdge, "chunk edge is not a lone surrogate");
      assert.equal(chunk.title, "Long");
    }
    assert.equal(chunks.map((chunk) => chunk.text).join(""), text, "long line text is preserved");
  }
});

test("R-428 property: seeded Markdown never yields a chunk over cap or a lone surrogate edge", () => {
  const rng = seeded(44);
  const alphabet = ["a", "b", " ", "\n", "é", "😀", "#", "-", "\t", "z"];
  for (let i = 0; i < 80; i += 1) {
    const cap = 16 + Math.floor(rng() * 120);
    const length = Math.floor(rng() * 500);
    let line = "";
    for (let j = 0; j < length; j += 1) line += alphabet[Math.floor(rng() * alphabet.length)];
    const text = `# Doc ${i}\n\n${line}\n\nshort block text here`;
    for (const chunk of chunkMarkdown(text, { cap })) {
      assert.ok(chunk.text.length <= cap, `cap ${cap}, got ${chunk.text.length}: ${JSON.stringify(chunk.text.slice(0, 80))}`);
      assert.ok(chunk.text.length > 0, "chunk is not empty");
      assert.doesNotMatch(chunk.text, loneEdge, "chunk edge is not a lone surrogate");
    }
  }
});
