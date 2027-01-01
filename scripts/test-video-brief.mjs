import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdtempSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  handleVideoRequest,
  parseVideoRequest,
  planVideoJob,
} from "../packages/avante-engine-sdk/src/video-edit.js";
import {
  createEdlHistory,
  normalizePlan,
  diffPlans,
} from "../packages/avante-engine-sdk/src/edl.js";

function fakeQueue() {
  const jobs = [];
  return {
    jobs,
    entries: 0,
    runs: 0,
    enqueue(request) {
      this.entries += 1;
      const job = {
        id: `vid-${this.entries}`,
        kind: request.kind,
        source: request.source,
        instruction: request.instruction,
        args: request.args,
        status: "queued",
        progress: 0,
        statusLine: "queued",
        metrics: null,
        plan: null,
        logs: [],
      };
      jobs.push(job);
      return job;
    },
    async run(id) {
      this.runs += 1;
      const job = jobs.find((entry) => entry.id === id);
      if (job) job.status = "done";
      return job;
    },
    list() { return jobs; },
    get(id) { return jobs.find((entry) => entry.id === id) || null; },
    cancel() { return { ok: false, job: null, line: "" }; },
    status() { return ""; },
  };
}

test("R-401: explicit draft intent wins before mutation parse; no queue, no run, no output file", async () => {
  const queue = fakeQueue();
  const result = await handleVideoRequest({
    text: "Make me a clip plan, only a draft, no export",
    attachments: ["/tmp/synthetic-clip.mp4"],
  }, { queue });
  assert.equal(result.draft, true, "draft intent must be recognised before clip mutation");
  assert.match(result.draftId, /^draft-[A-Za-z0-9_-]{21}$/);
  assert.equal(result.rendered, false);
  assert.equal(result.uploaded, false);
  assert.equal(result.posted, false);
  assert.equal(result.output || "", "");
  assert.equal(result.job, null);
  assert.equal(queue.entries, 0, "draft must not enqueue");
  assert.equal(queue.runs, 0, "draft must not run");
  assert.equal(queue.list().length, 0);
});

test("R-401: explicit authorized edit still enqueues exactly once", async () => {
  const queue = fakeQueue();
  const result = await handleVideoRequest("/edit /tmp/clip.mp4 make it 30 seconds", { queue, run: false });
  assert.equal(result.ok, true);
  assert.equal(result.draft, undefined);
  assert.equal(queue.entries, 1);
  assert.equal(queue.runs, 0);
  assert.equal(result.job.status, "queued");
});

test("R-401: read-only and no-render variants also stay drafts", () => {
  for (const text of [
    "edit this video /tmp/clip.mp4, read-only",
    "clip /tmp/clip.mp4 do not export",
    "make me a clip from this video, just a draft",
  ]) {
    const request = parseVideoRequest(text);
    assert.ok(request, text);
    assert.equal(request.draft, true, text);
    assert.equal(request.kind, "draft", text);
  }
  const ordinary = parseVideoRequest("/clip /tmp/clip.mp4 make 2 clips");
  assert.equal(ordinary.kind, "clip");
  assert.notEqual(ordinary.draft, true);
});

test("R-401: EDL validates inverted, out-of-source and bad timeline spans before apply", async () => {
  let validatePlan;
  try {
    ({ validatePlan } = await import("../packages/avante-engine-sdk/src/edl.js"));
  } catch {
    validatePlan = null;
  }
  assert.equal(typeof validatePlan, "function", "validatePlan must exist");
  assert.throws(() => validatePlan({ clips: [{ start: 10, end: 5 }] }, { sourceDuration: 60 }), /inverted|start/i);
  assert.throws(() => validatePlan({ clips: [{ start: 55, end: 65 }] }, { sourceDuration: 60 }), /source/i);
  assert.throws(() => validatePlan({ cuts: [{ sourceIn: 0, sourceOut: 5, timelineIn: 10, timelineOut: 8 }] }, { sourceDuration: 60, timelineDuration: 60 }), /timeline/i);
  assert.equal(validatePlan({ clips: [{ start: 20, end: 24 }] }, { sourceDuration: 60 }).ok, true);

  const history = createEdlHistory({
    initial: { clips: [{ id: "c1", start: 20, end: 24, thumbnail: "/tmp/a.png" }] },
    sourceDuration: 60,
  });
  assert.throws(() => history.commit("bad span", { clips: [{ id: "c1", start: 20, end: 70 }] }), /source|invalid/i);
  assert.equal(history.current().clips[0].end, 24, "invalid plan must not apply");
  assert.equal(history.depth().undo, 0);
  assert.throws(() => history.edit("invert", (draft) => {
    draft.clips[0].start = 24;
    draft.clips[0].end = 20;
  }), /inverted|start/i);
  assert.equal(history.current().clips[0].start, 20, "invalid edit must not apply");
});

test("R-401: thumbnail path is volatile; creative selection has separate undo/redo", async () => {
  let setThumbnailSelection;
  try {
    ({ setThumbnailSelection } = await import("../packages/avante-engine-sdk/src/edl.js"));
  } catch {
    setThumbnailSelection = null;
  }
  assert.equal(typeof setThumbnailSelection, "function", "setThumbnailSelection must exist");
  const initial = { source: { path: "fixture://lighting.mp4" }, clips: [{ id: "c1", start: 20, end: 24, thumbnail: "/tmp/a.png" }] };
  const history = createEdlHistory({ initial, sourceDuration: 60 });
  const pathOnly = {
    source: initial.source,
    clips: [{ id: "c1", start: 20, end: 24, thumbnail: "/tmp/b.png" }],
  };
  const noop = history.commit("new thumbnail path", pathOnly);
  assert.equal(noop.changed, false, "changing only volatile thumbnail path records no undo");
  assert.equal(history.depth().undo, 0);

  const selected = setThumbnailSelection(initial, {
    clipId: "c1",
    asset: "fixture://lighting.mp4",
    sourceTime: 22.5,
    timeAxis: "source",
  });
  assert.deepEqual(selected.creative.thumbnailSelections[0], {
    clipId: "c1",
    asset: "fixture://lighting.mp4",
    sourceTime: 22.5,
    timeAxis: "source",
  });
  assert.equal(initial.creative, undefined, "selection helper must not mutate input");
  const committed = history.commit("choose thumbnail frame", selected);
  assert.equal(committed.changed, true);
  assert.equal(history.current().creative.thumbnailSelections[0].sourceTime, 22.5);
  assert.equal(history.undo().ok, true);
  assert.equal(history.current().creative, undefined);
  assert.equal(history.redo().ok, true);
  assert.equal(history.current().creative.thumbnailSelections[0].sourceTime, 22.5);
  assert.throws(() => setThumbnailSelection(initial, {
    clipId: "c1", asset: "fixture://lighting.mp4", sourceTime: 22.5,
  }), /timeAxis/i);
  assert.throws(() => setThumbnailSelection(initial, {
    clipId: "missing", asset: "fixture://lighting.mp4", sourceTime: 22.5, timeAxis: "source",
  }), /clip/i);
});

test("R-401: frame mapping uses clip in-point for two distinct source frames; rejects ambiguous and out-of-range", async () => {
  let frameTimeForClip;
  try {
    ({ frameTimeForClip } = await import("../packages/avante-engine-sdk/src/video-edit.js"));
  } catch {
    frameTimeForClip = null;
  }
  assert.equal(typeof frameTimeForClip, "function", "frameTimeForClip must exist");
  const project = {
    clips: [
      { id: "c1", start: 20, end: 24 },
      { id: "c2", start: 30, end: 34 },
    ],
  };
  assert.equal(frameTimeForClip(project, { clipId: "c1", sourceTime: 20.5, timeAxis: "source" }), 0.5);
  assert.equal(frameTimeForClip(project, { clipId: "c1", sourceTime: 22.5, timeAxis: "source" }), 2.5);
  assert.notEqual(
    frameTimeForClip(project, { clipId: "c1", sourceTime: 20.5, timeAxis: "source" }),
    frameTimeForClip(project, { clipId: "c1", sourceTime: 22.5, timeAxis: "source" }),
  );
  assert.equal(frameTimeForClip(project, { clipId: "c2", sourceTime: 31, timeAxis: "source" }), 1);
  assert.throws(() => frameTimeForClip(project, { sourceTime: 22.5, timeAxis: "source" }), /ambiguous|clip/i);
  assert.throws(() => frameTimeForClip(project, { clipId: "c1", sourceTime: 25, timeAxis: "source" }), /out-of-range|out of range/i);
  assert.throws(() => frameTimeForClip({ clips: [{ id: "c1", start: 20, end: 24, speed: 2 }] }, { clipId: "c1", sourceTime: 22, timeAxis: "source" }), /retim|ambiguous/i);
  assert.throws(() => frameTimeForClip({ clips: [{ id: "c1", start: 20, end: 24, transition: "fade" }] }, { clipId: "c1", sourceTime: 22, timeAxis: "source" }), /transition|ambiguous/i);
  assert.throws(() => frameTimeForClip(project, { clipId: "c1", sourceTime: 22, timeAxis: "timeline" }), /timeAxis/i);

  const selectedProject = { id: "project-1", source: { path: "/tmp/in.mp4" }, clips: [project.clips[0]] };
  const request = {
    ...parseVideoRequest("/clip /tmp/in.mp4 thumbnail"),
    projectId: selectedProject.id,
    creativeSelection: { clipId: "c1", asset: "/tmp/in.mp4", sourceTime: 22.5, timeAxis: "source" },
  };
  const plan = planVideoJob(request, { outDir: "/tmp/out", projectId: selectedProject.id, project: selectedProject });
  const frame = plan.steps.find((step) => step.argv[0] === "frame");
  assert.ok(frame, "thumbnail frame step exists");
  assert.equal(frame.argv[2], "c1");
  const at = Number(frame.argv[frame.argv.indexOf("--at") + 1]);
  assert.equal(at, 2.5, "frame --at must be clip-relative in-point");
});

const transcript = [
  { start: 20, end: 23, text: "We tested three budget lighting setups under 100 dollars." },
  { start: 23, end: 27, text: "The cheapest softbox gave the cleanest result on camera." },
  { start: 27, end: 30, text: "Check the shadows before you hit record." },
];

function briefInput(overrides = {}) {
  return {
    topic: "Budget lighting",
    format: "shorts",
    platform: "youtube",
    targetDurationSeconds: 12,
    cut: { start: 20, end: 30 },
    sourceDuration: 60,
    media: { asset: "fixture://synthetic-lighting.mp4" },
    transcript,
    brand: { name: "Lumen Lab", audience: "new creators", voice: "plain and practical", values: ["honest", "practical"] },
    thumbnail: { asset: "fixture://synthetic-lighting.mp4", sourceTime: 22.5, timeAxis: "source" },
    sources: [{ id: "s1", kind: "user-observation", label: "Creator notes", observedOn: "2026-12-20", note: "audience asked for cheap setups" }],
    criteria: [
      { name: "audience fit", score: 4, sourceIds: ["s1"] },
      { name: "voice fit", score: 5, sourceIds: ["missing"] },
    ],
    ...overrides,
  };
}

test("R-401: creator brief is a draft with sourced evidence-only scores, titles, beats, storyboard, thumbnail and one-variable hypotheses", async () => {
  let buildCreatorBrief;
  try {
    ({ buildCreatorBrief } = await import("../packages/avante-engine-sdk/src/video-brief.js"));
  } catch {
    buildCreatorBrief = null;
  }
  assert.equal(typeof buildCreatorBrief, "function", "buildCreatorBrief must exist");
  const brief = buildCreatorBrief(briefInput());
  assert.equal(brief.status, "draft");
  assert.equal(brief.format, "shorts");
  assert.equal(brief.formatStatus, "explicit");
  assert.equal(brief.rendered, false);
  assert.equal(brief.uploaded, false);
  assert.equal(brief.posted, false);
  assert.equal(brief.queueEntries, 0);
  assert.equal(brief.noNewChannel, true);
  assert.equal(brief.noPaidProvider, true);
  assert.equal(brief.noAutomaticPosting, true);
  assert.equal(brief.trainingClaim, false);
  assert.equal(brief.shortsNote, "editorial hypotheses only; no launched test or invented winner");

  assert.ok(brief.titles.length >= 3);
  const angles = new Set(brief.titles.map((entry) => entry.angle));
  assert.ok(angles.size >= 3, "title alternatives need differentiated angles");
  for (const title of brief.titles) {
    assert.equal(title.status, "proposal");
    assert.ok(title.text.length > 0);
    assert.ok(title.sourceTimes.length > 0);
  }

  assert.ok(brief.beats.some((beat) => beat.kind === "hook"));
  assert.ok(brief.beats.some((beat) => beat.kind === "context"));
  assert.ok(brief.beats.some((beat) => beat.kind === "progression"));
  assert.ok(brief.beats.some((beat) => beat.kind === "payoff"));
  for (const beat of brief.beats) {
    assert.ok(beat.start >= 20 && beat.end <= 30, "beat fits cut source interval");
    assert.ok(beat.start < beat.end);
    assert.ok(beat.end <= 20 + 12, "beat fits target duration");
    assert.equal(beat.status, "proposal");
    assert.ok(beat.evidence, "every beat cites supplied source evidence");
  }
  assert.ok(brief.storyboard.length >= 3);
  assert.ok(brief.storyboard.every((line) => line.status === "proposal" && line.start < line.end));
  assert.match(brief.storyboard[brief.storyboard.length - 1].line, /shadow|record/i, "payoff resolves from source evidence");

  assert.equal(brief.thumbnail.selectedFrame.asset, "fixture://synthetic-lighting.mp4");
  assert.equal(brief.thumbnail.selectedFrame.sourceTime, 22.5);
  assert.equal(brief.thumbnail.selectedFrame.timeAxis, "source");
  assert.ok(brief.thumbnail.overlay.text.length > 0);
  assert.ok(brief.thumbnail.overlay.words <= 6);
  assert.equal(brief.thumbnail.overlay.readable, true);
  assert.equal(brief.abHypotheses.length, 1);
  assert.equal(brief.abHypotheses[0].variable, "overlayText");
  assert.equal(brief.abHypotheses[0].variants.length, 2);
  assert.equal(brief.abHypotheses[0].constants.includes("frame"), true);
  assert.equal(brief.abHypotheses[0].status, "editorial-hypothesis");
  assert.equal(brief.abHypotheses[0].launched, false);
  assert.equal(brief.abHypotheses[0].winner, null);

  for (const criterion of brief.brandFit.criteria) {
    if (criterion.name === "audience fit") {
      assert.equal(criterion.score, 4);
      assert.equal(criterion.status, "evidenced");
      assert.deepEqual(criterion.sourceIds, ["s1"]);
    } else {
      assert.equal(criterion.score, null, "unsupported criterion stays unknown");
      assert.equal(criterion.status, "unknown");
      assert.deepEqual(criterion.sourceIds, []);
    }
  }
  assert.equal(brief.brandFit.totalScore, null, "no fake total when one criterion lacks evidence");
  assert.equal(brief.brandFit.overallStatus, "partial-evidence");
  assert.equal(brief.predictedCtr, undefined);
  assert.equal(brief.predictedRevenue, undefined);
  assert.equal(JSON.stringify(brief).match(/guaranteed|predicted ctr|predicted revenue|will go viral/i), null);
  assert.equal(brief.exportPath, null, "no export path selected by default");
  assert.equal(brief.source.bytesUntouched, true);
});

test("R-401: brief aligns title and thumbnail with the actual cut; rejects misleading clickbait, fabricated quote and mismatch", async () => {
  const { buildCreatorBrief, validateTitleAgainstCut } = await import("../packages/avante-engine-sdk/src/video-brief.js");
  const ctx = { transcript, cut: { start: 20, end: 30 } };
  assert.doesNotThrow(() => validateTitleAgainstCut("Budget lighting: what actually works?", ctx));
  assert.throws(() => validateTitleAgainstCut("You won't believe this free money hack", ctx), /clickbait|misleading/i);
  assert.throws(() => validateTitleAgainstCut('Budget lighting: "the best studio ever"', ctx), /fabricated quote|quote/i);
  assert.throws(() => validateTitleAgainstCut("Budget lighting in 2027", ctx), /number|unsupported/i);
  assert.throws(() => validateTitleAgainstCut("Drone tour of a luxury studio", ctx), /mismatch|cut/i);
  assert.throws(() => buildCreatorBrief(briefInput({ titles: [{ angle: "hype", text: "Budget lighting: free money guaranteed" }] })), /clickbait|misleading/i);
  assert.throws(() => buildCreatorBrief(briefInput({ thumbnail: { asset: "fixture://synthetic-lighting.mp4", sourceTime: 45, timeAxis: "source" } })), /thumbnail.*cut|out-of-range/i);
  assert.throws(() => buildCreatorBrief(briefInput({ format: undefined })), /format.*required|explicit/i);
});

test("R-401: brief rejects unsupported source and out-of-range beats; accepts an evidenced full brief", async () => {
  const { buildCreatorBrief } = await import("../packages/avante-engine-sdk/src/video-brief.js");
  assert.throws(() => buildCreatorBrief(briefInput({ media: {} })), /unsupported source|media/i);
  assert.throws(() => buildCreatorBrief(briefInput({ transcript: [] })), /unsupported source|transcript/i);
  assert.throws(() => buildCreatorBrief(briefInput({ sourceDuration: 25 })), /source|out-of-range|cut/i);
  assert.throws(() => buildCreatorBrief(briefInput({ transcript: [{ start: 20, end: 70, text: "out of range" }] })), /out-of-range|source/i);
  assert.throws(() => buildCreatorBrief(briefInput({ cut: { start: 20, end: 30 }, targetDurationSeconds: 0 })), /target|duration/i);

  const evidenced = buildCreatorBrief(briefInput({
    criteria: [{ name: "audience fit", score: 4, sourceIds: ["s1"] }, { name: "voice fit", score: 5, sourceIds: ["s1"] }],
  }));
  assert.equal(evidenced.brandFit.totalScore, 9);
  assert.equal(evidenced.brandFit.overallStatus, "evidenced");

  const unknownFormat = buildCreatorBrief(briefInput({ format: "unknown" }));
  assert.equal(unknownFormat.format, "unknown");
  assert.equal(unknownFormat.formatStatus, "explicit-unknown");

  const longform = buildCreatorBrief(briefInput({ format: "long-form" }));
  assert.equal(longform.format, "long-form");
  assert.equal(longform.abHypotheses[0].note, "long-form platform eligibility is not checked here; no launched test");
});

test("R-401: review/undo keeps source bytes unchanged and selected export path is only a plan field", async () => {
  const { buildCreatorBrief } = await import("../packages/avante-engine-sdk/src/video-brief.js");
  const dir = mkdtempSync(join(tmpdir(), "r401-source-"));
  const sourcePath = join(dir, "source.mp4");
  const bytes = Buffer.from("synthetic-source-bytes-not-a-real-video");
  writeFileSync(sourcePath, bytes);
  const before = createHash("sha256").update(readFileSync(sourcePath)).digest("hex");

  const brief = buildCreatorBrief(briefInput({
    media: { asset: sourcePath },
    thumbnail: { asset: sourcePath, sourceTime: 22.5, timeAxis: "source" },
    exportPath: join(dir, "user-chosen", "draft-export.mp4"),
  }));
  assert.equal(brief.exportPath, join(dir, "user-chosen", "draft-export.mp4"));
  assert.equal(brief.rendered, false);
  assert.equal(brief.uploaded, false);

  const history = createEdlHistory({
    initial: { clips: [{ id: "c1", start: 20, end: 24, thumbnail: "/tmp/a.png" }] },
    sourceDuration: 60,
  });
  history.edit("select frame", (draft) => {
    draft.creative = { thumbnailSelections: [{ clipId: "c1", asset: sourcePath, sourceTime: 22.5, timeAxis: "source" }] };
  });
  history.undo();
  const after = createHash("sha256").update(readFileSync(sourcePath)).digest("hex");
  assert.equal(after, before, "review and undo never rewrite source bytes");
  assert.equal(readFileSync(sourcePath).length, bytes.length);
  assert.deepEqual(diffPlans({ cuts: [{ sourceIn: 20, sourceOut: 24 }] }, { cuts: [{ sourceIn: 20, sourceOut: 24 }] }).hasChanges, false);
  assert.equal(normalizePlan({ clips: [{ start: 20, end: 24 }] }).cuts[0].range, "00:20.0-00:24.0");
});

test("R-411 creator thumbnail draft rejects null, numeric strings and half-open rounded end", async () => {
  const { buildCreatorBrief } = await import("../packages/avante-engine-sdk/src/video-brief.js");
  for (const choice of [
    {sourceTime:30,timeAxis:"source"}, {sourceTime:29.9996,timeAxis:"source"},
    {sourceTime:10,timeAxis:"clip"}, {sourceTime:null,timeAxis:"clip"},
    {sourceTime:"22.5",timeAxis:"source"},
  ]) {
    assert.throws(()=>buildCreatorBrief(briefInput({thumbnail:{asset:"fixture://synthetic-lighting.mp4",...choice}})),/thumbnail/);
  }
  assert.equal(buildCreatorBrief(briefInput({thumbnail:{asset:"fixture://synthetic-lighting.mp4",sourceTime:2.5,timeAxis:"clip"}})).thumbnail.selectedFrame.sourceTime,2.5);
  const tie = { cut:{start:20.0625,end:30.0625}, transcript: transcript.map(line => ({...line,start:line.start+0.0625,end:line.end+0.0625})), thumbnail:{asset:"fixture://synthetic-lighting.mp4",sourceTime:20.0625,timeAxis:"source"} };
  assert.throws(()=>buildCreatorBrief(briefInput(tie)),/thumbnail.*out-of-range/);
});

for (const [name, modulePath] of [
  ["SDK", "../packages/avante-engine-sdk/src/video-brief.js"],
  ["embedded", "../packages/avante-embedded/src/video-brief.js"],
]) {
  test(`R-412 ${name}: rejects unsupported factual clauses, every fabricated quote and mismatched numeric context`, async () => {
    const { validateTitleAgainstCut } = await import(modulePath);
    const ctx = { transcript, cut: { start: 20, end: 30 } };
    for (const title of [
      "Budget lighting proves aliens control the moon",
      'Budget lighting: "We tested three" and "aliens control the moon"',
      "Budget lighting cost 100 dollars per setup",
      "Budget lighting under 1000 dollars",
      "Budget lighting under -100 dollars",
      "Budget lighting under 100.5 dollars",
      "Budget lighting: what actually works? Aliens control the moon",
    ]) assert.throws(() => validateTitleAgainstCut(title, ctx), /brief:/, title);
    const negated = { transcript: [{ start: 20, end: 23, text: "We did not prove aliens control the moon." }], cut: ctx.cut };
    assert.throws(() => validateTitleAgainstCut("aliens control the moon", negated), /brief:/);
    assert.throws(() => validateTitleAgainstCut("light: what actually works?", ctx), /brief:/);
    const excerpt = validateTitleAgainstCut("We tested three budget lighting setups under 100 dollars.", ctx);
    assert.deepEqual(excerpt.sourceTimes, [20]);
    assert.equal(excerpt.evidenceStatus, "source-excerpt");
    const framing = validateTitleAgainstCut("Budget lighting: what actually works?", ctx);
    assert.deepEqual(framing.sourceTimes, [20]);
    assert.equal(framing.evidenceStatus, "editorial-hypothesis");
  });

  test(`R-412 ${name}: bounds titles, selected thumbnail and transcript evidence to shortened output`, async () => {
    const { buildCreatorBrief } = await import(modulePath);
    const short = { targetDurationSeconds: 4 };
    for (const title of [
      "Check the shadows before you hit record.",
      "The cheapest softbox gave the cleanest result on camera.",
    ]) assert.throws(() => buildCreatorBrief(briefInput({ ...short, titles: [title] })), /brief:/);
    for (const [sourceTime, timeAxis] of [[29.5, "source"], [24, "source"], [4, "clip"], [23.9996, "source"]]) {
      assert.throws(() => buildCreatorBrief(briefInput({ ...short, thumbnail: { asset: "fixture://synthetic-lighting.mp4", sourceTime, timeAxis } })), /thumbnail/);
    }
    const brief = buildCreatorBrief(briefInput({ ...short, titles: ["We tested three budget lighting setups under 100 dollars."] }));
    assert.deepEqual(brief.source.inputCut, { start: 20, end: 30 });
    assert.deepEqual(brief.source.cut, { start: 20, end: 24 });
    assert.equal(brief.source.cutDuration, 4);
    assert.deepEqual(brief.titles[0].sourceTimes, [20]);
    assert.equal(brief.thumbnail.selectedFrame.status, "selection-only-not-independently-verified");
    for (const beat of [...brief.beats, ...brief.storyboard]) {
      assert.ok(beat.start >= 20 && beat.end <= 24 && beat.start < beat.end);
      assert.equal(beat.evidence, transcript[0].text);
      assert.equal(beat.evidenceStatus, "source-excerpt-for-proposal");
      assert.deepEqual(beat.sourceTimes, [20, 23]);
    }
    assert.equal(brief.beats.at(-1).evidenceTiming, "elsewhere-in-output-cut");
    assert.equal(brief.storyboard.at(-1).evidenceTiming, "elsewhere-in-output-cut");
    assert.equal(brief.status, "draft");
    assert.equal(brief.queueEntries, 0);
    assert.equal(brief.rendered || brief.uploaded || brief.posted, false);
    assert.deepEqual(brief.predictions, []);
  });

  test(`R-412 ${name}: malformed, illustrative and missing sources or coercible scores stay unknown`, async () => {
    const { buildCreatorBrief } = await import(modulePath);
    const brief = buildCreatorBrief(briefInput({
      sources: [
        { id: "valid", kind: "user-observation", label: "Documented observation", observedOn: "2026-12-20" },
        { id: "example", kind: "example", label: "Illustrative only", observedOn: "2026-12-20" },
        { id: "bad-date", kind: "user-observation", label: "Invalid timestamp", observedOn: "2026-02-30" },
        { id: "empty", kind: "user-observation", label: "", observedOn: "2026-12-20" },
        { id: "bad-kind", kind: "unknown", label: "Unknown", observedOn: "2026-12-20" },
        { id: "bad-url", kind: "public-url", label: "Unverified pointer", url: "not-a-url", observedOn: "2026-12-20" },
        { id: "public", kind: "public-url", label: "Supplied public reference", url: "https://example.org/source", observedOn: "2026-12-20" },
        { id: "dup", kind: "user-observation", label: "One", observedOn: "2026-12-20" },
        { id: "dup", kind: "example", label: "Ambiguous", observedOn: "2026-12-20" },
      ],
      criteria: [
        { name: "observed", score: 0, sourceIds: ["valid"] },
        { name: "null", score: null, sourceIds: ["valid"] },
        { name: "string", score: "4", sourceIds: ["valid"] },
        { name: "example", score: 4, sourceIds: ["example"] },
        { name: "date", score: 4, sourceIds: ["bad-date"] },
        { name: "empty", score: 4, sourceIds: ["empty"] },
        { name: "kind", score: 4, sourceIds: ["bad-kind"] },
        { name: "duplicate", score: 4, sourceIds: ["dup"] },
        { name: "mixed", score: 4, sourceIds: ["valid", "example"] },
        { name: "bad URL", score: 4, sourceIds: ["bad-url"] },
        { name: "supplied URL", score: 3, sourceIds: ["public"] },
      ],
    }));
    assert.equal(brief.brandFit.criteria[0].score, 0);
    assert.equal(brief.brandFit.criteria[0].status, "evidenced");
    for (const row of brief.brandFit.criteria.slice(1, -1)) {
      assert.equal(row.score, null, row.name);
      assert.equal(row.status, "unknown", row.name);
      assert.deepEqual(row.sourceIds, []);
    }
    assert.equal(brief.brandFit.overallStatus, "partial-evidence");
    assert.equal(brief.brandFit.totalScore, null);
    assert.equal(brief.brandFit.sources.find(s => s.id === "valid").status, "supplied-not-independently-verified");
    assert.equal(brief.brandFit.criteria.at(-1).score, 3);
    assert.equal(brief.brandFit.sources.find(s => s.id === "public").status, "supplied-not-independently-verified");
  });

  test(`R-412 ${name}: only distinct readable overlay hypotheses; strict numeric inputs and tiny spans`, async () => {
    const { buildCreatorBrief } = await import(modulePath);
    for (const patch of [
      { sourceDuration: "60" }, { targetDurationSeconds: "12" },
      { cut: { start: null, end: 30 } },
      { transcript: [{ start: "20", end: 23, text: transcript[0].text }] },
      { transcript: [{ start: 20, end: 23, text: { fabricated: true } }] },
    ]) assert.throws(() => buildCreatorBrief(briefInput(patch)), /brief:/);
    const oneWord = buildCreatorBrief(briefInput({ topic: "lighting" }));
    const twoWords = buildCreatorBrief(briefInput());
    assert.equal(oneWord.abHypotheses.length, 0);
    assert.equal(twoWords.abHypotheses.length, 1);
    assert.notEqual(twoWords.abHypotheses[0].variants[0].overlay.toLowerCase(), twoWords.abHypotheses[0].variants[1].overlay.toLowerCase());
    const tiny = { topic: "lighting", cut: { start: 20, end: 20.002 }, targetDurationSeconds: .0019,
      transcript: [{ start: 20, end: 20.001, text: "lighting" }],
      thumbnail: { asset: "fixture://synthetic-lighting.mp4", sourceTime: 20, timeAxis: "source" } };
    const tinyDraft = buildCreatorBrief(briefInput(tiny));
    const { start, end } = tinyDraft.source.cut;
    assert.equal(start, 20);
    assert.equal(end, 20 + .0019);
    for (const beat of tinyDraft.beats) assert.ok(beat.start >= start && beat.end <= end && beat.end > beat.start);
  });
}

test("R-412 actual CLI keeps draft entry output bounded, rejects unsupported title without writes", () => {
  const dir = mkdtempSync(join(tmpdir(), "r412-brief-"));
  const file = join(dir, "brief.json");
  const home = join(dir, "home");
  const run = (input) => {
    writeFileSync(file, JSON.stringify(input));
    return spawnSync(process.execPath, ["scripts/ava-video.mjs", "brief", file], {
      encoding: "utf8", env: { ...process.env, AVANTE_VIDEO_HOME: home },
    });
  };
  const valid = run(briefInput({ targetDurationSeconds: 3, titles: ["We tested three budget lighting setups under 100 dollars."] }));
  assert.equal(valid.status, 0, valid.stderr);
  const draft = JSON.parse(valid.stdout);
  assert.deepEqual(draft.source.cut, { start: 20, end: 23 });
  assert.equal(draft.queueEntries, 0);
  const invalid = run(briefInput({ targetDurationSeconds: 3, titles: ["Check the shadows before you hit record."] }));
  assert.equal(invalid.status, 2, invalid.stdout);
  assert.match(invalid.stderr, /brief:/);
  assert.equal(existsSync(home), false);
});

function launchInput(overrides = {}) {
  const asset = "fixture://silent-color-cards.mp4";
  const clipId = "selected-cut";
  return briefInput({
    recipe: "launch-teaser", topic: "Color study", targetDurationSeconds: 4,
    cut: { id: clipId, start: 20, end: 25 }, media: { asset, authorization: "synthetic-fixture" },
    transcript: [{ start: 20, end: 20.5, text: "Color study" }, { start: 24.1, end: 24.6, text: "Not a sales offer" }],
    thumbnail: { asset, clipId, shotId: "blue", sourceTime: 21.1, timeAxis: "source" },
    launchTeaser: {
      fps: 30,
      shots: [
        { id: "white", asset, clipId, sourceStartFrame: 600, sourceEndFrame: 630, visualCue: "white square on gray" },
        { id: "blue", asset, clipId, sourceStartFrame: 630, sourceEndFrame: 645, visualCue: "blue circle on white" },
        { id: "green", asset, clipId, sourceStartFrame: 645, sourceEndFrame: 660, visualCue: "green triangle on black" },
        { id: "hold", asset, clipId, sourceStartFrame: 660, sourceEndFrame: 720, visualCue: "original color study wordmark" },
      ],
      cta: { text: "Learn more", evidence: "creative" },
    }, ...overrides,
  });
}

for (const path of ["../packages/avante-engine-sdk/src/video-brief.js", "../packages/avante-embedded/src/video-brief.js"]) {
  test(`R-487 ${path}: explicit frame-exact source-bound draft; ordinary default unchanged`, async () => {
    const {buildCreatorBrief} = await import(path);
    const input = launchInput();
    const snapshot = JSON.stringify(input);
    const draft = buildCreatorBrief(input);
    assert.equal(JSON.stringify(input), snapshot);
    assert.equal(draft.recipe, "launch-teaser");
    assert.equal(draft.launchTeaser.fps, 30);
    assert.equal(draft.launchTeaser.totalFrames, 120);
    assert.deepEqual(draft.launchTeaser.shots.map(s => [s.id,s.timelineStartFrame,s.timelineEndFrame,s.role]), [
      ["white",0,30,"hook"],["blue",30,45,"contrast"],["green",45,60,"contrast"],["hold",60,120,"hold"],
    ]);
    assert.deepEqual(draft.source.cut, {start:20,end:24});
    for (const shot of draft.launchTeaser.shots) {
      assert.equal(shot.asset,input.media.asset);
      assert.equal(shot.clipId,input.cut.id);
      assert.ok(shot.sourceIn >= 20 && shot.sourceOut <= 24);
    }
    assert.equal(draft.thumbnail.selectedFrame.clipId, input.cut.id);
    assert.equal(draft.thumbnail.selectedFrame.shotId, "blue");
    assert.equal(draft.launchTeaser.cta.evidenceStatus, "creative-proposal");
    assert.equal(draft.launchTeaser.status, "proposal");
    assert.equal(draft.launchTeaser.captionsBurnedIn, null);
    assert.equal(draft.launchTeaser.rendered, false);
    assert.equal(draft.queueEntries, 0);
    assert.equal(draft.rendered || draft.uploaded || draft.posted, false);
    assert.equal(draft.exportPath,null);
    assert.equal(draft.source.bytesUntouched,true);
    const before = { source: {path: input.media.asset}, shots: draft.launchTeaser.shots };
    const history = createEdlHistory({initial:before,sourceDuration:60});
    const change = JSON.parse(JSON.stringify(before));
    change.shots[1].visualCue = "original blue diamond";
    assert.ok(history.commit("review cue",change).changed);
    history.undo(); assert.deepEqual(history.current(),before);
    history.redo(); assert.deepEqual(history.current(),change);
    const base = {...input}; delete base.recipe; delete base.launchTeaser;
    const ordinary = buildCreatorBrief(base);
    assert.equal(Object.hasOwn(ordinary,"recipe"),false);
    assert.equal(Object.hasOwn(ordinary,"launchTeaser"),false);
    assert.deepEqual(ordinary.beats.map(b=>b.kind),["hook","context","progression","payoff"]);
  });
  test(`R-487 ${path}: rejects ambiguous source, frame, shot and factual text`, async () => {
    const {buildCreatorBrief} = await import(path);
    const input = launchInput();
    const bad = (patch)=>assert.throws(()=>buildCreatorBrief({...input,...patch}), /brief:/, JSON.stringify(patch));
    const change = (index, patch)=>({...input.launchTeaser,shots:input.launchTeaser.shots.map((s,i)=>i===index?{...s,...patch}:s)});
    for (const patch of [
      {media:{asset:input.media.asset}}, {media:{asset:"https://example.test/reference.mp4",authorization:"authorized-local"}},
      {cut:{...input.cut,id:undefined}}, {targetDurationSeconds:"4"}, {targetDurationSeconds:5.1}, {targetDurationSeconds:4.01},
      {launchTeaser:{...input.launchTeaser,fps:"30"}}, {launchTeaser:{...input.launchTeaser,fps:29.97}},
      {launchTeaser:change(1,{sourceStartFrame:629})}, {launchTeaser:change(1,{sourceStartFrame:631})},
      {launchTeaser:change(1,{sourceEndFrame:630})}, {launchTeaser:change(1,{sourceEndFrame:645.5})},
      {launchTeaser:change(1,{id:"white"})}, {launchTeaser:change(1,{asset:"fixture://unrelated.mp4"})},
      {launchTeaser:change(1,{speed:2})}, {cut:{...input.cut,retime:2}}, {launchTeaser:change(1,{clipId:"wrong"})}, {launchTeaser:change(1,{visualCue:" "})},
      {launchTeaser:change(1,{visualCue:"white square on gray"})},
      {launchTeaser:{...input.launchTeaser,shots:input.launchTeaser.shots.slice(0,3)}},
      {launchTeaser:{...input.launchTeaser,shots:[...input.launchTeaser.shots.slice(0,2),{...input.launchTeaser.shots[2],sourceEndFrame:700},{...input.launchTeaser.shots[3],sourceStartFrame:700}]}},
      {thumbnail:{...input.thumbnail,clipId:"wrong"}}, {thumbnail:{...input.thumbnail,shotId:"wrong"}},
      {thumbnail:{...input.thumbnail,sourceTime:21.5}}, {thumbnail:{...input.thumbnail,sourceTime:21.4996}},
      {titles:["Not a sales offer"]}, {titles:["Color study proves 100% success"]},
      {launchTeaser:{...input.launchTeaser,cta:{text:"Guaranteed results",evidence:"creative"}}},
      {launchTeaser:{...input.launchTeaser,cta:{text:"Not a sales offer",evidence:"source"}}},
      {exportPath:"/tmp/not-a-draft-output.mp4"},
    ]) bad(patch);
    const grounded = buildCreatorBrief({...input,launchTeaser:{...input.launchTeaser,cta:{text:"Color study",evidence:"source"}}});
    assert.deepEqual(grounded.launchTeaser.cta.sourceTimes,[20]);
  });
}

test("R-487 reference/inspiration-only video intent is non-runnable across SDK/embedded and API, ordinary edit still queues", async () => {
  for (const path of ["../packages/avante-engine-sdk/src/video-edit.js","../packages/avante-embedded/src/video-edit.js"]) {
    const {parseVideoRequest,handleVideoRequest,videoApiHandler} = await import(path);
    for (const request of [
      "/edit https://example.test/reel.mp4 reference only",
      "/edit /tmp/own.mp4 inspiration-only",
      {command:"edit",source:"https://example.test/reel.mp4",instruction:"reference only; render it"},
      "edit this video https://example.test/reel.mp4 inspiration only",
      "https://example.test/reel.mp4 reference only",
    ]) {
      const parsed = parseVideoRequest(request);
      assert.equal(parsed.referenceOnly,true);
      assert.equal(parsed.kind,"draft");
      assert.equal(parsed.source,"");
      const queue = fakeQueue();
      const result = await handleVideoRequest(request,{queue});
      assert.equal(result.draft,true);
      assert.deepEqual(result.draftPlan.steps,[]);
      assert.equal(result.draftPlan.needsAuthorizedMedia,true);
      assert.equal(result.job,null);
      assert.equal(result.rendered||result.uploaded||result.posted,false);
      assert.equal(result.output,"");
      assert.deepEqual(result.files,[]);
      assert.equal(queue.entries+queue.runs,0);
    }
    const queue = fakeQueue();
    const api = await videoApiHandler({body:{command:"edit",source:"https://example.test/reel.mp4",instruction:"reference only"},queue});
    assert.equal(api.status,200);
    assert.deepEqual(api.body.draftPlan.steps,[]);
    assert.equal(queue.entries+queue.runs,0);
    const ordinary = await handleVideoRequest("/edit /tmp/own.mp4 make a launch teaser",{queue,run:false});
    assert.equal(ordinary.kind,"edit");
    assert.equal(queue.entries,1);
    assert.equal(queue.runs,0);
    assert.equal(parseVideoRequest("/edit /tmp/reference-only.mp4 make a launch teaser").kind,"edit");
  }
});


function launchGridInput(startFrame, targetFrames) {
  const fps = 30;
  const input = launchInput();
  const edges = [startFrame, startFrame + 30, startFrame + 45, startFrame + 60, startFrame + targetFrames];
  input.targetDurationSeconds = targetFrames / fps;
  input.cut.start = startFrame / fps;
  input.cut.end = (startFrame + targetFrames + 3) / fps;
  input.transcript = [
    { start: startFrame / fps, end: (startFrame + 10) / fps, text: "Color study" },
    { start: (startFrame + targetFrames + 1) / fps, end: (startFrame + targetFrames + 2) / fps, text: "Not a sales offer" },
  ];
  input.thumbnail.sourceTime = (startFrame + 35) / fps;
  input.launchTeaser.shots = input.launchTeaser.shots.map((shot, index) => ({
    ...shot, sourceStartFrame: edges[index], sourceEndFrame: edges[index + 1],
  }));
  return input;
}

function assertLaunchGrid(draft, input, startFrame, targetFrames) {
  const { fps, shots, totalFrames } = draft.launchTeaser;
  assert.equal(fps, 30);
  assert.equal(totalFrames, targetFrames);
  assert.equal(shots.length, 4);
  assert.equal(shots[0].sourceStartFrame, startFrame);
  assert.equal(shots.at(-1).sourceEndFrame, startFrame + targetFrames);
  assert.ok(shots.at(-1).sourceEndFrame - shots.at(-1).sourceStartFrame >= fps);
  let nextFrame = startFrame;
  for (const shot of shots) {
    assert.equal(shot.sourceStartFrame, nextFrame);
    assert.ok(shot.sourceEndFrame > nextFrame);
    assert.equal(shot.timelineStartFrame, nextFrame - startFrame);
    assert.equal(shot.timelineEndFrame, shot.sourceEndFrame - startFrame);
    assert.equal(shot.sourceIn, shot.sourceStartFrame / fps);
    assert.equal(shot.sourceOut, shot.sourceEndFrame / fps);
    assert.equal(shot.timelineIn, shot.timelineStartFrame / fps);
    assert.equal(shot.timelineOut, shot.timelineEndFrame / fps);
    assert.equal(shot.asset, input.media.asset);
    assert.equal(shot.clipId, input.cut.id);
    nextFrame = shot.sourceEndFrame;
  }
  assert.equal(nextFrame, startFrame + targetFrames);
  assert.equal(shots.at(-1).timelineEndFrame, targetFrames);
  assert.deepEqual(draft.source.cut, {
    start: input.cut.start, end: Math.min(input.cut.end, input.cut.start + input.targetDurationSeconds),
  });
  assert.equal(draft.status, "draft");
  assert.equal(draft.queueEntries, 0);
  assert.equal(draft.rendered || draft.uploaded || draft.posted, false);
  assert.equal(draft.source.bytesUntouched, true);
  assert.equal(draft.launchTeaser.captionsBurnedIn, null);
}

for (const path of ["../packages/avante-engine-sdk/src/video-brief.js", "../packages/avante-embedded/src/video-brief.js"]) {
  test(`R-490 ${path}: exact 119 frames despite differing seconds; 120 control and off-grid rejection`, async () => {
    const { buildCreatorBrief } = await import(path);
    const control = launchGridInput(600, 120);
    assertLaunchGrid(buildCreatorBrief(control), control, 600, 120);
    const input = launchGridInput(600, 119);
    assert.throws(() => buildCreatorBrief({ ...input, targetDurationSeconds: input.targetDurationSeconds + .001 }), /frame-aligned/);
    assert.notEqual(input.cut.start + input.targetDurationSeconds, 719 / 30);
    const draft = buildCreatorBrief(input);
    assertLaunchGrid(draft, input, 600, 119);
    assert.equal(draft.launchTeaser.shots.at(-1).sourceOut, 719 / 30);
  });

  test(`R-490 ${path}: 1225 exact nonzero-start integer grids preserve every source/timeline frame`, async () => {
    const { buildCreatorBrief } = await import(path);
    const failures = [];
    for (let startFrame = 600; startFrame <= 634; startFrame++) {
      for (let targetFrames = 110; targetFrames <= 144; targetFrames++) {
        const input = launchGridInput(startFrame, targetFrames);
        try { assertLaunchGrid(buildCreatorBrief(input), input, startFrame, targetFrames); }
        catch (error) { failures.push({ startFrame, targetFrames, error: error.message }); }
      }
    }
    assert.equal(failures.length, 0, `${failures.length}/1225 frame-grid failures; first: ${JSON.stringify(failures[0])}`);
  });

  test(`R-490 ${path}: 119-frame cut still rejects off-grid, out-of-source and ambiguous evidence`, async () => {
    const { buildCreatorBrief } = await import(path);
    const input = launchGridInput(600, 119);
    const change = (index, patch) => ({
      ...input.launchTeaser, shots: input.launchTeaser.shots.map((shot, i) => i === index ? { ...shot, ...patch } : shot),
    });
    const rawEnd = input.cut.start + input.targetDurationSeconds;
    const cases = [
      [{ targetDurationSeconds: input.targetDurationSeconds + .001 }, /frame-aligned/],
      [{ cut: { ...input.cut, start: input.cut.start + .001 },
        transcript: input.transcript.map((line, i) => i === 0 ? { ...line, start: line.start + .001 } : line) }, /frame-aligned/],
      [{ targetDurationSeconds: input.targetDurationSeconds - .001, cut: { ...input.cut, end: rawEnd - .001 } }, /frame-aligned/],
      [{ sourceDuration: input.cut.end - .001 }, /out-of-range/],
      [{ launchTeaser: change(0, { sourceStartFrame: -1 }) }, /partition/],
      [{ launchTeaser: change(0, { sourceStartFrame: Number.MAX_SAFE_INTEGER + 1 }) }, /partition/],
      [{ launchTeaser: change(1, { sourceStartFrame: 629 }) }, /partition/],
      [{ launchTeaser: change(1, { sourceStartFrame: 631 }) }, /partition/],
      [{ launchTeaser: change(3, { sourceEndFrame: 718 }) }, /do not cover/],
      [{ launchTeaser: change(3, { sourceEndFrame: 720 }) }, /partition/],
      [{ launchTeaser: change(1, { asset: "fixture://other.mp4" }) }, /matching source identity/],
      [{ launchTeaser: change(1, { clipId: "other" }) }, /matching source identity/],
      [{ launchTeaser: change(1, { visualCue: input.launchTeaser.shots[0].visualCue }) }, /distinct shot ids\/cues/],
      [{ thumbnail: { ...input.thumbnail, sourceTime: 21.5 } }, /thumbnail/],
      [{ thumbnail: { ...input.thumbnail, sourceTime: 21.4996 } }, /thumbnail/],
      [{ thumbnail: { ...input.thumbnail, shotId: "hold", sourceTime: rawEnd } }, /thumbnail/],
      [{ thumbnail: { ...input.thumbnail, shotId: "hold", sourceTime: 719 / 30 } }, /thumbnail/],
      [{ thumbnail: { ...input.thumbnail, shotId: "hold", sourceTime: 719 / 30 - .0001 } }, /thumbnail/],
      [{ titles: ["Not a sales offer"] }, /unsupported title/],
      [{ titles: ["Color study guarantees success"] }, /unsupported title/],
      [{ launchTeaser: { ...input.launchTeaser, cta: { text: "Not a sales offer", evidence: "source" } } }, /unsupported title/],
    ];
    for (const [patch, expected] of cases) assert.throws(() => buildCreatorBrief({ ...input, ...patch }), expected, JSON.stringify(patch));
  });
}

test("R-490: SDK and embedded produce identical 119-frame drafts", async () => {
  const { buildCreatorBrief: sdk } = await import("../packages/avante-engine-sdk/src/video-brief.js");
  const { buildCreatorBrief: embedded } = await import("../packages/avante-embedded/src/video-brief.js");
  assert.deepEqual(sdk(launchGridInput(600, 119)), embedded(launchGridInput(600, 119)));
});

for (const [label, makeInput, expectedFrames] of [
  ["R-487", launchInput, 120],
  ["R-490", () => launchGridInput(600, 119), 119],
]) test(`${label} actual CLI draft is independent of broken job/plan storage and writes no media`, () => {
  const dir = mkdtempSync(join(tmpdir(),`${label.toLowerCase()}-draft-`));
  const home = join(dir,"home");
  const source = join(dir,"own.mp4");
  const file = join(dir,"brief.json");
  const input = {...makeInput(), media:{asset:source,authorization:"authorized-local"}};
  input.launchTeaser.shots = input.launchTeaser.shots.map(s=>({...s,asset:source}));
  input.thumbnail.asset=source;
  writeFileSync(source,"original synthetic descriptor; not real media");
  writeFileSync(file,JSON.stringify(input));
  const digest = p => createHash("sha256").update(readFileSync(p)).digest("hex");
  const before = digest(source);
  const env={...process.env,AVANTE_VIDEO_HOME:home};
  const run = (...argv)=>spawnSync(process.execPath,["scripts/ava-video.mjs",...argv],{encoding:"utf8",env});
  const valid=run("brief",file);
  assert.equal(valid.status,0,valid.stderr);
  assert.equal(JSON.parse(valid.stdout).launchTeaser.totalFrames,expectedFrames);
  assert.equal(existsSync(home),false);
  mkdirSync(home);
  const jobs=join(home,"jobs.json"),history=join(home,"plan-history.json");
  writeFileSync(jobs,"{broken jobs");
  writeFileSync(history,"{broken history");
  const hashes=[digest(jobs),digest(history)];
  const draft=run("brief",file);
  assert.equal(draft.status,0,draft.stderr);
  assert.equal(JSON.parse(draft.stdout).queueEntries,0);
  const ref=run("edit","https://example.test/reference.mp4","reference only");
  assert.equal(ref.status,0,ref.stderr);
  assert.match(ref.stdout,/"steps": \[\]/);
  const ordinaryDraft=run("edit",source,"plan only");
  assert.equal(ordinaryDraft.status,0,ordinaryDraft.stderr);
  assert.match(ordinaryDraft.stdout,/not rendered, not uploaded, no queue job/);
  assert.deepEqual([digest(jobs),digest(history)],hashes);
  assert.deepEqual(readdirSync(home).sort(),["jobs.json","plan-history.json"]);
  assert.equal(digest(source),before);
});

function seriesInput() {
  const episode = (id, episodeNumber, aspect, asset, topic, sourceLine, laterLine) => ({
    episodeId:id, episodeNumber, aspect,
    brief:{
      format:aspect === "9:16" ? "shorts" : "long-form", topic,
      sourceDuration:10, targetDurationSeconds:4, cut:{start:1,end:8},
      media:{id:"media-"+id,asset,authorization:"synthetic-fixture"},
      transcript:[{assetId:"media-"+id,asset,start:1,end:3,text:sourceLine},
        {assetId:"media-"+id,asset,start:5,end:7,text:laterLine}],
      thumbnail:{asset,sourceTime:2,timeAxis:"source"},
      titles:[sourceLine]
    },
    packaging:{headline:sourceLine,context:topic+": a practical breakdown",sponsor:{status:"unknown"}},
    calendar:{day:episodeNumber,topic,assetIds:["media-"+id]}
  });
  return {
    recipe:"series-kit",seriesKit:{seriesId:"studio-notes",version:1,brandId:"original-studio",
      palette:{foreground:"#f5f5f5",background:"#181a20",accent:"#f29b48"},typeFamily:"sans"},
    episodes:[
      episode("one",1,"9:16","fixture://original-orange-card.mp4","Color study","Color study uses one orange card","Unselected orange card measurement 99"),
      episode("two",2,"16:9","fixture://original-blue-card.mp4","Shape study","Shape study uses one blue card","Unselected blue card measurement 88")
    ],
  };
}
const seriesModules = ["../packages/avante-engine-sdk/src/video-brief.js","../packages/avante-embedded/src/video-brief.js"];
for (const path of seriesModules) {
  test("R-488 "+path+": paired explicit episode package is deterministic and source-isolated", async () => {
    const {buildCreatorBrief}=await import(path);
    const input=seriesInput(), before=JSON.stringify(input);
    const output=buildCreatorBrief(input);
    assert.deepEqual(output,buildCreatorBrief(structuredClone(input)));
    assert.equal(JSON.stringify(input),before);
    assert.equal(output.recipe,"series-kit");
    assert.equal(output.status,"draft");
    assert.equal(output.seriesKit.seriesId,"studio-notes");
    assert.equal(output.seriesKit.brandId,"original-studio");
    assert.equal(output.seriesKit.version,1);
    assert.equal(output.episodes.length,2);
    assert.deepEqual(output.episodes.map(e=>[e.episodeId,e.episodeNumber,e.aspect]),[["one",1,"9:16"],["two",2,"16:9"]]);
    for(const [i,episode] of output.episodes.entries()){
      const source=input.episodes[i].brief.media;
      assert.equal(episode.brief.source.asset,source.asset);
      assert.deepEqual(episode.brief.source.cut,{start:1,end:5});
      assert.equal(episode.packaging.headline.text,input.episodes[i].packaging.headline);
      assert.equal(episode.packaging.headline.evidenceStatus,"source-excerpt");
      assert.deepEqual(episode.packaging.headline.evidence,[{assetId:source.id,asset:source.asset,start:1,end:3}]);
      assert.equal(episode.packaging.context.evidenceStatus,"editorial-hypothesis");
      assert.equal(episode.packaging.sponsor.status,"unknown");
      assert.equal(episode.packaging.sponsor.disclosure,null);
      assert.deepEqual(episode.layout,output.seriesKit.layouts[episode.aspect]);
      assert.equal(episode.brief.rendered,false);
      assert.equal(episode.brief.thumbnail.selectedFrame.asset,source.asset);
      assert.equal(episode.calendar.day,input.episodes[i].calendar.day);
    }
    assert.equal(output.seriesKit.contrastRatio>=4.5,true);
    assert.deepEqual(output.predictions,[]);
    assert.equal(output.queueEntries,0);
    assert.equal(output.rendered,false);
    assert.equal(output.uploaded,false);
    assert.equal(output.posted,false);
    assert.equal(output.exportPath,null);
    assert.equal(output.continuityScope,"this-request-only");
    const portrait=seriesInput();portrait.episodes[1].aspect="9:16";portrait.episodes[1].brief.format="shorts";
    const same=buildCreatorBrief(portrait);
    assert.deepEqual(same.episodes[0].layout,same.episodes[1].layout);
    const ordinary=buildCreatorBrief(input.episodes[0].brief);
    assert.equal(Object.hasOwn(ordinary,"seriesKit"),false);
  });
  test("R-488 "+path+": reject duplicate IDs/numbers, local cross-episode evidence and unsupported claims",async()=>{
    const {buildCreatorBrief}=await import(path);
    const cases=[
      [x=>x.episodes[1].episodeId="one",/episode/i],
      [x=>x.episodes[1].episodeNumber=1,/episode/i],
      [x=>x.episodes[0].episodeId="bad id",/episode/i],
      [x=>x.episodes[0].episodeNumber=0,/episode/i],
      [x=>x.episodes=x.episodes.slice(0,1),/episode/i],
      [x=>x.episodes.push(...Array.from({length:7},()=>structuredClone(x.episodes[0]))),/episode/i],
      [x=>x.episodes[1].brief.media.id=x.episodes[0].brief.media.id,/source|asset|media/i],
      [x=>x.episodes[1].brief.media.asset=x.episodes[0].brief.media.asset,/source|asset|media/i],
      [x=>x.episodes[1].brief.transcript[0]={...x.episodes[0].brief.transcript[0]},/source|asset|evidence/i],
      [x=>delete x.episodes[0].brief.transcript[0].assetId,/source|asset|evidence/i],
      [x=>x.episodes[0].packaging.headline=x.episodes[1].packaging.headline,/title|evidence|mismatch/i],
      [x=>x.episodes[0].packaging.context=x.episodes[0].brief.transcript[1].text,/title|evidence|mismatch/i],
      [x=>x.episodes[0].packaging.headline="Color study uses 999 cards",/title|evidence|mismatch/i],
      [x=>x.episodes[0].calendar.assetIds=["media-two"],/calendar|asset/i],
      [x=>x.episodes[0].brief.media.asset="https://example.test/reference.mp4",/source|asset|media/i],
      [x=>x.episodes[0].brief.exportPath="/tmp/forbidden.mp4",/export|draft/i],
      [x=>x.episodes[0].brief.recipe="launch-teaser",/recipe|nested|draft/i],
      [x=>x.episodes[0].brief.media.authorization="unknown",/source|asset|media/i],
      [x=>x.episodes[0].brief.transcript=Array(257).fill(x.episodes[0].brief.transcript[0]),/source|asset|evidence/i],
      [x=>x.episodes[0].brief.titles=Array(33).fill("Color study uses one orange card"),/draft bounds/i]
    ];
    for(const [change,error] of cases){const input=seriesInput();change(input);assert.throws(()=>buildCreatorBrief(input),error);}
  });
  test("R-488 "+path+": original neutral tokens, slot geometry, contrast, explicit sponsor",async()=>{
    const {buildCreatorBrief}=await import(path);
    const neutral=seriesInput();delete neutral.seriesKit.palette;delete neutral.seriesKit.typeFamily;
    const n=buildCreatorBrief(neutral);
    assert.equal(n.seriesKit.tokenStatus,"neutral-proposal");
    assert.equal(n.seriesKit.contrastRatio>=4.5,true);
    const paid=seriesInput();paid.episodes[0].packaging.sponsor={status:"paid",name:"Original Test Sponsor",disclosure:"Paid sponsorship: Original Test Sponsor"};
    const p=buildCreatorBrief(paid).episodes[0].packaging.sponsor;
    assert.deepEqual(p,{status:"paid",name:"Original Test Sponsor",disclosure:"Paid sponsorship: Original Test Sponsor",evidenceStatus:"user-supplied-not-independently-verified"});
    assert.equal(buildCreatorBrief(seriesInput()).episodes[1].packaging.sponsor.status,"unknown");
    const none=seriesInput();none.episodes[0].packaging.sponsor={status:"none"};
    assert.equal(buildCreatorBrief(none).episodes[0].packaging.sponsor.status,"none");
    const missing=seriesInput();delete missing.episodes[0].packaging.sponsor;
    assert.equal(buildCreatorBrief(missing).episodes[0].packaging.sponsor.status,"unknown");
    const defaults=buildCreatorBrief(seriesInput()).seriesKit.layouts;
    const bad=[
      [x=>x.seriesKit.palette.foreground="#191b21",/contrast/i],
      [x=>x.seriesKit.palette.background="rgba(0,0,0,.5)",/palette|color/i],
      [x=>x.seriesKit.typeFamily="external-font-url",/type|font/i],
      [x=>x.seriesKit.typeFamily=null,/type|font/i],
      [x=>x.seriesKit.version=0,/series|version/i],
      [x=>x.seriesKit.brandId="",/brand|series/i],
      [x=>x.episodes[0].aspect="4:3",/aspect/i],
      [x=>x.episodes[0].packaging.sponsor={status:"paid",name:"Test"},/sponsor|disclosure/i],
      [x=>x.episodes[0].packaging.sponsor={status:"unknown",name:"Test",disclosure:"Paid sponsorship: Test"},/sponsor/i],
      [x=>x.episodes[0].packaging.sponsor={status:"paid",name:"Test",disclosure:"Guaranteed by Test"},/sponsor|disclosure/i],
      [x=>{x.seriesKit.layouts=structuredClone(defaults);x.seriesKit.layouts["9:16"].headline.x=-1;},/slot|layout|bounds/i],
      [x=>{x.seriesKit.layouts=structuredClone(defaults);x.seriesKit.layouts["9:16"].headline={...x.seriesKit.layouts["9:16"].hero};},/slot|layout|overlap/i]
    ];
    for(const [change,error]of bad){const input=seriesInput();change(input);assert.throws(()=>buildCreatorBrief(input),error);}
  });
}
test("R-488 SDK/embedded exact same paired package",async()=>{
  const [sdk,embedded]=await Promise.all(seriesModules.map(path=>import(path)));
  assert.deepEqual(sdk.buildCreatorBrief(seriesInput()),embedded.buildCreatorBrief(seriesInput()));
});
test("R-488 actual CLI paired drafts and invalid input do not touch job store or source",()=>{
  const dir=mkdtempSync(join(tmpdir(),"r488-series-")),home=join(dir,"home"),file=join(dir,"series.json");
  const input=seriesInput();
  const sources=input.episodes.map((episode,index)=>{
    const asset=join(dir,"owned-card-"+index+".mp4");
    writeFileSync(asset,"synthetic original card descriptor "+index);
    episode.brief.media={...episode.brief.media,asset,authorization:"authorized-local"};
    episode.brief.thumbnail.asset=asset;
    episode.brief.transcript.forEach(line=>line.asset=asset);
    return asset;
  });
  writeFileSync(file,JSON.stringify(input));
  const digest=p=>createHash("sha256").update(readFileSync(p)).digest("hex");
  const hashes=[...sources,file].map(digest);
  const env={...process.env,AVANTE_VIDEO_HOME:home};
  const run=()=>spawnSync(process.execPath,["scripts/ava-video.mjs","brief",file],{encoding:"utf8",env});
  const valid=run();assert.equal(valid.status,0,valid.stderr);
  assert.equal(JSON.parse(valid.stdout).episodes.length,2);
  assert.equal(existsSync(home),false);
  assert.deepEqual([...sources,file].map(digest),hashes);
  mkdirSync(home);
  const jobs=join(home,"jobs.json"),history=join(home,"plan-history.json");
  writeFileSync(jobs,"{broken jobs");writeFileSync(history,"{broken history");
  const before=[jobs,history].map(digest);
  assert.equal(run().status,0);
  input.episodes[1].episodeId="one";writeFileSync(file,JSON.stringify(input));
  const invalidDigest=digest(file);const denied=run();assert.equal(denied.status,2);
  assert.match(denied.stderr,/episode/i);
  assert.deepEqual([jobs,history].map(digest),before);
  assert.deepEqual(readdirSync(home).sort(),["jobs.json","plan-history.json"]);
  assert.deepEqual(sources.map(digest),hashes.slice(0,2));
  assert.equal(digest(file),invalidDigest);
});

// R-494: caller-supplied transcript, not audio/ASR verification. The cards are
// original synthetic bytes; the speech below is fictional fixture text.
const speechCards = "P3\n2 1\n255\n40 60 100  210 180 120\n";
const speechSha = createHash("sha256").update(speechCards).digest("hex");
const speechIdentity = {sourceId:"cards",clipId:"take-one",sha256:speechSha};
function speechInput(asset = "fixture://original-cards.ppm", authorization = "synthetic-fixture") {
  return {recipe:"speech-lock",media:{asset,authorization,...speechIdentity},
    sourceDurationMs:2500,cut:{startMs:500,endMs:1500},
    transcript:{...speechIdentity,reviewed:true,complete:true,cues:[
      {id:"c1",startMs:500,endMs:900,tokens:[
        {id:"t1",startMs:500,endMs:700,text:"No,"},{id:"t2",startMs:700,endMs:800,text:"not"},{id:"t3",startMs:800,endMs:900,text:"blue."}]},
      {id:"c2",startMs:1000,endMs:1499,tokens:[
        {id:"t4",startMs:1000,endMs:1100,text:"Café"},{id:"t5",startMs:1100,endMs:1200,text:"Café"},{id:"t6",startMs:1200,endMs:1499,text:"한글😀!"}]},
      {id:"c3",startMs:1499,endMs:1500,tokens:[{id:"t7",startMs:1499,endMs:1500,text:"Yes."}]},
    ]},
    proposal:{...speechIdentity,visual:"framing-and-grade",audio:{mode:"unchanged",sourceStartMs:500,sourceEndMs:1500,timelineStartMs:0,timelineEndMs:1000},
      captions:[
        {id:"c1",startMs:500,endMs:900,tokenIds:["t1","t2","t3"],text:"No,\r\nnot blue."},
        {id:"c2",startMs:1000,endMs:1499,tokenIds:["t4","t5","t6"],text:"Café  Café\n한글😀!"},
        {id:"c3",startMs:1499,endMs:1500,tokenIds:["t7"],text:"Yes."},
      ]}};
}
const speechModules = ["../packages/avante-engine-sdk/src/video-brief.js","../packages/avante-embedded/src/video-brief.js"];
for (const path of speechModules) {
  test(`R-494 ${path}: exact source-bound speech lock, original order, short cue and wrapping`,async()=>{
    const {buildCreatorBrief}=await import(path);
    const input=speechInput(), original=JSON.stringify(input), draft=buildCreatorBrief(input);
    assert.equal(draft.status,"draft");
    assert.equal(draft.recipe,"speech-lock");
    assert.deepEqual(draft.source.cut,input.cut);
    assert.equal(draft.source.sha256,speechSha);
    assert.equal(draft.speechLock.sequenceMatch,true);
    assert.equal(draft.speechLock.audioVerified,false);
    assert.deepEqual(draft.speechLock.edl.shots,[{id:"take-one",sourceIn:0.5,sourceOut:1.5,timelineIn:0,timelineOut:1,visual:"framing-and-grade"}]);
    const digest = value => createHash("sha256").update(JSON.stringify(value),"utf8").digest("hex");
    assert.equal(draft.speechLock.transcriptSha256,digest({schema:"speech-lock-transcript-v1",source:draft.source,reviewed:true,complete:true,cues:input.transcript.cues}));
    assert.equal(draft.speechLock.manifestSha256,digest({schema:"speech-lock-draft-v1",transcriptSha256:draft.speechLock.transcriptSha256,audio:input.proposal.audio,captions:input.proposal.captions,visual:input.proposal.visual}));
    assert.match(draft.speechLock.evidence,/caller-supplied transcript, not independent audio\/ASR verification/);
    assert.match(draft.speechLock.transcriptSha256,/^[a-f0-9]{64}$/);
    assert.match(draft.speechLock.manifestSha256,/^[a-f0-9]{64}$/);
    assert.deepEqual(draft.speechLock.cues,input.transcript.cues);
    assert.deepEqual(draft.speechLock.captions,input.proposal.captions);
    assert.deepEqual(draft.speechLock.audio,input.proposal.audio);
    assert.equal(draft.queueEntries,0);assert.equal(draft.rendered,false);
    assert.equal(draft.uploaded,false);assert.equal(draft.posted,false);
    assert.equal(draft.exportPath,null);
    assert.deepEqual(draft,buildCreatorBrief(input));
    assert.equal(JSON.stringify(input),original);
    const layout=speechInput();layout.proposal.captions[0].text="No, not blue.";
    const wrapped=buildCreatorBrief(layout);
    assert.equal(wrapped.speechLock.transcriptSha256,draft.speechLock.transcriptSha256);
    assert.notEqual(wrapped.speechLock.manifestSha256,draft.speechLock.manifestSha256);
    const different=speechInput();for(const record of [different.media,different.transcript,different.proposal])record.sha256="b".repeat(64);
    assert.notEqual(buildCreatorBrief(different).speechLock.transcriptSha256,draft.speechLock.transcriptSha256);
  });
  test(`R-494 ${path}: malformed or altered transcript/selection/intent fails closed`,async()=>{
    const {buildCreatorBrief}=await import(path);
    const cases=[
      ["unreviewed",i=>i.transcript.reviewed=false],
      ["incomplete",i=>i.transcript.complete=false],
      ["missing source digest",i=>delete i.media.sha256],
      ["wrong source",i=>i.proposal.sourceId="other"],
      ["wrong clip",i=>i.transcript.clipId="other"],
      ["wrong digest",i=>i.transcript.sha256="a".repeat(64)],
      ["unknown cue",i=>i.proposal.captions[0].id="other"],
      ["omitted cue",i=>i.proposal.captions.pop()],
      ["added cue",i=>i.proposal.captions.push(i.proposal.captions[0])],
      ["reordered cue",i=>i.transcript.cues.reverse()],
      ["reordered caption",i=>i.proposal.captions.reverse()],
      ["overlapping cue",i=>i.transcript.cues[1].startMs=899],
      ["reversed cue",i=>i.transcript.cues[0].endMs=450],
      ["outside cut",i=>i.transcript.cues[2].endMs=1501],
      ["unrepresentable sub-ms",i=>i.transcript.cues[2].startMs=1499.5],
      ["duplicate cue",i=>i.transcript.cues[1].id="c1"],
      ["sparse cue",i=>delete i.transcript.cues[1]],
      ["sparse token",i=>delete i.transcript.cues[0].tokens[1]],
      ["sparse caption",i=>delete i.proposal.captions[1]],
      ["duplicate token",i=>i.transcript.cues[1].tokens[0].id="t1"],
      ["missing token",i=>i.proposal.captions[0].tokenIds.pop()],
      ["duplicate caption token",i=>i.proposal.captions[0].tokenIds[1]="t1"],
      ["reordered tokens",i=>i.proposal.captions[1].tokenIds.reverse()],
      ["misordered token time",i=>i.transcript.cues[0].tokens.reverse()],
      ["token crosses cue",i=>i.transcript.cues[0].tokens[0].endMs=1001],
      ["unknown beginning",i=>i.cut.startMs=499],
      ["unknown end",i=>i.cut.endMs=1501],
      ["caption changes time",i=>i.proposal.captions[0].endMs=800],
      ["source altered",i=>i.proposal.audio.sourceStartMs=501],
      ["timeline gap",i=>i.proposal.audio.timelineStartMs=1],
      ["timeline shortening",i=>i.proposal.audio.timelineEndMs=999],
      ["retime",i=>i.proposal.audio.speed=2],
      ["audio alteration",i=>i.proposal.audio.mode="denoise"],
      ["dub",i=>i.proposal.audio.voice="other"],
      ["music",i=>i.proposal.music="track"],
      ["multiple shots",i=>i.proposal.shots=[]],
      ["external source",i=>i.media.asset="https://example.test/video.mp4"],
      ["reference-only",i=>i.media.authorization="reference-only"],
      ["export",i=>i.exportPath="/tmp/export.mp4"],
      ["shorter target",i=>i.targetDurationSeconds=0.5],
      ["trimmed negation",i=>i.proposal.captions[0].text="No, blue."],
      ["added term",i=>i.proposal.captions[0].text="No, not really blue."],
      ["changed punctuation",i=>i.proposal.captions[0].text="No not blue."],
      ["changed case",i=>i.proposal.captions[2].text="yes."],
      ["changed diacritic",i=>i.proposal.captions[1].text="Cafe Café 한글😀!"],
      ["different Unicode sequence",i=>i.proposal.captions[1].text="Cafe\u0301 Café 한글😀!"],
      ["replaced text",i=>i.proposal.captions[0].text="No, not red."],
      ["dropped repeated term",i=>i.proposal.captions[1].text="Café 한글😀!"],
      ["translated caption",i=>i.proposal.captions[1].text="Coffee Coffee Korean!"],
    ];
    for(const [label,tweak] of cases){const i=speechInput();tweak(i);assert.throws(()=>buildCreatorBrief(i),/speech-lock/,label);}
    // Prior bug: the obsolete generic brief schema silently accepted an opt-in
    // speech-lock recipe even without reviewed evidence, sorting reversed cues.
    assert.throws(()=>buildCreatorBrief({...briefInput(),recipe:"speech-lock",transcript:[...transcript].reverse()}),/speech-lock/);
  });
}
test("R-494 SDK/embedded parity and actual offline CLI rejects bad speech lock without job or source writes",async()=>{
  const {buildCreatorBrief:sdk}=await import(speechModules[0]),{buildCreatorBrief:embedded}=await import(speechModules[1]);
  assert.deepEqual(sdk(speechInput()),embedded(speechInput()));
  const dir=mkdtempSync(join(tmpdir(),"r494-draft-")),home=join(dir,"home"),source=join(dir,"cards.ppm"),file=join(dir,"brief.json");
  writeFileSync(source,speechCards);
  const original=readFileSync(source),input=speechInput(source,"authorized-local");
  const run=()=>spawnSync(process.execPath,["scripts/ava-video.mjs","brief",file],{encoding:"utf8",env:{...process.env,AVANTE_VIDEO_HOME:home}});
  writeFileSync(file,JSON.stringify(input));
  const good=run();assert.equal(good.status,0,good.stderr);assert.deepEqual(JSON.parse(good.stdout),sdk(input));
  assert.equal(existsSync(home),false);
  mkdirSync(home);const jobs=join(home,"jobs.json"),history=join(home,"plan-history.json");
  writeFileSync(jobs,"{broken jobs");writeFileSync(history,"{broken history");
  const hashes=[readFileSync(jobs),readFileSync(history)];
  const old={...briefInput(),recipe:"speech-lock",transcript:[...transcript].reverse()};
  for(const bad of [old,{...input,proposal:{...input.proposal,sha256:"a".repeat(64)}},{...input,exportPath:join(dir,"should-not-exist.mp4")}]){
    writeFileSync(file,JSON.stringify(bad));const result=run();assert.equal(result.status,2,result.stdout);assert.match(result.stderr,/speech-lock/);
  }
  assert.deepEqual([readFileSync(jobs),readFileSync(history)],hashes);
  assert.deepEqual(readFileSync(source),original);
  assert.deepEqual(readdirSync(dir).sort(),["brief.json","cards.ppm","home"]);
  assert.deepEqual(readdirSync(home).sort(),["jobs.json","plan-history.json"]);
});

test("R-494 explicit incomplete legacy-shaped speech-lock cannot fall through to ordinary CLI brief",()=>{
  const dir=mkdtempSync(join(tmpdir(),"r494-red-")),home=join(dir,"home"),file=join(dir,"brief.json");
  const input=briefInput(),env={...process.env,AVANTE_VIDEO_HOME:home};
  const run=()=>spawnSync(process.execPath,["scripts/ava-video.mjs","brief",file],{encoding:"utf8",env});
  writeFileSync(file,JSON.stringify(input));const ordinary=run();assert.equal(ordinary.status,0,ordinary.stderr);
  writeFileSync(file,JSON.stringify({...input,recipe:"speech-lock",transcript:[...transcript].reverse()}));
  const red=run();assert.equal(red.status,2,"incomplete speech-lock was accepted as ordinary draft");
  assert.match(red.stderr,/speech-lock/);assert.equal(existsSync(home),false);
});


test("R-494 browser module graph keeps ordinary/launch/series briefs importable, refuses speech-lock without Node digest support",()=>{
  // The restricted linker models a browser: file-relative modules only,
  // no process global, no Node builtins or browser shim. The actual module
  // and EDL implementation run in that independent realm.
  const program = `
    import assert from "node:assert/strict";
    import { readFileSync } from "node:fs";
    import { SourceTextModule, createContext } from "node:vm";
    import { pathToFileURL } from "node:url";
    const context = createContext({});
    const modules = new Map();
    function load(url) {
      if (!modules.has(url)) modules.set(url,new SourceTextModule(readFileSync(new URL(url),"utf8"),{context,identifier:url}));
      return modules.get(url);
    }
    const entry = load(pathToFileURL(process.argv[1]).href);
    await entry.link((specifier,mod)=>{
      assert.ok(specifier.startsWith("."),"browser module has a bare/builtin import: "+specifier);
      return load(new URL(specifier,mod.identifier).href);
    });
    await entry.evaluate();
    const build = entry.namespace.buildCreatorBrief;
    const inputs = JSON.parse(process.argv[2]);
    assert.equal(build(inputs.ordinary).status,"draft");
    assert.equal(build(inputs.launch).recipe,"launch-teaser");
    assert.equal(build(inputs.series).recipe,"series-kit");
    assert.throws(()=>build(inputs.speech),/speech-lock.*Node.*CLI/);
  `;
  for(const modulePath of speechModules) {
    const path = new URL(modulePath,import.meta.url).pathname;
    const child=spawnSync(process.execPath,["--experimental-vm-modules","--input-type=module","-e",program,path,
      JSON.stringify({ordinary:briefInput(),launch:launchInput(),series:seriesInput(),speech:speechInput()})],{encoding:"utf8"});
    assert.equal(child.status,0,child.stderr);
  }
});

function experimentMetric() {
  return { name: "qualified-response", unit: "unique-qualifying-response", per: "comparable-impression", maxOncePerImpression: true };
}
function experimentDistribution() {
  return { mode: "trial-only", changedAtHour: null, stableThroughWindow: true };
}
function experimentInput(overrides = {}) {
  const base = briefInput();
  const metric = experimentMetric();
  const distribution = experimentDistribution();
  const common = {
    asset: base.media.asset, cut: { start: 20, end: 30 },
    publishedOn: "2026-12-20", observedOn: "2026-12-21", windowHours: 24,
    creator: "own-creator", account: "own-account", platform: "youtube", format: "shorts",
    audience: "trial-non-followers", distribution, metric,
  };
  const obs = (variant, observationId, sourceId, numerator, impressions, plays) => ({
    ...common, observationId, sourceId, variant, numerator, impressions, plays,
  });
  const baseline = (observationId, sourceId, asset, numerator, impressions) => ({
    ...common, observationId, sourceId, asset, cut: { start: 0, end: 10 },
    publishedOn: "2026-12-10", observedOn: "2026-12-11", numerator, impressions,
  });
  return {
    id: "exp-580", variable: "overlayText", evaluatedOn: "2026-12-28",
    minimumImpressions: 10000, minimumLift: 0.1, baselineEstimator: "median",
    uncertainty: "wilson-95-nonoverlap", metric,
    observations: [
      obs("A", "obs-a", "src-a", 2400, 20000, 13000),
      obs("B", "obs-b", "src-b", 3200, 20000, 8900),
    ],
    baseline: [
      baseline("base-1", "src-base-1", "fixture://baseline-one.mp4", 1000, 10000),
      baseline("base-2", "src-base-2", "fixture://baseline-two.mp4", 1400, 10000),
    ],
    ...overrides,
  };
}
const experimentModules = ["../packages/avante-engine-sdk/src/video-brief.js", "../packages/avante-embedded/src/video-brief.js"];

for (const path of experimentModules) {
  test(`R-580 ${path}: complete high-evidence A/B yields one reproducible descriptive recommendation`, async () => {
    const { buildCreatorBrief } = await import(path);
    const input = briefInput({ experiment: experimentInput() }), snapshot = JSON.stringify(input);
    const draft = buildCreatorBrief(input);
    assert.equal(JSON.stringify(input), snapshot, "evaluation must not mutate supplied evidence");
    const ev = draft.experimentEvaluation;
    assert.equal(ev.kind, "trial-evaluation");
    assert.equal(ev.experimentId, "exp-580");
    assert.equal(ev.declaredVariable, "overlayText");
    assert.equal(ev.variable, "overlayText");
    assert.equal(ev.decision, "recommendation");
    assert.equal(ev.ranked, true);
    assert.equal(ev.winner, "B", "B has higher supplied rate despite fewer plays");
    assert.deepEqual(ev.ranking, ["B", "A"]);
    assert.equal(ev.recommendation.variant, "B");
    assert.equal(ev.recommendation.status, "provisional-descriptive-recommendation");
    assert.equal(ev.recommendation.causalClaim, false);
    assert.equal(ev.baseline.estimator, "median");
    assert.ok(Math.abs(ev.baseline.rate - 0.12) < 1e-12, "median of 10% and 14% baseline rates");
    assert.deepEqual(ev.baseline.observations.map((row) => row.observationId), ["base-1", "base-2"]);
    const a = ev.comparison.find((row) => row.variant === "A");
    const b = ev.comparison.find((row) => row.variant === "B");
    assert.equal(a.numerator, 2400); assert.equal(a.impressions, 20000); assert.equal(a.plays, 13000);
    assert.equal(b.numerator, 3200); assert.equal(b.impressions, 20000); assert.equal(b.plays, 8900);
    assert.ok(Math.abs(a.rate - 0.12) < 1e-12);
    assert.ok(Math.abs(a.normalizedLift) < 1e-12);
    assert.ok(Math.abs(b.rate - 0.16) < 1e-12);
    assert.ok(Math.abs(b.normalizedLift - 1 / 3) < 1e-9);
    assert.ok(b.interval95.low > a.interval95.high, "conservative intervals separate B from A");
    assert.ok(a.interval95.low >= 0 && b.interval95.high <= 1);
    assert.equal(ev.limitations.length > 0, true);
    assert.equal(ev.learningLogDraft.status, "draft-only-private");
    assert.equal(ev.learningLogDraft.private, true);
    assert.equal(ev.learningLogDraft.causalClaim, false);
    assert.equal(ev.learningLogDraft.published, false);
    assert.match(ev.learningLogDraft.finding, /B/);
    assert.deepEqual(ev.predictions, []);
    assert.equal(ev.queueEntries + ev.dms, 0);
    assert.equal(ev.rendered || ev.uploaded || ev.posted || ev.published || ev.metricsWritten, false);
    assert.equal(draft.status, "draft");
    assert.equal(draft.abHypotheses[0].launched, false);
    assert.equal(draft.abHypotheses[0].winner, null, "editorial hypothesis stays unlaunched");
    assert.equal(draft.exportPath, null);
    const reordered = experimentInput();
    reordered.observations.reverse(); reordered.baseline.reverse();
    assert.deepEqual(buildCreatorBrief(briefInput({ experiment: reordered })), draft, "reorder invariance");
  });

  test(`R-580 ${path}: missing, incomparable, uncertain or invalid evidence never ranks or wins`, async () => {
    const { buildCreatorBrief } = await import(path);
    const cases = [
      ["missing impressions retaining plays", (x) => { delete x.observations[0].impressions; x.observations[0].shares = 40; x.observations[0].dashboardPercent = 12; }, /impressions|invalid-row/],
      ["zero impressions", (x) => { x.observations[0].impressions = 0; }, /impressions/],
      ["small impressions", (x) => { x.observations[0].impressions = 9000; x.observations[0].numerator = 1080; }, /insufficient-impressions/],
      ["zero baseline", (x) => { x.baseline.forEach((row) => { row.numerator = 0; }); }, /zero-baseline/],
      ["incompatible numerator semantics", (x) => { x.observations[1].metric.unit = "plays"; }, /metric/],
      ["not unique once per impression", (x) => { x.observations[0].metric.maxOncePerImpression = false; }, /metric/],
      ["numerator over impressions", (x) => { x.observations[0].numerator = 20001; }, /numerator/],
      ["negative numerator", (x) => { x.observations[0].numerator = -1; }, /numerator/],
      ["non-safe count", (x) => { x.observations[0].impressions = Number.MAX_SAFE_INTEGER + 1; }, /impressions/],
      ["baseline another creator", (x) => { x.baseline[0].creator = "other-creator"; }, /scope/],
      ["cross-platform", (x) => { x.observations[1].platform = "instagram"; }, /scope/],
      ["audience mismatch", (x) => { x.observations[1].audience = "followers"; }, /scope/],
      ["B opened to followers at hour 10", (x) => { x.observations[1].distribution = { mode: "trial-only", changedAtHour: 10, stableThroughWindow: false }; }, /distribution|comparable/],
      ["unknown graduation state", (x) => { x.observations[1].distribution = { mode: "unknown", changedAtHour: null, stableThroughWindow: false }; }, /distribution|comparable/],
      ["share_to_feed false is not trial-only", (x) => { x.observations[1].shareToFeed = false; delete x.observations[1].distribution; }, /distribution|invalid-row/],
      ["unequal windows", (x) => { x.observations[1].windowHours = 48; }, /window/],
      ["incomplete stale window", (x) => { x.observations[0].observedOn = "2026-12-20"; }, /window-incomplete/],
      ["future window", (x) => { x.observations[0].publishedOn = "2026-12-29"; x.observations[0].observedOn = "2026-12-30"; }, /window-future/],
      ["duplicate observation id", (x) => { x.observations[1].observationId = "obs-a"; }, /duplicate/],
      ["duplicate source record", (x) => { x.baseline[0].sourceId = "src-b"; }, /duplicate/],
      ["wrong variant", (x) => { x.observations[1].variant = "C"; }, /variant/],
      ["wrong cut", (x) => { x.observations[0].cut = { start: 20, end: 24 }; }, /binding|cut/],
      ["wrong asset", (x) => { x.observations[0].asset = "fixture://other.mp4"; }, /binding|asset/],
      ["unapproved variable", (x) => { x.variable = "music"; }, /variable/],
      ["incomplete cohort", (x) => { x.observations = [x.observations[0]]; }, /cohort|incomplete/],
      ["tie", (x) => { x.observations[1].numerator = 2400; }, /tie/],
      ["low-evidence overlap", (x) => {
        x.minimumImpressions = 1000;
        x.observations[0].impressions = 1000; x.observations[0].numerator = 120;
        x.observations[1].impressions = 1000; x.observations[1].numerator = 150;
        x.baseline = x.baseline.map((row) => ({ ...row, impressions: 1000, numerator: 100 }));
      }, /uncertain/],
      ["below minimum effect", (x) => { x.minimumLift = 0.5; }, /below-minimum-effect/],
      ["missing baseline", (x) => { x.baseline = [x.baseline[0]]; }, /baseline/],
      ["unknown experiment field", (x) => { x.music = "unapproved"; }, /field/],
    ];
    for (const [label, change, expected] of cases) {
      const experiment = experimentInput(); change(experiment);
      const draft = buildCreatorBrief(briefInput({ experiment }));
      const ev = draft.experimentEvaluation;
      assert.equal(ev.decision, "inconclusive", label);
      assert.equal(ev.ranked, false, label);
      assert.equal(ev.winner, null, label);
      assert.equal(ev.recommendation, null, label);
      assert.deepEqual(ev.ranking, [], label);
      assert.ok(ev.reasons.some((reason) => expected.test(reason)), `${label}: ${ev.reasons.join(",")}`);
      assert.equal(ev.learningLogDraft.private, true, label);
      assert.equal(ev.learningLogDraft.causalClaim, false, label);
      assert.equal(draft.status, "draft", label);
      if (label === "missing impressions retaining plays") {
        const a = ev.comparison.find((row) => row.variant === "A");
        assert.equal(a.impressions, null, "no inferred denominator");
        assert.equal(a.rate, null, "no invented rate");
        assert.equal(a.plays, 13000);
      }
    }
    const noHypothesis = buildCreatorBrief(briefInput({ topic: "lighting", experiment: experimentInput() }));
    assert.equal(noHypothesis.experimentEvaluation.winner, null);
    assert.equal(noHypothesis.experimentEvaluation.ranked, false);
    assert.ok(noHypothesis.experimentEvaluation.reasons.some((reason) => /hypothesis|variable/.test(reason)));
  });
}

test("R-580 ordinary brief has no calibrated recommendation; SDK/embedded evaluation matches", async () => {
  const [sdk, embedded] = await Promise.all(experimentModules.map((path) => import(path)));
  for (const mod of [sdk, embedded]) {
    const plain = mod.buildCreatorBrief(briefInput());
    assert.equal(Object.hasOwn(plain, "experimentEvaluation"), false);
    assert.equal(plain.abHypotheses[0].winner, null);
  }
  const input = briefInput({ experiment: experimentInput() });
  const sdkDraft = sdk.buildCreatorBrief(input), embeddedDraft = embedded.buildCreatorBrief(input);
  assert.equal(sdkDraft.experimentEvaluation.kind, "trial-evaluation");
  assert.deepEqual(sdkDraft, embeddedDraft);
});

// R-613: a matching caller-supplied category is not enough: the supported
// trial-only token, with affirmative continuous-window evidence, is required.
const nonTrialModes = ["public", "public-feed", "followers", "everyone", "non-trial", "mixed-distribution", "arbitrary-category", "organic", "TRIAL-ONLY", "trial_only"];
function withDistribution(experiment, distribution) {
  const row = (entry) => ({ ...entry, distribution: { ...distribution } });
  return { ...experiment, observations: experiment.observations.map(row), baseline: experiment.baseline.map(row) };
}
function assertInconclusiveTrial(draft, reason) {
  const ev = draft.experimentEvaluation;
  assert.equal(ev.decision, "inconclusive");
  assert.equal(ev.ranked, false);
  assert.equal(ev.winner, null);
  assert.equal(ev.recommendation, null);
  assert.deepEqual(ev.ranking, []);
  assert.ok(ev.reasons.includes(reason), ev.reasons.join(","));
  assert.equal(ev.learningLogDraft.status, "draft-only-private");
  assert.equal(ev.learningLogDraft.private, true);
  assert.equal(ev.learningLogDraft.winner, null);
  assert.equal(ev.learningLogDraft.causalClaim, false);
  assert.equal(ev.learningLogDraft.published || ev.learningLogDraft.reused, false);
  assert.equal(ev.launched || ev.published || ev.rendered || ev.uploaded || ev.posted || ev.metricsWritten, false);
  assert.equal(ev.queueEntries, 0);
  assert.equal(ev.dms, 0);
  assert.deepEqual(ev.predictions, []);
  assert.equal(draft.status, "draft");
  assert.equal(draft.exportPath, null);
  assert.equal(draft.abHypotheses[0].launched, false);
  assert.equal(draft.abHypotheses[0].winner, null);
}
for (const path of experimentModules) {
  test(`R-613 ${path}: matched unsupported and noncanonical distribution modes never recommend`, async () => {
    const { buildCreatorBrief } = await import(path);
    const drafts = nonTrialModes.map((mode) => {
      const experiment = withDistribution(experimentInput(), { ...experimentDistribution(), mode });
      const input = briefInput({ experiment });
      const before = JSON.stringify(input);
      const draft = buildCreatorBrief(input);
      assert.equal(JSON.stringify(input), before, mode);
      const reversed = { ...experiment, observations: [...experiment.observations].reverse(), baseline: [...experiment.baseline].reverse() };
      assert.deepEqual(buildCreatorBrief(briefInput({ experiment: reversed })), draft, mode);
      return { mode, draft };
    });
    // Compare the entire table to show every failing category, rather than
    // stopping at the first false recommendation.
    assert.deepEqual(drafts.map(({ mode, draft }) => [mode, draft.experimentEvaluation.decision]),
      nonTrialModes.map((mode) => [mode, "inconclusive"]));
    for (const { draft } of drafts) {
      assertInconclusiveTrial(draft, "distribution-not-comparable");
      const ev = draft.experimentEvaluation;
      assert.deepEqual(ev.reasons, ["distribution-not-comparable"]);
      assert.equal(ev.baseline.rate, null, "ineligible baseline must not normalize lift");
      assert.deepEqual(ev.comparison.map((row) => [row.variant, row.numerator, row.impressions, row.plays, row.rate, row.normalizedLift]),
        [["A", 2400, 20000, 13000, 0.12, null], ["B", 3200, 20000, 8900, 0.16, null]]);
      assert.deepEqual(ev.baseline.observations.map((row) => [row.observationId, row.numerator, row.impressions, row.rate]),
        [["base-1", 1000, 10000, 0.1], ["base-2", 1400, 10000, 0.14]]);
      assert.deepEqual(ev.evidence, {
        observationIds: ["obs-a", "obs-b"],
        sourceIds: ["src-a", "src-b", "src-base-1", "src-base-2"].sort(),
        baselineObservationIds: ["base-1", "base-2"],
      });
      assert.deepEqual(ev.learningLogDraft.provenance, ev.evidence);
      assert.ok(ev.comparison.every((row) => row.status === "invalid"));
      assert.ok(ev.baseline.observations.every((row) => row.status === "invalid"));
    }
  });

  test(`R-613 ${path}: missing, malformed, mismatched or unstable trial evidence remains inconclusive`, async () => {
    const { buildCreatorBrief } = await import(path);
    const cases = [
      ["unknown", { ...experimentDistribution(), mode: "unknown" }, "distribution-not-comparable"],
      ["blank", { ...experimentDistribution(), mode: "" }, "invalid-distribution"],
      ["whitespace", { ...experimentDistribution(), mode: " trial-only " }, "invalid-distribution"],
      ["missing descriptor", undefined, "invalid-distribution"],
      ["extra field", { ...experimentDistribution(), shareToFeed: false }, "invalid-distribution"],
      ["transition", { ...experimentDistribution(), changedAtHour: 10 }, "distribution-not-comparable"],
      ["unstable", { ...experimentDistribution(), stableThroughWindow: false }, "distribution-not-comparable"],
      ["missing transition", { mode: "trial-only", stableThroughWindow: true }, "distribution-not-comparable"],
      ["missing stability", { mode: "trial-only", changedAtHour: null }, "distribution-not-comparable"],
      ["non-trial", { ...experimentDistribution(), mode: "public" }, "distribution-not-comparable"],
    ];
    for (const [label, distribution, reason] of cases) {
      for (const collection of ["observations", "baseline"]) {
        for (const index of [0, 1]) {
          const experiment = experimentInput();
          if (distribution === undefined) delete experiment[collection][index].distribution;
          else experiment[collection][index].distribution = distribution;
          const input = briefInput({ experiment });
          const before = JSON.stringify(input);
          const draft = buildCreatorBrief(input);
          assert.equal(draft.experimentEvaluation.decision, "inconclusive", `${label}: ${collection} ${index}`);
          assertInconclusiveTrial(draft, reason);
          assert.equal(JSON.stringify(input), before);
        }
      }
    }
    const experiment = experimentInput();
    experiment.observations[0].shareToFeed = false;
    delete experiment.observations[0].distribution;
    assertInconclusiveTrial(buildCreatorBrief(briefInput({ experiment })), "invalid-distribution");
  });
}

test("R-613 SDK and embedded produce identical results for stable trial and matched non-trial cohorts", async () => {
  const [sdk, embedded] = await Promise.all(experimentModules.map((path) => import(path)));
  for (const mode of ["trial-only", ...nonTrialModes, "unknown", "", " trial-only "]) {
    const input = briefInput({ experiment: withDistribution(experimentInput(), { ...experimentDistribution(), mode }) });
    assert.deepEqual(sdk.buildCreatorBrief(input), embedded.buildCreatorBrief(input), mode);
  }
});

test("R-580 actual CLI evaluates supplied synthetic observations with zero execution or persistent changes; R-613 matched non-trial cohort is inconclusive", () => {
  const dir = mkdtempSync(join(tmpdir(), "r580-experiment-"));
  const home = join(dir, "home"), source = join(dir, "own-source.mp4"), briefFile = join(dir, "brief.json");
  const marker = join(dir, "clipfarm-ran");
  const sentinelBin = join(dir, "sentinel-clipfarm");
  mkdirSync(home); mkdirSync(join(home, "work")); mkdirSync(join(home, "out"));
  writeFileSync(source, "original synthetic descriptor bytes; not real media");
  writeFileSync(sentinelBin, `#!/bin/sh\ntouch ${JSON.stringify(marker)}\nexit 99\n`, { mode: 0o755 });
  const digest = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
  const sentinels = {
    jobs: join(home, "jobs.json"), metrics: join(home, "metrics.jsonl"),
    history: join(home, "plan-history.json"), work: join(home, "work", "sentinel"), out: join(home, "out", "sentinel"),
  };
  writeFileSync(sentinels.jobs, JSON.stringify({ jobs: [{ id: "sentinel-queued", status: "queued" }] }));
  writeFileSync(sentinels.metrics, "{\"sentinel\":true}\n");
  writeFileSync(sentinels.history, JSON.stringify({ version: 1, undo: [], sentinel: "unchanged" }));
  writeFileSync(sentinels.work, "sentinel work bytes"); writeFileSync(sentinels.out, "sentinel output bytes");
  const input = briefInput({ media: { asset: source }, thumbnail: { asset: source, sourceTime: 22.5, timeAxis: "source" },
    experiment: experimentInput({ observations: experimentInput().observations.map((row) => ({ ...row, asset: source })) }) });
  writeFileSync(briefFile, JSON.stringify(input));
  const files = [source, briefFile, ...Object.values(sentinels)];
  const before = files.map(digest);
  const listing = readdirSync(home).sort();
  const run = (payload) => {
    writeFileSync(briefFile, JSON.stringify(payload));
    return spawnSync(process.execPath, ["scripts/ava-video.mjs", "brief", briefFile], {
      encoding: "utf8", env: { ...process.env, AVANTE_VIDEO_HOME: home, CLIPFARM_BIN: sentinelBin },
    });
  };
  const good = run(input);
  assert.equal(good.status, 0, good.stderr);
  const draft = JSON.parse(good.stdout);
  assert.equal(draft.status, "draft");
  assert.equal(draft.experimentEvaluation.decision, "recommendation");
  assert.equal(draft.experimentEvaluation.winner, "B");
  const opened = experimentInput();
  opened.observations = opened.observations.map((row, index) => index === 1
    ? { ...row, asset: source, distribution: { mode: "trial-only", changedAtHour: 10, stableThroughWindow: false } }
    : { ...row, asset: source });
  const denied = run(briefInput({ media: { asset: source }, thumbnail: { asset: source, sourceTime: 22.5, timeAxis: "source" }, experiment: opened }));
  assert.equal(denied.status, 0, denied.stderr);
  const noWinner = JSON.parse(denied.stdout).experimentEvaluation;
  assert.equal(noWinner.decision, "inconclusive");
  assert.equal(noWinner.winner, null);
  assert.deepEqual(noWinner.ranking, []);
  // Check the original sentinel state before and after the matched public case.
  assert.equal(existsSync(marker), false, "clipfarm sentinel never ran");
  assert.deepEqual(readdirSync(home).sort(), listing);
  assert.deepEqual(Object.values(sentinels).map(digest), before.slice(2));
  const publicCohort = { ...input, experiment: withDistribution(input.experiment, { ...experimentDistribution(), mode: "public" }) };
  const publicResult = run(publicCohort);
  assert.equal(publicResult.status, 0, publicResult.stderr);
  assertInconclusiveTrial(JSON.parse(publicResult.stdout), "distribution-not-comparable");
  assert.equal(existsSync(marker), false, "clipfarm sentinel never ran");
  assert.deepEqual(readdirSync(home).sort(), listing);
  assert.deepEqual(Object.values(sentinels).map(digest), before.slice(2));
  assert.equal(digest(source), before[0]);
});

