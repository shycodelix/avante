import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CAPTION_DEFAULTS,
  CLIP_SCORE_BASE,
  CLIP_SIGNALS,
  MediaCompute,
  REFRAME_PRESETS,
  SAFE_ZONES,
  captionBox,
  captionLines,
  captionSrt,
  clipContext,
  CUT_SLACK,
  snapToCut,
  hookLine,
  mapPool,
  reframeCrops,
  scoreWindow,
  scoreWindows,
  withoutFillers,
} from "../packages/avante-engine-sdk/src/media-compute.js";

/** A window with every term firing, so the arithmetic is checked in one place. */
function richWindow(overrides = {}) {
  return {
    start: 0,
    end: 30,
    speech: [{ start: 0, end: 30 }],
    words: [
      { text: "why", start: 0, end: 0.3 },
      { text: "does", start: 0.3, end: 0.6 },
      { text: "this", start: 0.6, end: 0.9 },
      { text: "haha", start: 0.9, end: 1.2 },
    ],
    nicheKeywords: ["this"],
    peakDb: -10,
    ...overrides,
  };
}

test("the score is the sum of its terms over the documented base", () => {
  const result = scoreWindow(richWindow());
  const deltas = result.terms.reduce((sum, term) => sum + term.delta, 0);
  assert.equal(result.total, CLIP_SCORE_BASE + deltas);
  // 28 base + 9 platform length + 8 dense speech + 5 energy + 3 niche + 5 reaction + 4 opener
  assert.equal(result.total, 62);
});

test("each term belongs to one signal and every signal has a span", () => {
  const result = scoreWindow(richWindow());
  for (const term of result.terms) {
    assert.ok(CLIP_SIGNALS.includes(term.signal), `${term.id} -> ${term.signal}`);
  }
  const signals = new Set(result.terms.map((term) => term.signal));
  assert.deepEqual([...signals].sort(), ["hook", "pacing", "retention"]);
  // Display sub-scores are 0–100 and undefined signals sit at the neutral 50.
  for (const key of ["hook", "pacing", "retention"]) {
    assert.ok(result[key] >= 0 && result[key] <= 100, `${key} ${result[key]}`);
  }
});

test("clarity is a measurement, not a scoring term", () => {
  const bare = scoreWindow(richWindow());
  assert.equal(bare.clarity, null, "a transcript without confidences cannot claim clarity");

  const confident = scoreWindow(
    richWindow({
      words: richWindow().words.map((word) => ({ ...word, probability: 0.9 })),
    }),
  );
  assert.equal(confident.clarity, 90);
  assert.equal(confident.total, bare.total, "clarity must not move the total");
});

test("reasons read like the ones clipfarm shows, and never come back empty", () => {
  const rich = scoreWindow(richWindow());
  for (const reason of ["platform-length", "almost no dead air", "high energy", "strong opening line"]) {
    assert.ok(rich.reasons.includes(reason), `missing ${reason}`);
  }
  assert.match(rich.reasons.join(" | "), /1 niche hook words/);

  const loose = scoreWindow({ start: 0, end: 10, words: [], speech: [{ start: 0, end: 3 }] });
  assert.deepEqual(loose.reasons, ["loose pacing"], "30% speech is a loose window");

  // Between the two bands the scorer has nothing to say, and clipfarm does not
  // invent a reason: it ships the neutral line rather than an empty list.
  const middling = scoreWindow({ start: 0, end: 10, words: [], speech: [{ start: 0, end: 5 }] });
  assert.deepEqual(middling.reasons, ["solid, unremarkable pacing"]);
  assert.equal(middling.hookLine, "the clip moment at 0s");
});

test("a question in the opening is a hook term; the same words later are not", () => {
  const opening = scoreWindow({
    start: 0,
    end: 30,
    speech: [{ start: 0, end: 30 }],
    words: [{ text: "what if?", start: 0, end: 0.5 }],
  });
  assert.ok(opening.terms.some((term) => term.id === "opens-with-question"));

  const swallowed = scoreWindow({
    start: 0,
    end: 40,
    speech: [{ start: 0, end: 40 }],
    words: [{ text: "filler", start: 0, end: 0.5 }, { text: "what if?", start: 12, end: 12.5 }],
  });
  assert.ok(!swallowed.terms.some((term) => term.id === "opens-with-question"));
});

test("a window past the ceiling loses retention points and nothing else", () => {
  const long = scoreWindow({ start: 0, end: 80, speech: [{ start: 0, end: 80 }], maxSeconds: 60, words: [] });
  assert.ok(long.terms.some((term) => term.id === "over-ceiling" && term.delta === -8));
  assert.ok(!long.terms.some((term) => term.id === "platform-length"));
});

test("the total is clamped into 0–100 for a hopeless window", () => {
  const hopeless = scoreWindow({ start: 0, end: 5, speech: [], peakDb: -60, words: [] });
  assert.ok(hopeless.total >= 0 && hopeless.total <= 100);
  assert.equal(hopeless.total, 22, "28 base, -6 for loose pacing");
});

test("the hook line is word-bounded, punctuated and falls back to a timestamp", () => {
  assert.equal(hookLine("why does this work,", "gaming", 0), "why does this work…");
  assert.equal(hookLine("why does this work.", "gaming", 0), "why does this work.");
  const nine = hookLine("one two three four five six seven eight nine ten eleven twelve", "clip", 0);
  assert.equal(nine.split(" ").length, 11);
  assert.match(hookLine("", "gaming", 95), /gaming moment at 1m 35s/);
});

test("captions break on the character budget, a pause, a long line, and a full stop", () => {
  const words = [
    { text: "one", start: 0, end: 0.2 },
    { text: "two", start: 0.2, end: 0.4 },
    { text: "three.", start: 0.4, end: 0.6 },
    { text: "four", start: 0.6, end: 0.8 },
  ];
  const lines = captionLines(words);
  assert.equal(lines.length, 2, "a full stop ends the line");
  assert.equal(lines[0].text, "one two three.");
  assert.equal(lines[0].start, 0);
  assert.equal(lines[0].end, 0.6);

  const pause = captionLines([
    { text: "before", start: 0, end: 0.3 },
    { text: "after", start: 2, end: 2.3 },
  ]);
  assert.equal(pause.length, 2, "a pause past maxGap splits");

  const long = captionLines(
    [
      { text: "aaaaaaaaaa", start: 0, end: 0.3 },
      { text: "bbbbbbbbbb", start: 0.3, end: 0.6 },
    ],
    { maxChars: 12 },
  );
  assert.equal(long.length, 2);

  const slow = captionLines(
    [
      { text: "one", start: 0, end: 0.3 },
      { text: "two", start: 2.1, end: 2.4 },
    ],
    { maxGap: 5, maxSeconds: 1 },
  );
  assert.equal(slow.length, 2, "a line older than maxSeconds splits even without a pause");
});

test("captions ignore blank words and keep the documented defaults", () => {
  assert.deepEqual(CAPTION_DEFAULTS, { maxChars: 42, maxSeconds: 3.6, maxGap: 0.5 });
  const lines = captionLines([
    { text: "  ", start: 0, end: 0.1 },
    { text: " hi ", start: 0.1, end: 0.4 },
    { text: "", start: 0.4, end: 0.5 },
  ]);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].text, "hi");
  assert.deepEqual(lines[0].words, ["hi"]);
});

test("filler removal leaves meaning alone", () => {
  const cleaned = withoutFillers([
    { text: "um", start: 0, end: 0.2 },
    { text: "Um,", start: 0.2, end: 0.4 },
    { text: "this", start: 0.4, end: 0.6 },
    { text: "hmm", start: 0.6, end: 0.8 },
    { text: "works", start: 0.8, end: 1 },
  ]);
  assert.deepEqual(
    cleaned.map((word) => word.text),
    ["this", "works"],
  );
});

test("a 9:16 crop of a 16:9 source keeps full source height and never leaves the frame", () => {
  const [rect] = reframeCrops({ width: 3840, height: 2160 }, "9:16");
  assert.equal(rect.height, 2160, "crop uses the full height: no resample");
  assert.equal(rect.width, Math.round(2160 * (9 / 16)));
  assert.equal(rect.x, Math.round((3840 - rect.width) / 2));
  assert.equal(rect.mode, "crop");
});

test("an exact-aspect source is not cropped at all", () => {
  const [wide] = reframeCrops({ width: 1920, height: 1080 }, "16:9");
  assert.deepEqual(wide, { x: 0, y: 0, width: 1920, height: 1080, mode: "crop" });
  const [tall] = reframeCrops({ width: 1080, height: 1920 }, "9:16");
  assert.deepEqual(tall, { x: 0, y: 0, width: 1080, height: 1920, mode: "crop" });
});

test("the focus point slides the crop inside the source", () => {
  const left = reframeCrops({ width: 3840, height: 2160 }, "9:16", "focus-left")[0];
  const right = reframeCrops({ width: 3840, height: 2160 }, "9:16", "focus-right")[0];
  assert.ok(left.x < right.x, `${left.x} should sit left of ${right.x}`);
  assert.ok(left.x >= 0 && right.x + right.width <= 3840);
});

test("every rect from every template stays inside the source", () => {
  const sources = [
    { width: 3840, height: 2160 },
    { width: 1080, height: 1920 },
    { width: 1000, height: 1000 },
    { width: 1918, height: 1078 },
  ];
  for (const source of sources) {
    for (const preset of Object.keys(REFRAME_PRESETS)) {
      for (const aspect of Object.keys(SAFE_ZONES)) {
        for (const rect of reframeCrops(source, aspect, preset)) {
          assert.ok(rect.x >= 0 && rect.y >= 0, `${preset}/${aspect} origin`);
          assert.ok(rect.x + rect.width <= source.width, `${preset}/${aspect} width`);
          assert.ok(rect.y + rect.height <= source.height, `${preset}/${aspect} height`);
        }
      }
    }
  }
});

test("the split template returns gameplay then a facecam band at the target aspect", () => {
  const [game, cam] = reframeCrops({ width: 1920, height: 1080 }, "9:16", "split-facecam");
  assert.equal(game.y, 0);
  assert.equal(cam.y, game.height, "the bands do not overlap");
  assert.equal(game.height + cam.height, 1080);
  assert.ok(Math.abs(cam.width / cam.height - 9 / 16) < 0.01, "facecam keeps the aspect");
});

test("the backdrop template hands back the whole frame for a blurred fill", () => {
  const [rect] = reframeCrops({ width: 1920, height: 1080 }, "9:16", "blurred-backdrop");
  assert.equal(rect.mode, "fit");
  assert.equal(rect.background, "blur");
  assert.equal(rect.width, 1920);
  assert.equal(rect.height, 1080);
});

test("framing refuses a source without pixels and an unknown aspect", () => {
  assert.throws(() => reframeCrops({ width: 0, height: 0 }, "9:16"), RangeError);
  assert.throws(() => reframeCrops({ width: 1920, height: 1080 }, "5:4"), RangeError);
});

test("a caption box sits inside the safe zone for its aspect", () => {
  const box = captionBox("9:16", 1080, 1920);
  const zone = SAFE_ZONES["9:16"];
  assert.ok(box.y >= 1920 * zone.top);
  assert.ok(box.y + box.height <= 1920 * (1 - zone.bottom), "the lower third clears the caption bar");
  assert.ok(box.x >= 1080 * zone.left);
  assert.ok(box.x + box.width <= 1080 * (1 - zone.right), "the right rail stays clear");
  const centred = captionBox("9:16", 1080, 1920, "center");
  assert.ok(centred.y < box.y);
});

test("mapPool bounds concurrency, keeps order and refuses a bad limit", async () => {
  let active = 0;
  let peak = 0;
  const results = await mapPool([1, 2, 3, 4, 5, 6, 7], 3, async (value) => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active -= 1;
    return value * 2;
  });
  assert.deepEqual(results, [2, 4, 6, 8, 10, 12, 14]);
  assert.ok(peak <= 3, `peak concurrency ${peak}`);
  assert.equal(peak, 3, "the pool should actually use its limit");
  await assert.rejects(() => mapPool([1], 0, async () => 0), RangeError);
});

// --- batch scanning, SRT and the golden vector -------------------------------

const GOLDEN_WORDS = [
  { text: "why", start: 0, end: 0.3 },
  { text: "does", start: 0.3, end: 0.6 },
  { text: "this", start: 0.6, end: 0.9 },
  { text: "haha", start: 0.9, end: 1.2 },
];
const GOLDEN_SPEECH = [{ start: 0, end: 30 }];
const GOLDEN_OPTIONS = { start: 0, end: 30, nicheKeywords: ["this"], peakDb: -10 };

test("the golden vector the Rust port pins is the one the SDK returns", () => {
  // `crates/avante-engine/src/media.rs` asserts these same numbers; a change on
  // either side that moves one of them breaks a build.
  const score = scoreWindow({ ...GOLDEN_OPTIONS, words: GOLDEN_WORDS, speech: GOLDEN_SPEECH });
  assert.equal(score.total, 62);
  assert.equal(score.hook, 75);
  assert.equal(score.pacing, 86);
  assert.equal(score.retention, 76);
  assert.equal(score.hookLine, "why does this haha…");
  assert.deepEqual(score.reasons, [
    "platform-length",
    "almost no dead air",
    "high energy",
    "1 niche hook words",
    "reaction in the clip",
    "strong opening line",
  ]);
});

test("a clipContext scores a window exactly like the per-window sweep", () => {
  const context = clipContext({ words: GOLDEN_WORDS, speech: GOLDEN_SPEECH });
  const direct = scoreWindow({ ...GOLDEN_OPTIONS, words: GOLDEN_WORDS, speech: GOLDEN_SPEECH });
  const shared = scoreWindow({ ...GOLDEN_OPTIONS, context });
  assert.deepEqual(shared, direct);
});

test("clipContext sorts an out-of-order transcript and answers partial windows", () => {
  const context = clipContext({
    words: [
      { text: "second", start: 5, end: 5.4 },
      { text: "first", start: 0.5, end: 0.9 },
    ],
    speech: [
      { start: 4, end: 8 },
      { start: 0, end: 2 },
    ],
  });
  assert.deepEqual(
    context.words.map((word) => word.text),
    ["first", "second"],
  );
  const left = scoreWindow({ start: 0, end: 3, context });
  assert.equal(left.pace, 1 / 3, "only the first word is inside the window");
  assert.ok(Math.abs(left.density - 2 / 3) < 1e-9, `density ${left.density}`);
  const middle = scoreWindow({ start: 3, end: 6, context });
  assert.ok(Math.abs(middle.density - 2 / 3) < 1e-9, "the span straddles the window edge");
});

test("scoreWindows reads the transcript once and keeps window order", () => {
  const words = Array.from({ length: 200 }, (_, index) => ({
    text: index % 7 === 0 ? "haha" : "word",
    start: index * 0.5,
    end: index * 0.5 + 0.4,
  }));
  const windows = [
    { start: 0, end: 20 },
    { start: 20, end: 40 },
    { start: 40, end: 70 },
  ];
  const results = scoreWindows(windows, { words, speech: [{ start: 0, end: 100 }] });
  assert.equal(results.length, 3);
  for (const [index, result] of results.entries()) {
    assert.equal(result.start, windows[index].start);
    const alone = scoreWindow({ ...windows[index], words, speech: [{ start: 0, end: 100 }] });
    assert.deepEqual(result, alone, `window ${index} must not depend on its batch`);
  }
  // Two-element arrays are accepted so a caller can pass a Rust-shaped window.
  const pairs = scoreWindows(
    [
      [0, 20],
      [20, 40],
    ],
    { words, speech: [{ start: 0, end: 100 }] },
  );
  assert.deepEqual(
    pairs.map((result) => result.start),
    [0, 20],
  );
});

test("a 10k-word transcript scores 2,000 windows well inside a frame budget", () => {
  const words = Array.from({ length: 10_000 }, (_, index) => ({
    text: "word",
    start: index * 0.12,
    end: index * 0.12 + 0.1,
  }));
  const speech = [{ start: 0, end: 1200 }];
  const windows = Array.from({ length: 2_000 }, (_, index) => ({ start: index, end: index + 30 }));
  const context = clipContext({ words, speech });

  const started = performance.now();
  for (const window of windows) scoreWindow({ ...window, context });
  const shared = performance.now() - started;

  // The budget is deliberately loose for CI machines, and it is a ceiling, not
  // a speed claim: the shared scan is the path that must not fall back to a
  // per-window transcript sweep.
  assert.ok(shared < 500, `shared-context scan took ${shared.toFixed(1)} ms`);
});

test("an SRT is offset to the clip, numbered and monotonic", () => {
  const lines = [
    { start: 60.5, end: 61.2, text: "first", words: ["first"] },
    { start: 58.0, end: 61.4, text: "second", words: ["second"] },
    { start: 61.4, end: 62.0, text: "third", words: ["third"] },
  ];
  const srt = captionSrt(lines, 60);
  const cues = srt.trim().split("\n\n");
  assert.equal(cues.length, 3);
  assert.match(cues[0], /^1\n00:00:00,500 --> 00:00:01,200\nfirst$/);
  // The out-of-order cue is clamped to the previous end rather than rewinding.
  assert.match(cues[1], /^2\n00:00:01,200 --> 00:00:01,400\nsecond$/);
  assert.match(cues[2], /^3\n00:00:01,400 --> 00:00:02,000\nthird$/);
});

test("an SRT never prints a millisecond of 1000", () => {
  const srt = captionSrt([{ start: 0, end: 1.9999, text: "edge", words: ["edge"] }]);
  assert.match(srt, /00:00:01,999/);
  assert.doesNotMatch(srt, /,1000/);
  assert.match(captionSrt([{ start: 3705, end: 3706, text: "late", words: ["late"] }], 3700), /00:00:05,000/);
});

test("the namespace carries every function a Worker needs", () => {
  for (const name of [
    "peaks",
    "rms",
    "sceneCuts",
    "clipContext",
    "scoreWindow",
    "scoreWindows",
    "captionLines",
    "captionSrt",
    "reframeCrops",
    "mapPool",
  ]) {
    assert.equal(typeof MediaCompute[name], "function", name);
  }
  assert.ok(Object.isFrozen(MediaCompute));
});

// --- cut snapping ------------------------------------------------------------

test("an edge snaps to the nearest cut inside the slack, and keeps itself otherwise", () => {
  assert.equal(snapToCut([4, 12.5, 30], 12.4), 12.5);
  assert.equal(snapToCut([4, 12.5, 30], 12.0), null, "half a second away is not a cut");
  assert.equal(snapToCut([10, 10.2], 10.15), 10.2, "the nearest wins, not the first");
  assert.equal(snapToCut([4], 4, 0), null, "no slack is no snap");
  assert.equal(snapToCut([], 1), null);
  assert.equal(CUT_SLACK, 0.24, "the slack the Rust port uses");
});

test("a clip built on both cuts earns pacing, and one loose end does not", () => {
  const words = [{ text: "hello", start: 10, end: 10.4 }];
  const speech = [{ start: 10, end: 30 }];
  const built = scoreWindow({ start: 10, end: 30, words, speech, pacingSignals: [10.05, 20, 29.9] });
  assert.ok(built.terms.some((term) => term.id === "built-cuts"));
  assert.ok(built.reasons.includes("beats built into the edit"));

  const loose = scoreWindow({ start: 10, end: 30, words, speech, pacingSignals: [10.05, 20] });
  assert.ok(!loose.terms.some((term) => term.id === "built-cuts"), "a loose end is a loose cut");
  assert.equal(built.total - loose.total, 5, "the built cut is worth exactly its five points");
});

test("a shared context answers every window edge the same as the sweep does", () => {
  // Exhaustive on purpose: the only thing that failed here before was a window
  // whose edges split speech spans, and that is exactly the case a batch hits.
  const spans = [
    { start: 0, end: 5 },
    { start: 8, end: 12 },
    { start: 20, end: 25 },
    { start: 26, end: 27 },
  ];
  const context = clipContext({ words: [], speech: spans });
  const direct = (start, end) => {
    let total = 0;
    for (const span of spans) total += Math.max(0, Math.min(span.end, end) - Math.max(span.start, start));
    return Math.min(1, Math.max(0, total / (end - start)));
  };
  for (let start = 0; start < 30; start += 0.5) {
    for (let end = start + 0.5; end <= 31; end += 0.5) {
      const shared = scoreWindow({ start, end, context }).density;
      assert.ok(Math.abs(shared - direct(start, end)) < 1e-9, `${start}..${end}: ${shared}`);
    }
  }
});

test("the prefix sum agrees with the span walk even where spans overlap", () => {
  // The scan now answers a window's speech in one subtraction, which is only
  // allowed to be an optimisation: the Rust scorer sums the raw spans, overlaps
  // and all, so a window that swallows a span or opens inside two of them has
  // to come back with the same number the walk gives.
  const spans = [
    { start: 2, end: 9 },
    { start: 6, end: 11 }, // overlaps the span above
    { start: 7, end: 30 }, // swallows most of the grid
    { start: 12, end: 12.5 },
    { start: 12.2, end: 13 },
  ];
  const context = clipContext({ words: [], speech: spans });
  const direct = (start, end) => {
    let total = 0;
    for (const span of spans) total += Math.max(0, Math.min(span.end, end) - Math.max(span.start, start));
    return Math.min(1, Math.max(0, total / (end - start)));
  };
  for (let start = 0; start < 32; start += 0.25) {
    for (let end = start + 0.25; end <= 33; end += 0.25) {
      const shared = scoreWindow({ start, end, context }).density;
      assert.ok(Math.abs(shared - direct(start, end)) < 1e-9, `${start}..${end}: ${shared}`);
    }
  }

  // Spans handed over out of order.
  const messy = [
    { start: 9, end: 12 },
    { start: 4, end: 9 },
    { start: 0, end: 1 },
    { start: 4.5, end: 20 },
  ];
  const shuffled = clipContext({ words: [], speech: messy });
  let seed = 7;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let trial = 0; trial < 300; trial += 1) {
    const start = random() * 20;
    const end = start + 0.5 + random() * 14;
    const expected = messy.reduce(
      (sum, span) => sum + Math.max(0, Math.min(span.end, end) - Math.max(span.start, start)),
      0,
    );
    const { density } = scoreWindow({ start, end, context: shuffled });
    assert.ok(
      Math.abs(density - Math.min(1, Math.max(0, expected / (end - start)))) < 1e-9,
      `trial ${trial} ${start}..${end}`,
    );
  }
});

test("a profile cadence adds a pacing term only for the pace it describes", () => {
  const words = [{ text: "fast", start: 0, end: 0.3 }];
  const fast = scoreWindow({ start: 0, end: 6, words, cutEvery: 6 });
  assert.ok(fast.terms.some((term) => term.id === "profile-cadence"));
  assert.ok(fast.reasons.includes("faster than 6s cuts"));

  const slow = scoreWindow({ start: 0, end: 40, words, cutEvery: 6 });
  assert.ok(!slow.terms.some((term) => term.id === "profile-cadence"));

  const none = scoreWindow({ start: 0, end: 6, words });
  assert.ok(!none.terms.some((term) => term.id === "profile-cadence"), "no profile claims nothing");
  assert.equal(fast.total - none.total, 4, "the cadence term is worth its four points");
});
