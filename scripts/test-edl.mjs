#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   EDL diff and undo (R-013 #39).

   Proves, over real plan JSON shapes:
   - edit-plan-v1 and clipfarm project diffs print plain added/removed/changed lines;
   - equal plans (including volatile-only changes) print "no changes";
   - bounded undo/redo restores the exact previous plan (property test);
   - a no-op edit adds no history, a new edit clears redo, state survives restart;
   - the child-process pipeline captures ingest and refine plans, persists
     history, and CLI plan/diff/undo/redo show and restore the project JSON;
   - Desktop panel and static preview carry the plan diff and undo state.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  createEdlHistory,
  diffPlans,
  formatCutRange,
  formatCutTime,
  formatPlanLines,
  normalizePlan,
} from "../packages/avante-engine-sdk/src/edl.js";
import { desktopVideoLine, videoJobLine, videoPlanLine } from "../packages/avante-engine-sdk/src/video-edit.js";
import { desktopView } from "../packages/avante-engine-sdk/src/ava-desktop.js";
import { createVideoHost } from "./ava-video.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PRESET = JSON.parse(readFileSync(join(ROOT, "vendor/clipfarm/docs/presets/high-retention-zoom.json"), "utf8"));

function editPlan({ shots, captions, aspect = "9:16", cutEveryS = PRESET.cutEveryS, title = "First line" }) {
  return {
    schema: "edit-plan-v1",
    source: { path: "/tmp/interview.mp4", durationS: 120, width: 1920, height: 1080, fps: 30 },
    profile: { ...PRESET, name: "High-Retention Zoom", cutEveryS },
    shots,
    captions: captions ?? {
      burnIn: true,
      cards: [
        { startS: 0, endS: 1.5, words: [{ text: title, startS: 0, endS: 0.5 }, { text: "wins", startS: 0.5, endS: 1.5 }] },
        { startS: 1.5, endS: 3.0, words: [{ text: "second", startS: 1.5, endS: 3.0 }] },
      ],
    },
    audio: { deadAirPolicy: "trim", targetLufs: -14 },
    output: { aspect, width: 1080, height: 1920, fps: 30, quality: "high" },
  };
}

function baseShots() {
  return [
    { startS: 12.4, endS: 18.0, reason: "hook", zoom: [{ atS: 0, scale: 1.12 }] },
    { startS: 18.0, endS: 24.0, reason: "dense-speech" },
    { startS: 24.0, endS: 31.0, reason: "pacing" },
    { startS: 31.0, endS: 38.0, reason: "reaction" },
  ];
}

test("edit-plan-v1: plain diff lines for cut range, removed cut, caption text and top-level fields", () => {
  const before = editPlan({ shots: baseShots() });
  const shots = baseShots();
  shots[2] = { ...shots[2], startS: 12.4, endS: 16.9 };
  shots.pop();
  const after = editPlan({
    shots,
    captions: {
      burnIn: false,
      cards: [
        { startS: 0, endS: 1.5, words: [{ text: "First line fixed", startS: 0, endS: 0.5 }, { text: "wins", startS: 0.5, endS: 1.5 }] },
        { startS: 1.5, endS: 3.0, words: [{ text: "second", startS: 1.5, endS: 3.0 }] },
      ],
    },
    aspect: "1:1",
    cutEveryS: 4.0,
  });
  const diff = diffPlans(before, after);
  assert.equal(diff.kinds[0], "edit-plan-v1");
  assert.ok(diff.lines.includes("cut 3: 00:24.0-00:31.0 -> 00:12.4-00:16.9"), diff.lines.join("\n"));
  assert.ok(diff.lines.includes("cut 4 removed"), diff.lines.join("\n"));
  assert.ok(diff.lines.includes("caption 1 text: \"First line wins\" -> \"First line fixed wins\""), diff.lines.join("\n"));
  assert.ok(diff.lines.includes("captions burnIn: true -> false"), diff.lines.join("\n"));
  assert.ok(diff.lines.includes("output.aspect: \"9:16\" -> \"1:1\""), diff.lines.join("\n"));
  assert.ok(diff.lines.includes("profile.cutEveryS: 3.5 -> 4"), diff.lines.join("\n"));
  assert.equal(diff.added, 0);
  assert.equal(diff.removed, 1);
  assert.ok(diff.changed >= 4);
  assert.equal(diff.hasChanges, true);
  assert.match(diff.summary, /0 added · 1 removed · \d+ changed/);

  const added = diffPlans(editPlan({ shots: baseShots() }), editPlan({ shots: [...baseShots(), { startS: 45.0, endS: 50.0, reason: "human edit" }] }));
  assert.ok(added.lines.includes("cut 5 added: 00:45.0-00:50.0"), added.lines.join("\n"));
  assert.equal(added.added, 1);
});

test("the example lines from Andy's brief come out verbatim", () => {
  const before = editPlan({ shots: baseShots().slice(0, 1).map((shot) => ({ startS: 12.4, endS: 18.0 })).concat([{ startS: 20, endS: 25 }, { startS: 26, endS: 30 }]) });
  const after = editPlan({ shots: [{ startS: 12.4, endS: 16.9 }, { startS: 20, endS: 25 }] });
  const lines = diffPlans(before, after).lines;
  assert.ok(lines.includes("cut 1: 00:12.4-00:18.0 -> 00:12.4-00:16.9"), lines.join("\n"));
  assert.ok(lines.includes("cut 3 removed"), lines.join("\n"));
});

test("no changes and volatile-only changes print no changes", () => {
  const plan = editPlan({ shots: baseShots() });
  const copy = JSON.parse(JSON.stringify(plan));
  copy.transcript = { words: [{ text: "ignored", startS: 0, endS: 1 }] };
  const diff = diffPlans(plan, copy);
  assert.deepEqual(diff.lines, ["no changes"]);
  assert.equal(diff.hasChanges, false);
  assert.equal(diff.summary, "no changes");

  const project = {
    id: "proj-1",
    name: "Podcast",
    clips: [
      { id: "c1", start: 0, end: 15, title: "One", caption: "cap one", hashtags: ["a"], settings: { quality: "balanced" }, exports: ["old.mp4"], qa: { ok: true } },
      { id: "c2", start: 15, end: 30, title: "Two", caption: "cap two", hashtags: ["b"], settings: { quality: "balanced" } },
    ],
  };
  const volatile = JSON.parse(JSON.stringify(project));
  volatile.updated_at = "2026-12-17T00:00:00Z";
  volatile.clips[0].exports = ["new.mp4"];
  volatile.clips[0].qa = { ok: false };
  volatile.stages = [{ stage: "refine", ms: 12 }];
  assert.deepEqual(diffPlans(project, volatile).lines, ["no changes"], "exports/qa/updated_at/stages do not count as plan changes");
});

test("clipfarm project JSON diffs cuts, titles, captions, hashtags and settings", () => {
  const before = {
    name: "Podcast",
    platform: "tiktok",
    clips: [
      { id: "c1", start: 0, end: 15, title: "One", caption: "cap one", hashtags: ["a"], settings: { quality: "balanced", captions: true } },
      { id: "c2", start: 15, end: 30, title: "Two", caption: "cap two", hashtags: ["b"], settings: { quality: "balanced", captions: true } },
    ],
  };
  const after = JSON.parse(JSON.stringify(before));
  after.clips[0].end = 12.4;
  after.clips[0].title = "One fixed";
  after.clips[0].caption = "new caption";
  after.clips[0].hashtags = ["a", "shorts"];
  after.clips[0].settings.quality = "high";
  after.clips.pop();
  const diff = diffPlans(before, after);
  assert.equal(diff.kinds[0], "clipfarm-project");
  assert.ok(diff.lines.includes("cut 1: 00:00.0-00:15.0 -> 00:00.0-00:12.4"), diff.lines.join("\n"));
  assert.ok(diff.lines.includes("cut 1 title: \"One\" -> \"One fixed\""), diff.lines.join("\n"));
  assert.ok(diff.lines.includes("cut 1 caption: \"cap one\" -> \"new caption\""), diff.lines.join("\n"));
  assert.ok(diff.lines.some((line) => line.startsWith("cut 1 hashtags:")), diff.lines.join("\n"));
  assert.ok(diff.lines.includes("cut 1 settings quality: \"balanced\" -> \"high\""), diff.lines.join("\n"));
  assert.ok(diff.lines.includes("cut 2 removed"), diff.lines.join("\n"));
  assert.deepEqual(formatPlanLines(after), [
    "cut 1: 00:00.0-00:12.4 \"One fixed\"",
  ]);
});

test("time formatting rounds tenths and carries into minutes", () => {
  assert.equal(formatCutTime(12.4), "00:12.4");
  assert.equal(formatCutTime(16.9), "00:16.9");
  assert.equal(formatCutTime(59.96), "01:00.0");
  assert.equal(formatCutTime(0), "00:00.0");
  assert.equal(formatCutRange(12.4, 18), "00:12.4-00:18.0");
  assert.equal(formatCutRange(null, 5), "?-00:05.0");
});

test("property: bounded undo/redo restores the exact previous plan", () => {
  const limit = 5;
  let seed = 1765840000000;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const makePlan = (round) => {
    const count = 1 + Math.floor(rand() * 6);
    const clips = [];
    for (let index = 0; index < count; index += 1) {
      const start = Math.round(rand() * 1000) / 10;
      clips.push({
        id: `c${index}`,
        start,
        end: start + 1 + Math.round(rand() * 100) / 10,
        title: `title ${round}-${index}`,
        caption: `caption ${round}-${index}`,
        hashtags: [`h${round}`],
        settings: { quality: rand() > 0.5 ? "high" : "balanced" },
        exports: [`exp-${round}.mp4`],
        qa: { round },
      });
    }
    return { name: "Property", updated_at: `t-${round}`, clips };
  };
  for (let run = 0; run < 30; run += 1) {
    let plan = makePlan(0);
    const history = createEdlHistory({ limit, initial: plan });
    const snapshots = [JSON.parse(JSON.stringify(plan))];
    let commits = 0;
    for (let round = 1; round <= 12; round += 1) {
      if (round % 4 === 0) {
        // Volatile-only rewrite: no plan change, so no history step.
        const volatile = JSON.parse(JSON.stringify(history.current()));
        volatile.updated_at = `volatile-${run}-${round}`;
        volatile.clips[0].exports = [`volatile-${round}.mp4`];
        const out = history.commit("metadata", volatile);
        assert.equal(out.changed, false, `run ${run}: volatile-only edit is a no-op`);
        continue;
      }
      plan = makePlan(round);
      const before = history.current();
      const out = history.commit(`step-${round}`, plan);
      if (out.changed) {
        snapshots.push(JSON.parse(JSON.stringify(plan)));
        commits += 1;
        assert.deepEqual(out.diffLines, diffPlans(before, plan).lines);
      }
      assert.ok(history.depth().undo <= limit, `run ${run}: undo depth ${history.depth().undo} exceeds ${limit}`);
      assert.equal(history.depth().redo, 0, "a new edit clears redo");
    }
    const kept = Math.min(commits, limit);
    assert.equal(history.depth().undo, kept, `run ${run}: kept ${kept} of ${commits} steps`);
    const expected = snapshots.slice(-(limit + 1));
    for (let step = 0; step < kept; step += 1) {
      const undone = history.undo();
      assert.equal(undone.ok, true);
      assert.deepEqual(undone.plan, expected[expected.length - 2 - step], `run ${run}: undo step ${step} restores exactly`);
      assert.ok(history.depth().redo <= limit);
    }
    assert.equal(history.undo().ok, false, "bounded history stops at the limit");
    assert.deepEqual(history.current(), expected[0], "oldest kept plan is the floor");
    for (let step = 0; step < kept; step += 1) {
      const redone = history.redo();
      assert.equal(redone.ok, true);
      assert.deepEqual(redone.plan, expected[expected.length - kept + step], `run ${run}: redo step ${step} restores exactly`);
    }
    assert.equal(history.redo().ok, false);
    assert.deepEqual(history.current(), snapshots[snapshots.length - 1]);
  }
});

test("history edit helper, labels, state persistence and mutation safety", () => {
  const initial = editPlan({ shots: [{ startS: 0, endS: 10 }, { startS: 10, endS: 20 }] });
  const history = createEdlHistory({ limit: 3, initial });
  const edited = history.edit("tighten cut 2", (plan) => {
    plan.shots[1].endS = 18.5;
  });
  assert.equal(edited.changed, true);
  assert.equal(edited.label, "tighten cut 2");
  assert.ok(edited.diffLines.includes("cut 2: 00:10.0-00:20.0 -> 00:10.0-00:18.5"));
  assert.equal(history.depth().undo, 1);
  assert.equal(history.undoLabel(), "tighten cut 2");
  // Mutating the returned plan must not corrupt the stored snapshot.
  const current = history.current();
  current.shots[0].endS = 999;
  assert.equal(history.current().shots[0].endS, 10);
  const saved = history.state();
  const loaded = createEdlHistory({ limit: 3, state: saved });
  assert.deepEqual(loaded.current(), history.current());
  assert.equal(loaded.depth().undo, 1);
  assert.equal(loaded.undoLabel(), "tighten cut 2");
  const undone = loaded.undo();
  assert.deepEqual(undone.plan, initial);
  assert.equal(loaded.canRedo(), true);
  assert.equal(loaded.redoLabel(), "tighten cut 2");
  // A new edit after undo clears redo.
  loaded.edit("other", (plan) => { plan.shots.push({ startS: 30, endS: 35 }); });
  assert.equal(loaded.canRedo(), false);
  assert.equal(loaded.depth().undo, 1);
  // No-op edit (same normalized plan) adds nothing.
  const before = loaded.depth().undo;
  const noop = loaded.edit("noop", (plan) => { plan.audio = plan.audio || {}; plan.notes = ["same"]; });
  assert.equal(noop.changed, true);
  const again = loaded.edit("noop again", (plan) => { plan.notes = ["same"]; });
  assert.equal(again.changed, false);
  assert.deepEqual(again.diffLines, ["no changes"]);
  assert.equal(loaded.depth().undo, before + 1);
});

test("the child-process pipeline captures ingest and refine plans, persists history, and CLI undo/redo restores the project JSON", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-video-edl-"));
  const fixture = join(dir, "fake-clipfarm.mjs");
  const ingestPlan = {
    id: "proj-1", name: "Interview",
    clips: [
      { id: "c1", start: 0, end: 15, title: "One", caption: "cap one", hashtags: ["a"], settings: { quality: "balanced" } },
      { id: "c2", start: 15, end: 30, title: "Two", caption: "cap two", hashtags: ["b"], settings: { quality: "balanced" } },
    ],
  };
  const refinedPlan = JSON.parse(JSON.stringify(ingestPlan));
  refinedPlan.clips[0].end = 12.4;
  refinedPlan.clips[0].title = "One fixed";
  refinedPlan.clips.pop();
  refinedPlan.updated_at = "2026-12-17T00:00:00Z";
  writeFileSync(fixture, [
    "import { mkdirSync, readFileSync, writeFileSync } from \"node:fs\";",
    "import { join } from \"node:path\";",
    `const INGEST = ${JSON.stringify(ingestPlan)};`,
    `const REFINED = ${JSON.stringify(refinedPlan)};`,
    "const args = process.argv.slice(2);",
    "const projectFile = join(process.env.CLIPFARM_HOME, \"projects\", \"proj-1.json\");",
    "if (args[0] === \"ingest\") { mkdirSync(join(process.env.CLIPFARM_HOME, \"projects\"), { recursive: true }); writeFileSync(projectFile, JSON.stringify(INGEST)); console.log(JSON.stringify([{ id: \"proj-1\", clips: 2 }])); process.exit(0); }",
    "if (args[0] === \"refine\") { writeFileSync(projectFile, JSON.stringify(REFINED)); console.log(\"refined\"); process.exit(0); }",
    "if (args[0] === \"export\") { const at = args.indexOf(\"--out\"); writeFileSync(args[at + 1], \"video-bytes\"); console.log(\"exported\"); process.exit(0); }",
    "process.exit(0);",
  ].join("\n"));
  const wrapper = join(dir, "fake-clipfarm");
  writeFileSync(wrapper, `#!/bin/sh\nexec "${process.execPath}" "${fixture}" "$@"\n`);
  chmodSync(wrapper, 0o755);
  const home = join(dir, "video-home");
  const clipfarmHome = join(dir, "clipfarm-home");
  const env = { ...process.env, AVANTE_VIDEO_HOME: home, CLIPFARM_HOME: clipfarmHome, CLIPFARM_BIN: wrapper, CLIPFARM_FFMPEG: wrapper };
  try {
    const host = createVideoHost({ home, clipfarm: [process.execPath, fixture], ffmpeg: [process.execPath, fixture], clipfarmHome });
    const result = await desktopVideoLine({ line: "/edit /tmp/interview.mp4 tighten it", queue: host.queue });
    assert.equal(result.ok, true, result.job?.error);
    assert.ok(result.plan, "job carries its plan summary");
    assert.ok(result.plan.diffLines.includes("cut 1: 00:00.0-00:15.0 -> 00:00.0-00:12.4"), result.plan.diffLines.join("\n"));
    assert.ok(result.plan.diffLines.includes("cut 2 removed"), result.plan.diffLines.join("\n"));
    assert.ok(result.plan.diffLines.includes("cut 1 title: \"One\" -> \"One fixed\""), result.plan.diffLines.join("\n"));
    assert.match(result.planLine, /plan: \d+ changes · undo: refine \(1 step\) · redo: none/);
    assert.match(videoJobLine(result.job), /plan: \d+ changes/);
    assert.match(videoJobLine(result.job), /first cut: /);
    assert.equal(videoPlanLine(result.job), result.planLine);
    assert.ok(existsSync(host.paths.plan), "plan-history.json is written beside jobs.json");
    const saved = JSON.parse(readFileSync(host.paths.plan, "utf8"));
    assert.equal(saved.undo.length, 1);
    assert.equal(saved.undo[0].label, "refine");
    assert.deepEqual(saved.undo[0].plan, ingestPlan);
    assert.deepEqual(saved.present, refinedPlan);

    // A fresh CLI process reads the persisted history, shows the current plan and diff.
    const runCli = (args) => spawnSync(process.execPath, ["scripts/ava-video.mjs", ...args], { cwd: ROOT, encoding: "utf8", env });
    const show = runCli(["plan", "show"]);
    assert.equal(show.status, 0, show.stderr);
    assert.match(show.stdout, /cut 1: 00:00.0-00:12.4 "One fixed"/);
    assert.match(show.stdout, /undo: refine \(1 step\)/);
    const diff = runCli(["plan", "diff"]);
    assert.equal(diff.status, 0, diff.stderr);
    assert.match(diff.stdout, /cut 1: 00:00\.0-00:15\.0 -> 00:00\.0-00:12\.4/);
    assert.match(diff.stdout, /cut 2 removed/);
    assert.match(diff.stdout, /plan diff: \d+ added · 1 removed · \d+ changed/);

    const status = runCli(["status"]);
    assert.equal(status.status, 0, status.stderr);
    assert.match(status.stdout, /plan: \d+ changes · undo: refine \(1 step\)/);

    const undo = runCli(["plan", "undo"]);
    assert.equal(undo.status, 0, undo.stderr);
    assert.match(undo.stdout, /undo refine: /);
    const projectFile = join(clipfarmHome, "projects", "proj-1.json");
    assert.deepEqual(JSON.parse(readFileSync(projectFile, "utf8")), ingestPlan, "undo restored the previous plan JSON exactly");
    const afterUndo = runCli(["plan", "undo"]);
    assert.equal(afterUndo.status, 2, "nothing older than ingest to undo");
    assert.match(afterUndo.stdout, /nothing to undo/);

    const redo = runCli(["plan", "redo"]);
    assert.equal(redo.status, 0, redo.stderr);
    assert.match(redo.stdout, /redo refine: /);
    assert.deepEqual(JSON.parse(readFileSync(projectFile, "utf8")), refinedPlan, "redo restored the refined plan JSON exactly");

    // Saved-file diff against current works too.
    const savedFile = join(dir, "older-plan.json");
    writeFileSync(savedFile, JSON.stringify(ingestPlan));
    const fileDiff = runCli(["plan", "diff", savedFile]);
    assert.equal(fileDiff.status, 0, fileDiff.stderr);
    assert.match(fileDiff.stdout, /cut 2 removed/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Desktop pipeline panel and preview show plan diff lines and undo state", () => {
  const job = {
    id: "vid-1",
    kind: "edit",
    status: "done",
    metrics: { firstCutMs: 5200, firstCutKind: "cut", renderMs: 4000, outputSeconds: 30, renderMsPerMinute: 8000 },
    plan: {
      label: "refine",
      changed: 2,
      diffLines: ["cut 3: 00:12.4-00:18.0 -> 00:12.4-00:16.9", "cut 4 removed"],
      changes: [{ line: "cut 3: 00:12.4-00:18.0 -> 00:12.4-00:16.9" }, { line: "cut 4 removed" }],
      undoDepth: 1,
      redoDepth: 0,
      undoLabel: "refine",
      redoLabel: "",
    },
  };
  const view = desktopView({ videoJobs: [job] });
  assert.equal(view.pipeline.title, "Clip pipeline");
  assert.match(view.pipeline.rows[0].line, /plan: 2 changes · undo: refine \(1 step\) · redo: none/);
  assert.match(view.pipeline.rows[0].line, /first cut: 5\.20 s/);
  assert.deepEqual(view.pipeline.rows[0].diffLines, job.plan.diffLines);
  assert.equal(view.pipeline.rows[0].undoDepth, 1);
  assert.equal(view.pipeline.rows[0].undoLabel, "refine");
  assert.deepEqual(view.pipeline.diffLines, job.plan.diffLines);
  assert.match(view.pipeline.line, /vid-1 · .*plan: 2 changes/);
  const html = readFileSync(join(ROOT, "examples/ava-desktop/index.html"), "utf8");
  const example = readFileSync(join(ROOT, "examples/ava-desktop/ava-desktop.js"), "utf8");
  assert.match(html, /id="pipeline-diff"/);
  assert.match(example, /cut 3: 00:12\.4-00:18\.0 -> 00:12\.4-00:16\.9/);
  assert.match(example, /cut 4 removed/);
  assert.match(example, /pipeline-diff/);
});

test("normalizePlan rejects non-object input", () => {
  assert.throws(() => normalizePlan(null), /plan must be a JSON object/);
  assert.throws(() => normalizePlan([]), /plan must be a JSON object/);
  assert.throws(() => createEdlHistory().commit("bad", null), /plan must be a JSON object/);
});

/* R-637: tenth-second labels are presentation, not the EDL diff's numeric
   equality. Keep those labels for ordinary changes, expose precise collisions. */
const r637Graphs = [
  ["SDK", await import("../packages/avante-engine-sdk/src/edl.js")],
  ["embedded", await import("../packages/avante-embedded/src/edl.js")],
];
const r637Shapes = [["shots", "startS", "endS"], ["clips", "start", "end"], ["cuts", "sourceIn", "sourceOut"]];
const r637Ranges = [
  [12.41, 18.01, 12.44, 18.01],
  [12.41, 18.01, 12.41, 18.04],
  [12.41, 18.01, 12.44, 18.04],
  [59.951, 61.001, 59.999, 61.001],
  [2.001, 4.001, 2.002, 4.002],
  [1, 3, 1 + Number.EPSILON, 3],
  [0.5, 2, 0.5, 2 + 2 * Number.EPSILON],
  [0, 1, Number.MIN_VALUE, 1],
];
const r637Clone = (plan) => JSON.parse(JSON.stringify(plan));
const r637Label = (start, end) => String(start) + "s-" + String(end) + "s";

function r637Plan(list, a, b, start, end) {
  return {
    source: { path: "fixture.mp4", durationS: 120 },
    media: { duration: 120 },
    metadata: { tag: "keep" },
    [list]: [
      { id: "c1", [a]: start, [b]: end, title: "One", settings: { quality: "balanced" } },
      { id: "c2", [a]: 70, [b]: 74, title: "Keep" },
    ],
  };
}

function r637RangeRecord(kind, before, after) {
  return { kind, action: "changed", index: 1, field: "range", before, after, line: kind + " 1: " + before + " -> " + after };
}

function r637CheckDiff(graph, before, after, record) {
  assert.notEqual(record.before, record.after);
  const diff = graph.diffPlans(before, after);
  assert.deepEqual(diff.lines, [record.line]);
  assert.deepEqual(diff.changes, [record]);
  assert.equal(diff.changed, 1);
  assert.equal(diff.added, 0);
  assert.equal(diff.removed, 0);
  assert.equal(diff.hasChanges, true);
  assert.equal(diff.summary, "0 added · 0 removed · 1 changed");
}

function r637CheckHistory(graph, before, after, record) {
  const h = graph.createEdlHistory({ initial: before, sourceDuration: 120 });
  const commit = h.commit("fine trim", after);
  assert.equal(commit.changed, true);
  assert.deepEqual(commit.diffLines, [record.line]);
  assert.deepEqual(commit.changes, [record]);
  assert.equal(commit.summary, "0 added · 0 removed · 1 changed");
  assert.deepEqual(h.state(), { present: after, undo: [{ label: "fine trim", plan: before }], redo: [] });
  const same = h.commit("same", r637Clone(after));
  assert.equal(same.changed, false);
  assert.deepEqual(same.diffLines, ["no changes"]);
  assert.equal(h.depth().undo, 1);

  const reverse = r637RangeRecord(record.kind, record.after, record.before);
  const undo = h.undo();
  assert.equal(undo.ok, true);
  assert.deepEqual(undo.diffLines, [reverse.line]);
  assert.deepEqual(undo.changes, [reverse]);
  assert.deepEqual(h.state(), { present: before, undo: [], redo: [{ label: "fine trim", plan: after }] });
  const redo = h.redo();
  assert.equal(redo.ok, true);
  assert.deepEqual(redo.diffLines, [record.line]);
  assert.deepEqual(redo.changes, [record]);
  assert.deepEqual(h.state(), { present: after, undo: [{ label: "fine trim", plan: before }], redo: [] });
}

function r637Cases(shapes, run) {
  const failed = [];
  let checked = 0;
  for (const [list, a, b] of shapes) {
    for (const range of r637Ranges) {
      checked++;
      try {
        run(list, a, b, range);
      } catch (error) {
        failed.push({ list, range, message: error.message });
      }
    }
  }
  assert.equal(checked, shapes.length * r637Ranges.length);
  assert.equal(failed.length, 0, JSON.stringify(failed.slice(0, 3)));
}

for (const [name, graph] of r637Graphs) {
  test("R-637 " + name + ": precise equal-rounded cut diffs retain exact history, including adjacent finite values", () => {
    r637Cases(r637Shapes, (list, a, b, [start, end, nextStart, nextEnd]) => {
      const before = r637Plan(list, a, b, start, end);
      const original = r637Clone(before);
      const after = graph.updateCutRange(before, 1, { start: nextStart, end: nextEnd });
      const saved = r637Clone(after);
      assert.equal(graph.validatePlan(before, { sourceDuration: 120 }).ok, true);
      assert.equal(graph.validatePlan(after, { sourceDuration: 120 }).ok, true);
      assert.equal(graph.normalizePlan(before).cuts[0].range, graph.normalizePlan(after).cuts[0].range);
      assert.deepEqual([after[list][0][a], after[list][0][b]], [nextStart, nextEnd]);
      const record = r637RangeRecord("cut", r637Label(start, end), r637Label(nextStart, nextEnd));
      r637CheckDiff(graph, before, after, record);
      r637CheckHistory(graph, before, after, record);
      assert.deepEqual(before, original);
      assert.deepEqual(after, saved);
      assert.deepEqual(after[list][1], original[list][1]);
    });
  });

  test("R-637 " + name + ": precise equal-rounded card ranges coexist with text diffs and undo/redo", () => {
    r637Cases(r637Shapes.filter(([list]) => list !== "clips"), (list, a, b, [start, end, nextStart, nextEnd]) => {
      const before = r637Plan(list, a, b, 0, 65);
      before.captions = { burnIn: false, cards: [{ startS: start, endS: end, text: "Hello", speaker: "A" }, { startS: 70, endS: 71, text: "Keep" }] };
      const original = r637Clone(before);
      const after = r637Clone(before);
      after.captions.cards[0].startS = nextStart;
      after.captions.cards[0].endS = nextEnd;
      const saved = r637Clone(after);
      assert.equal(graph.normalizePlan(before).captions.cards[0].range, graph.normalizePlan(after).captions.cards[0].range);
      const record = r637RangeRecord("caption", r637Label(start, end), r637Label(nextStart, nextEnd));
      r637CheckDiff(graph, before, after, record);
      r637CheckHistory(graph, before, after, record);

      const mixed = r637Clone(after);
      mixed.captions.cards[0].text = "Edited";
      const diff = graph.diffPlans(before, mixed);
      const textRecord = { kind: "caption", action: "changed", index: 1, field: "text", before: "Hello", after: "Edited", line: 'caption 1 text: "Hello" -> "Edited"' };
      assert.deepEqual(diff.changes, [record, textRecord]);
      assert.deepEqual(diff.lines, [record.line, textRecord.line]);
      assert.equal(diff.changed, 2);
      assert.equal(diff.summary, "0 added · 0 removed · 2 changed");
      assert.deepEqual(before, original);
      assert.deepEqual(after, saved);
      assert.deepEqual(after.captions.cards[1], original.captions.cards[1]);
    });
  });

  test("R-637 " + name + ": ordinary labels, no-op/alias fingerprints and invalid range behavior remain exact", () => {
    assert.equal(graph.formatCutTime(12.44), "00:12.4");
    assert.equal(graph.formatCutRange(12.41, 18.04), "00:12.4-00:18.0");
    for (const [list, a, b] of r637Shapes) {
      const before = r637Plan(list, a, b, 12.41, 18.04);
      const ordinary = graph.updateCutRange(before, 1, { end: 16.9 });
      r637CheckDiff(graph, before, ordinary, r637RangeRecord("cut", "00:12.4-00:18.0", "00:12.4-00:16.9"));
      const equivalent = r637Clone(before);
      delete equivalent[list][0][a]; delete equivalent[list][0][b];
      equivalent[list][0].sourceIn = "12.410";
      equivalent[list][0].sourceOut = "18.040";
      assert.deepEqual(graph.diffPlans(before, equivalent).lines, ["no changes"]);
      const history = graph.createEdlHistory({ initial: before });
      assert.equal(history.commit("normalized equivalent", equivalent).changed, false);
      assert.equal(history.depth().undo, 0);
      assert.deepEqual(history.current(), before);
      const invalidPairs = [
        [-1, 18.04, -2, 18.01],
        [12.44, 12.41, 12.43, 12.41],
        [12.44, 12.44, 12.43, 12.43],
        [null, 18.04, null, 18.01],
        ["bad", 18.04, "unknown", 18.01],
      ];
      for (const [x, y, u, v] of invalidPairs) {
        const prior = r637Plan(list, a, b, x, y);
        const next = r637Clone(prior);
        next[list][0][a] = u; next[list][0][b] = v;
        const priorRange = graph.normalizePlan(prior).cuts[0].range, nextRange = graph.normalizePlan(next).cuts[0].range;
        assert.equal(priorRange, nextRange);
        assert.deepEqual(graph.diffPlans(prior, next).lines, ["no changes"]);
      }
    }
    for (const [list, a, b] of r637Shapes.filter(([list]) => list !== "clips")) {
      const before = r637Plan(list, a, b, 0, 65);
      before.captions = { burnIn: false, cards: [{ startS: 12.41, endS: 18.04, words: [{ text: "Hello", startS: 12.41, endS: 18.04 }] }] };
      const next = r637Clone(before); next.captions.cards[0].endS = 16.9;
      r637CheckDiff(graph, before, next, r637RangeRecord("caption", "00:12.4-00:18.0", "00:12.4-00:16.9"));
      const onlyWord = r637Clone(before); onlyWord.captions.cards[0].words[0].startS = 12.44;
      assert.deepEqual(graph.diffPlans(before, onlyWord).lines, ["no changes"]);
      const unknown = r637Clone(before); unknown.captions.cards[0].startS = null;
      const unknownNext = r637Clone(unknown); unknownNext.captions.cards[0].endS = 18.01;
      assert.deepEqual(graph.diffPlans(unknown, unknownNext).lines, ["no changes"]);
    }
  });
}
