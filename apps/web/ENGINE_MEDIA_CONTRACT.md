# Engine media contract

How any Avante surface gets a clipper or a caption renderer in a few lines.
Implemented by clipfarm (`clipfarm-core`), mirrored in the SDK packages
`@avante/media`, `@avante/jobs`, `@avante/captions`, `@avante/score`
(`packages/avante-engine-sdk/src/{media,jobs,captions,score}.js`).

## 1. Score moments through the router (never a bare API call)

```js
import { scoreMoment, resolveModel } from "@avante/score";
import { scoreWindow } from "@avante/media-compute";

const scored = scoreMoment(
  { start: 12, end: 42, words, speech, nicheKeywords: ["story"] },
  { scoreWindow, routerRequest: { paid: null, online: true } },
);
// scored.model = { lane: "local-free", model: "clipfarm-heuristic",
//                  effort: "high", reason: "local lane first (engine lane order)" }
```

Lane order: local-free first; paid only after two QA failures **and** a
balance above the $0.25 reserve; a credit error falls back to free; offline
queues. Scoring effort is `high`; the resolved lane/model/effort are recorded
on every pick and shown in the UI.

## 2. Run resumable stages

```js
import { createJobQueue } from "@avante/jobs";

const queue = createJobQueue({
  load: () => readJobFile(),
  save: (records) => writeJobFile(records), // awaited after every stage
});
await queue.resume();
await queue.runAll({
  audio: () => detectSpeech(source),
  transcribe: () => transcribe(source),
  score: () => scoreMoments(),
});
console.log(queue.next()); // first unfinished stage, or null
```

Stages: `ingest → audio → transcribe → score → cut → reframe → captions →
loudness`. Effort: minimal (ingest/loudness/export), low (captions/audio),
balanced (cut/reframe), high (score). A crash resumes after the last
checkpoint; `queue.invalidate("transcribe")` drops a stage and all after it.

## 3. Plan an export (native resolution, always)

```js
import { planExport } from "@avante/media";

const plan = planExport({
  source: { width: 3840, height: 2160 },
  aspect: "9:16",
  focus: { x: 0.5, y: 0.5 },
  platform: "tiktok",
  index: 0,
  slug: "the-money-part",
});
// plan.crop = { x, y, width: 1214, height: 2160 } — inside the source, never scaled
// plan.audioFilter = "loudnorm=I=-14:TP=-1.5:LRA=11"
// plan.fileName = "01-the-money-part.mp4", plan.subtitleName = "01-the-money-part.srt"
```

Native hosts (clipfarm/FFmpeg) execute the plan; browsers preview with the
same maths. Previews may render at DPR 1 for speed — exports never downscale.

## 4. Lay out and gate captions

```js
import { popLines, fitsSafeArea, captionContrast } from "@avante/captions";

const lines = popLines(words, 4); // 3–5 words/line, current word highlighted
const ok = lines.every((line) => fitsSafeArea(line.text, 1080, 48));
const ratio = captionContrast(meanFrameRgb); // measured on the frame, ≥ 3:1 to pass
```

## 5. Native (Rust) surfaces

clipfarm-core mirrors this contract: `router::Router`, `jobs::StageRecord`,
`model::Aspect::crop_rect`, `captions::{pop_lines,to_ass,fits_safe_area}`,
`qa::check_clip`. The scoring table is golden-pinned Rust ↔ JS ↔ clipfarm
(`crates/avante-engine/tests/fixtures/media-golden.json`).

## Gates

- `scripts/check-licences.mjs` — every adopted file needs a licence entry.
- `scripts/check-media.mjs` — fails on a downscaled export plan, a caption
  outside the safe area, or an adopted file with no licence entry.
