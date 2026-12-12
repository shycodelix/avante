/* ---------------------------------------------------------------------------
   The media packages (@avante/media, @avante/jobs, @avante/captions,
   @avante/score) under node:test, imported from the SDK sources the way a
   surface would. Pins: zero-downscale crops, router lane order and the $0.25
   reserve, resumable checkpoints, safe-area layout and frame contrast.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";

import { cropRect, loudnormFilter, planExport } from "../packages/avante-engine-sdk/src/media.js";
import {
  createJobQueue,
  invalidateFrom,
  nextStage,
  STAGES,
} from "../packages/avante-engine-sdk/src/jobs.js";
import {
  captionContrast,
  fitsSafeArea,
  popLines,
  activeWordIndex,
} from "../packages/avante-engine-sdk/src/captions.js";
import {
  onCreditError,
  resolveModel,
  PAID_RESERVE_USD,
  scoreMoment,
} from "../packages/avante-engine-sdk/src/score.js";
import { scoreWindow } from "../packages/avante-engine-sdk/src/media-compute.js";

test("media: a crop never leaves the source and keeps a native edge", () => {
  const crop = cropRect({ width: 3840, height: 2160 }, "9:16");
  assert.equal(crop.height, 2160);
  assert.ok(crop.width <= 3840);
  assert.ok(crop.x >= 0 && crop.x + crop.width <= 3840);
  const exact = cropRect({ width: 1080, height: 1920 }, "9:16");
  assert.deepEqual([exact.width, exact.height], [1080, 1920]);
});

test("media: planExport is native-resolution with a loudnorm plan and SRT name", () => {
  const plan = planExport({ source: { width: 1280, height: 720 }, index: 2, slug: "the-bit" });
  assert.equal(plan.crop.height, 720);
  assert.equal(plan.audioFilter, loudnormFilter("tiktok"));
  assert.equal(plan.fileName, "03-the-bit.mp4");
  assert.equal(plan.subtitleName, "03-the-bit.srt");
  assert.equal(loudnormFilter(-16), "loudnorm=I=-16:TP=-1.5:LRA=11");
});

test("jobs: stages checkpoint in order and resume after the last one", async () => {
  assert.equal(nextStage([]), "ingest");
  assert.equal(nextStage(["ingest", "audio"]), "transcribe");
  assert.deepEqual(invalidateFrom(["ingest", "audio", "score"], "audio"), ["ingest"]);

  let saved = null;
  let savedKeys = [];
  const queue = createJobQueue({
    load: () => saved ?? [],
    save: (records) => {
      saved = records;
      savedKeys = records.map((r) => r.stage);
    },
  });
  await queue.runAll({
    ingest: () => "src",
    audio: () => "vad",
    transcribe: () => "words",
  });
  assert.deepEqual(savedKeys, ["ingest", "audio", "transcribe"]);
  assert.equal(queue.next(), "score");
  assert.ok(queue.records().every((r) => typeof r.durationMs === "number"));
  // A skipped (already checkpointed) stage does not rerun its work.
  let reran = false;
  await queue.run("audio", () => {
    reran = true;
  });
  assert.equal(reran, false);
  assert.deepEqual(STAGES.slice(0, 3), ["ingest", "audio", "transcribe"]);
});

test("captions: pop lines hold 3-5 words and the active word is findable", () => {
  const words = Array.from({ length: 12 }, (_, i) => ({
    text: `w${i}`,
    start: i * 0.3,
    end: i * 0.3 + 0.2,
  }));
  const lines = popLines(words, 4);
  assert.ok(lines.every((line) => line.words.length <= 5));
  assert.equal(lines.length, 3);
  assert.equal(activeWordIndex(lines[0], 0.35), 1);
  assert.equal(activeWordIndex(lines[0], 99), -1);
});

test("captions: safe area and frame-measured contrast", () => {
  assert.equal(fitsSafeArea("short", 1080, 48), true);
  assert.equal(fitsSafeArea("a very long caption line that surely overflows", 1080, 48), false);
  assert.ok(captionContrast([0, 0, 0]) > 15);
  assert.equal(captionContrast([255, 255, 255]), 1);
});

test("score: local lane first, paid only above the reserve after two QA failures", () => {
  assert.equal(resolveModel({}).lane, "local-free");
  assert.equal(resolveModel({}).effort, "high");
  assert.equal(
    resolveModel({ qaFailures: 1, paid: { model: "v/m", balanceUsd: 9 } }).lane,
    "local-free",
  );
  const escalated = resolveModel({ qaFailures: 2, paid: { model: "v/m", balanceUsd: 9 } });
  assert.equal(escalated.lane, "paid");
  assert.equal(escalated.model, "v/m");
  const withheld = resolveModel({
    qaFailures: 2,
    paid: { model: "v/m", balanceUsd: PAID_RESERVE_USD },
  });
  assert.equal(withheld.lane, "local-free");
  assert.match(withheld.reason, /reserve/);
});

test("score: offline queues escalation and a credit error falls back to free", () => {
  const queued = resolveModel({ qaFailures: 2, online: false, paid: { model: "v/m", balanceUsd: 9 } });
  assert.equal(queued.lane, "queued-offline");
  const fallback = onCreditError(
    { qaFailures: 2, paid: { model: "v/m", balanceUsd: 9 } },
    { lane: "paid" },
  );
  assert.equal(fallback.lane, "local-free");
  assert.match(fallback.reason, /fell back/);
});

test("score: scoreMoment stamps the resolution on the deterministic score", () => {
  const scored = scoreMoment(
    {
      start: 0,
      end: 30,
      words: [
        { text: "why", start: 0, end: 0.3 },
        { text: "does", start: 0.3, end: 0.6 },
        { text: "this", start: 0.6, end: 0.9 },
        { text: "haha", start: 0.9, end: 1.2 },
      ],
      speech: [{ start: 0, end: 30 }],
      nicheKeywords: ["this"],
      peakDb: -10,
    },
    { scoreWindow, routerRequest: {} },
  );
  assert.equal(scored.total, 62);
  assert.equal(scored.model.lane, "local-free");
  assert.equal(scored.model.effort, "high");
});
