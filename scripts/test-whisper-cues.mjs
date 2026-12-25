/* ---------------------------------------------------------------------------
   test-whisper-cues — R-383 offline caption cue ordering and tiny spans.

   Fail-before at 03b59551: overlapping segments [1000,5000] then [1500,2500]
   emit VTT starts that go backwards after the first segment splits, and a 1ms
   segment with several words splits into zero-duration serialized cues.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";

import {
  parseWhisperJson,
  segmentsToCues,
  toSrt,
  toVtt,
} from "../packages/avante-engine-sdk/src/whisper.js";
import * as embedded from "../packages/avante-embedded/src/whisper.js";

const words = (text) => String(text).trim().split(/\s+/).filter(Boolean);
const STAMP = /(\d{2}):(\d{2}):(\d{2})[.,](\d{3}) --> (\d{2}):(\d{2}):(\d{2})[.,](\d{3})/g;
const toMs = (h, m, s, ms) => (Number(h) * 3600 + Number(m) * 60 + Number(s)) * 1000 + Number(ms);
function serializedPairs(text) {
  return [...String(text).matchAll(STAMP)].map((match) => [
    toMs(match[1], match[2], match[3], match[4]),
    toMs(match[5], match[6], match[7], match[8]),
  ]);
}

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

test("R-383 fail-before replay: overlapping long then short segment never emits descending VTT starts", () => {
  const raw = {
    segments: [
      { offsets: { from: 1000, to: 5000 }, text: "alpha beta gamma delta epsilon zeta eta theta iota kappa" },
      { offsets: { from: 1500, to: 2500 }, text: "second" },
    ],
  };
  const parsed = parseWhisperJson(raw);
  const cues = segmentsToCues(parsed, { maxChars: 12, maxDuration: 5 });
  assert.ok(cues.length >= 1);
  assert.deepEqual(words(cues.map((cue) => cue.text).join(" ")), words(parsed.map((segment) => segment.text).join(" ")));

  const vtt = toVtt(cues);
  const pairs = serializedPairs(vtt);
  assert.equal(pairs.length, cues.length);
  for (let i = 0; i < pairs.length; i += 1) {
    assert.ok(pairs[i][1] > pairs[i][0], `cue ${i} has no positive millisecond duration`);
    if (i > 0) {
      assert.ok(pairs[i][0] >= pairs[i - 1][0], `cue ${i} start went backwards: ${pairs[i][0]} < ${pairs[i - 1][0]}`);
      assert.ok(pairs[i][0] >= pairs[i - 1][1], `cue ${i} overlaps the previous cue`);
    }
  }
  assert.ok(pairs.at(-1)[1] <= 5000, "overlap fix must not invent time past the merged envelope");
});

test("R-383 fail-before tiny span: a 1ms long segment coalesces instead of emitting zero-duration cues", () => {
  const parsed = parseWhisperJson({
    segments: [{ offsets: { from: 1000, to: 1001 }, text: "one two three four five six seven eight nine ten" }],
  });
  const cues = segmentsToCues(parsed, { maxChars: 8, maxDuration: 5 });
  assert.equal(cues.length, 1, "impossible split must coalesce into one cue");
  assert.equal(cues[0].start, 1);
  assert.equal(cues[0].end, 1.001);
  assert.deepEqual(words(cues[0].text), words("one two three four five six seven eight nine ten"));
  const srt = toSrt(cues);
  assert.match(srt, /00:00:01,000 --> 00:00:01,001/);
  const pairs = serializedPairs(srt);
  assert.deepEqual(pairs, [[1000, 1001]]);
});

test("R-383 preserves valid original timing and legacy seconds", () => {
  const legacy = parseWhisperJson({
    segments: [
      { start: 0.125, end: 1.375, text: "legacy one" },
      { start: 2, end: 3, text: "second" },
    ],
  });
  assert.deepEqual(legacy, [
    { start: 0.125, end: 1.375, text: "legacy one" },
    { start: 2, end: 3, text: "second" },
  ]);
  const cues = segmentsToCues(legacy, { maxChars: 42, maxDuration: 5 });
  assert.deepEqual(cues, [
    { start: 0.125, end: 1.375, text: "legacy one" },
    { start: 2, end: 3, text: "second" },
  ]);
  assert.equal(
    toSrt(cues),
    "1\n00:00:00,125 --> 00:00:01,375\nlegacy one\n\n2\n00:00:02,000 --> 00:00:03,000\nsecond\n",
  );

  const split = segmentsToCues([{ start: 1, end: 3, text: "one two three four" }], { maxChars: 8, maxDuration: 5 });
  assert.ok(split.length > 1, "healthy split still splits");
  assert.equal(split[0].start, 1);
  assert.equal(split.at(-1).end, 3);
  assert.deepEqual(words(split.map((cue) => cue.text).join(" ")), words("one two three four"));
});

test("property: any overlap, tiny span and split keeps words, nondecreasing starts and positive serialized durations", () => {
  const rng = seeded(20261223);
  const vocabulary = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet"];
  for (let round = 0; round < 200; round += 1) {
    const count = 1 + Math.floor(rng() * 6);
    const segments = [];
    for (let i = 0; i < count; i += 1) {
      const start = Math.floor(rng() * 3000);
      const duration = 1 + Math.floor(rng() * 1200);
      const wordCount = 1 + Math.floor(rng() * 10);
      const text = Array.from({ length: wordCount }, () => vocabulary[Math.floor(rng() * vocabulary.length)]).join(" ");
      segments.push({ offsets: { from: start, to: start + duration }, text });
    }
    const parsed = parseWhisperJson({ segments });
    const expected = words(parsed.map((segment) => segment.text).join(" "));
    const maxChars = 8 + Math.floor(rng() * 18);
    const maxDuration = 0.5 + rng() * 2;
    const cues = segmentsToCues(parsed, { maxChars, maxDuration });
    assert.ok(cues.length >= 1, `round ${round}: no cues`);
    assert.deepEqual(words(cues.map((cue) => cue.text).join(" ")), expected, `round ${round}: words changed or reordered`);
    for (const output of [toSrt(cues), toVtt(cues)]) {
      const pairs = serializedPairs(output);
      assert.equal(pairs.length, cues.length, `round ${round}: serialized cue count differs`);
      for (let i = 0; i < pairs.length; i += 1) {
        assert.ok(pairs[i][1] > pairs[i][0], `round ${round}: cue ${i} is zero-duration or reversed`);
        if (i > 0) {
          assert.ok(pairs[i][0] >= pairs[i - 1][0], `round ${round}: cue ${i} start descends`);
          assert.ok(pairs[i][0] >= pairs[i - 1][1], `round ${round}: cue ${i} overlaps backwards`);
        }
      }
    }
  }
});

test("R-383 embedded caption mirror matches the SDK for overlap and tiny spans", () => {
  const raw = {
    segments: [
      { offsets: { from: 1000, to: 5000 }, text: "alpha beta gamma delta epsilon zeta eta theta iota kappa" },
      { offsets: { from: 1500, to: 2500 }, text: "second" },
      { offsets: { from: 1500, to: 1501 }, text: "tiny one two three four five six seven eight" },
    ],
  };
  const sdkCues = segmentsToCues(parseWhisperJson(raw), { maxChars: 12, maxDuration: 5 });
  const embeddedCues = embedded.segmentsToCues(embedded.parseWhisperJson(raw), { maxChars: 12, maxDuration: 5 });
  assert.deepEqual(embeddedCues, sdkCues);
  assert.equal(embedded.toVtt(embeddedCues), toVtt(sdkCues));
});

const captionImplementations = [
  ["SDK", { segmentsToCues, toSrt, toVtt }],
  ["embedded", embedded],
];

function assertCaptionEnvelope(api, cues, start, end) {
  for (const output of [api.toSrt(cues), api.toVtt(cues)]) {
    const pairs = serializedPairs(output);
    assert.equal(pairs.length, cues.length);
    assert.equal(pairs[0][0], start);
    assert.equal(pairs.at(-1)[1], end);
    for (let i = 0; i < pairs.length; i += 1) {
      assert.ok(pairs[i][1] > pairs[i][0], "every cue has positive duration");
      if (i) assert.ok(pairs[i][0] >= pairs[i - 1][1], "cues remain ordered and nonoverlapping");
    }
  }
}

for (const [name, api] of captionImplementations) {
  test("R-430 " + name + ": tiny cue keeps normalized text at zero-width breaks (8/default42)", () => {
    for (const [text, options] of [
      ["Kanda\u200BAfterlight", { maxChars: 8 }],
      ["x".repeat(38) + "\u200BAfterlight", {}],
      [" \tKanda\u200BAfterlight   now  ", { maxChars: 8 }],
    ]) {
      const normalized = text.replace(/\s+/g, " ").trim();
      const cues = api.segmentsToCues([{ offsets: { from: 1000, to: 1001 }, text }], options);
      assert.deepEqual(cues, [{ start: 1, end: 1.001, text: normalized }]);
      assertCaptionEnvelope(api, cues, 1000, 1001);
      assert.ok(api.toSrt(cues).includes("\n" + normalized + "\n"));
      assert.ok(api.toVtt(cues).includes("\n" + normalized + "\n"));
    }
  });

  test("R-430 " + name + ": sufficient time wraps at normalized whitespace but never inside zero-width compound", () => {
    const compound = "Kanda\u200BAfterlight";
    const longCompound = "x".repeat(38) + "\u200BAfterlight";
    for (const [text, options, expected] of [
      ["hi  " + compound + "\t now ", { maxChars: 8 }, ["hi", compound, "now"]],
      ["hi " + longCompound + " now", {}, ["hi", longCompound, "now"]],
      [compound, { maxChars: 8 }, [compound]],
      ["one two three four", { maxChars: 8 }, ["one two", "three", "four"]],
      ["aaaaaaa😀xyz", { maxChars: 8 }, ["aaaaaaa😀xyz"]],
    ]) {
      const cues = api.segmentsToCues([{ offsets: { from: 1000, to: 3000 }, text }], options);
      assert.deepEqual(cues.map(cue => cue.text), expected);
      assert.equal(cues.map(cue => cue.text).join(" "), text.replace(/\s+/g, " ").trim());
      for (const cue of cues) assert.equal(cue.text.isWellFormed(), true);
      assertCaptionEnvelope(api, cues, 1000, 3000);
    }
  });
}
