/* R-674. The three gaps independent review found in the exact editor (R-667):
   drafts that still launched media tools, undelivered edits that became the
   basis of the next one, and refusals read as requests. The media tools here
   are inert and counted; real renders are in test-video-cuts-native.mjs. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createVideoQueue, handleVideoRequest, parseVideoRequest } from "../packages/avante-engine-sdk/src/video-edit.js";
import * as embedded from "../packages/avante-embedded/src/video-edit.js";
import { readVideoDirection } from "../packages/avante-engine-sdk/src/video-direction.js";
import { buildCutPlan, checkCutPlan, cutPlanRenders, prepareArgs, reviseCutPlan } from "../packages/avante-engine-sdk/src/video-cut-plan.js";
import { createEditStore } from "./lib/video-cut-runner.mjs";
import { createDelivery } from "./lib/video-delivery.mjs";
import { closeInterrupted } from "./lib/video-worker.mjs";
import { createVideoHost, loadJobs } from "./ava-video.mjs";

const root = realpathSync(mkdtempSync(join(tmpdir(), "video-corrections-")));
test.after(() => rmSync(root, { recursive: true, force: true }));
const source = { path: "/video.mp4", name: "video.mp4", sha256: "a".repeat(64), size: 1, duration: 75, width: 1920, height: 1080, fps: 30, hasAudio: true };
const planFor = (text) => buildCutPlan({ direction: readVideoDirection(text), source });
const both = [["sdk", parseVideoRequest], ["embedded", embedded.parseVideoRequest]];
const ask = (parse, text) => parse({ text, attachments: ["C:/footage/a.mp4"] });

/* ---------- A. strict drafts ---------- */

const STRICT = [
  "Cut 00:18 to 00:42, do not process yet.", "Make a launch teaser, do not process yet.", "Remove dead air, do not process yet.",
  "Cut 00:18 to 00:42 but don't start yet", "Cut 00:18 to 00:42, hold off for now", "Cut 00:18 to 00:42, no processing",
  "Cut 00:18 to 00:42, don’t run anything yet", "Show me the plan first for 00:18 to 00:42 and do not analyse the video yet", "Make three clips, do not process yet",
];

test("a strict draft never reaches a planner, a tool or a queue, and says what is unchecked", async () => {
  for (const [name, handle] of [["sdk", handleVideoRequest], ["embedded", embedded.handleVideoRequest]]) for (const text of STRICT) {
    let looked = 0;
    const queue = { enqueue() { throw new Error("queued"); } };
    const result = await handle({ text, attachments: ["C:/footage/a.mp4"] }, { queue, propose: async () => { looked += 1; return { plan: {}, lines: [] }; } });
    assert.equal(result.kind, "draft", `${name}: ${text}`);
    assert.equal(result.strict, true, text);
    assert.equal(looked, 0, `${name} looked at the footage for: ${text}`);
    assert.ok(result.outline.lines.length > 0 && result.outline.unchecked.length > 0, text);
  }
});

test("the host itself refuses to look for a strict draft, and writes nothing", async () => {
  const home = join(root, "strict"), footage = join(root, "a.mp4");
  writeFileSync(footage, "not really a video");
  // A tool that cannot exist: any attempt to launch it would be reported.
  const host = createVideoHost({ home, clipfarm: join(root, "none"), ffmpeg: join(root, "none"), ffprobe: join(root, "none") });
  for (const text of STRICT) {
    const result = await handleVideoRequest({ text, attachments: [footage] }, { queue: host.queue, propose: host.propose });
    assert.equal(result.proposalNote, undefined, text);
    await assert.rejects(host.propose(result.request), /without looking/, text);
  }
  assert.equal(existsSync(home), false);
});

test("a strict outline keeps the exact words and never invents a source fact", async () => {
  const { outline } = await handleVideoRequest({ text: "Cut 00:18 to 00:42, square, clean the audio, do not process yet.", attachments: ["C:/footage/a.mp4"] }, {});
  assert.match(outline.lines.join("\n"), /00:18\.0.*00:42\.0/);
  assert.match(outline.lines.join("\n"), /1:1/);
  assert.match(outline.unchecked.join("\n"), /length/);
  const backwards = await handleVideoRequest({ text: "Cut 00:42 to 00:18, do not process yet.", attachments: ["C:/footage/a.mp4"] }, {});
  assert.match(backwards.outline.lines.join("\n"), /ends before it starts/);
});

test("wording that asks to see the plan may still look at the footage", async () => {
  for (const text of ["Cut 00:18 to 00:42; show the plan before exporting", "Remove dead air, plan only", "Cut 00:18 to 00:42, do not render", "Make a teaser, read-only"]) {
    let looked = 0;
    const result = await handleVideoRequest({ text, attachments: ["C:/footage/a.mp4"] }, { propose: async () => { looked += 1; return { plan: {}, lines: [] }; } });
    assert.equal(result.kind, "draft", text);
    assert.equal(looked, 1, text);
  }
  assert.notEqual(parseVideoRequest({ text: "Cut 00:18 to 00:42 and start on the beat", attachments: ["C:/footage/a.mp4"] }).draft, true);
});

/* ---------- C. refusals ---------- */

test("a refused shape is not made", () => {
  for (const [text, outputs] of [
    ["Cut 00:18 to 00:42. Landscape only. Do not make a vertical copy.", ["16:9"]], ["Cut 00:18 to 00:42, horizontal instead of vertical", ["16:9"]],
    ["Cut 00:18 to 00:42, not vertical, make it square", ["1:1"]], ["Cut 00:18 to 00:42. No square version, just vertical", ["9:16"]],
    ["Cut 00:18 to 00:42. Don’t crop it to portrait", ["16:9"]],
    // Positive controls.
    ["Cut 00:18 to 00:42 in vertical and landscape", ["9:16", "16:9"]], ["Cut 00:18 to 00:42, not only vertical but also square", ["9:16", "1:1"]], ["Cut 00:18 to 00:42 without captions in vertical", ["9:16"]],
  ]) {
    const plan = planFor(text), renders = cutPlanRenders(plan);
    assert.deepEqual(plan.outputs, outputs, text);
    assert.deepEqual([plan.cuts[0].start, plan.cuts[0].end], [18, 42], text);
    assert.deepEqual(renders.map(({ aspect, frames }) => [aspect, frames]), outputs.map((aspect) => [aspect, 720]), text);
  }
});

test("declined captions need no transcript", () => {
  for (const text of ["Don't add captions.", "Don’t add any captions", "No captions", "Captions aren't needed", "I don't want subtitles", "Never add music or captions", "Without the captions please", "Vertical, no captions, clean audio"]) {
    const plan = planFor(`Cut 00:18 to 00:42. ${text}`);
    assert.equal(readVideoDirection(text).captions, false, text);
    assert.deepEqual(cutPlanRenders(plan)[0].lines, [], text);
  }
  for (const text of ["add captions", "Don't forget the captions", "no music but add captions", "Do not lose any words and add captions", "without music, with captions"]) assert.equal(readVideoDirection(text).captions, true, text);
  assert.throws(() => planFor("Cut 00:18 to 00:42 and add captions"), /captions need the words/);
});

test("a refused clean-up adds no filter, and a wanted one still does", () => {
  const filters = (text) => prepareArgs({ ...cutPlanRenders(planFor(`Cut 00:18 to 00:42. ${text}`))[0] }, { input: "in", output: "out" }).join(" ");
  for (const text of ["Keep the original audio, no noise reduction.", "Do not clean up the audio.", "Leave the audio unchanged", "Don't remove the background noise", "Without any denoise", "Don't normalize the loudness"]) {
    assert.equal(readVideoDirection(text).audioCleanup, false, text);
    assert.doesNotMatch(filters(text), /afftdn|highpass/, text);
  }
  for (const text of ["Clean up the audio", "clean the sound", "remove the noise", "no background noise please", "reduce the hiss"]) assert.match(filters(text), /afftdn/, text);
  assert.match(readVideoDirection("Don't normalize the loudness").unsupported.join(), /loudness/, "levelling still happens, so the answer has to say so");
});

test("other refusals are not read as requests either", () => {
  assert.equal(readVideoDirection("Cut 00:18 to 00:42 but don't remove the pauses").tighten, false);
  assert.equal(readVideoDirection("Remove dead air").tighten, true);
  assert.equal(readVideoDirection("Cut 00:18 to 00:42, this is not a teaser").teaser, null);
});

test("a contradiction asks one question and queues nothing", async () => {
  for (const [name, parse] of both) for (const [text, question] of [
    ["Cut 00:18 to 00:42, add captions but no captions", /captions/], ["Cut 00:18 to 00:42 in vertical. Do not make a vertical copy.", /9:16/],
    ["Cut 00:18 to 00:42, clean up the audio, do not clean up the audio", /sound/], ["Cut the best clip, add captions, no captions", /captions/], ["Make it square and don't cut 00:18 to 00:42", /00:18/],
  ]) {
    const request = ask(parse, text);
    assert.match(request?.clarify ?? "", question, `${name}: ${text}`);
    assert.equal(request.clarify.match(/\?/g).length, 1, text);
    const result = await handleVideoRequest({ text, attachments: ["C:/footage/a.mp4"] }, { queue: { enqueue() { throw new Error("queued"); } } });
    assert.equal(result.ok, false);
    assert.equal(result.line, request.clarify);
  }
});

test("the highlight path honours the same refusals", () => {
  for (const [name, parse] of both) {
    const args = (text) => ask(parse, `/edit ${text}`).args;
    assert.equal(args("best moment, don't add captions").captions, false, name);
    assert.equal(args("best moment, don't add captions").captionsOff, true, name);
    assert.equal(args("best moment, vertical, not landscape").aspect, "9:16", name);
    assert.equal(args("best moment, do not clean up the audio").audioCleanup, false, name);
    assert.equal(args("best moment, landscape with captions, clean audio").aspect, "16:9", name);
    assert.equal(args("best moment, landscape with captions, clean audio").captions, true, name);
  }
});

test("refusing something an earlier version had takes it away", () => {
  const first = planFor("Cut 00:18 to 00:42 in vertical and landscape and clean up the audio");
  const next = reviseCutPlan(first, readVideoDirection("make another version of the previous edit without the vertical one and don't clean the audio"));
  assert.deepEqual(next.plan.outputs, ["16:9"]);
  assert.equal(next.plan.audio.cleanup, false);
  assert.throws(() => reviseCutPlan(next.plan, readVideoDirection("export the previous edit, not landscape")), /which shape/);
});

test("Clipfarm's own wording rules never see a refusal they would misread", async () => {
  const { planVideoJob } = await import("../packages/avante-engine-sdk/src/video-edit.js");
  const refine = (text) => planVideoJob(ask(parseVideoRequest, `/edit ${text}`)).steps.find((step) => step.stage === "refine")?.argv.at(-1) ?? "";
  assert.doesNotMatch(refine("best moment, don't add captions"), /add caption/);
  assert.match(refine("best moment, don't add captions"), /captions off/);
  assert.doesNotMatch(refine("best moment, vertical, not landscape"), /landscape/);
  assert.match(refine("best moment, vertical, not landscape"), /vertical/);
  assert.equal(refine("best moment, no captions"), "best moment, no captions", "wording it already understands is unchanged");
});

test("ordinary wording near a refusal keeps its meaning", () => {
  for (const [text, aspects, captions, cleanup] of [
    ["No captions and vertical", ["9:16"], false, false], ["no captions and clean the audio", [], false, true], ["Don't add music and clean up the audio", [], null, true],
    ["Remove the intro and add captions", [], true, false], ["Don't make the captions too big", [], true, false], ["don't let the captions cover faces", [], true, false],
    ["Do not crop my face, vertical please", ["9:16"], null, false], ["Don't cut mid-sentence in this vertical video", ["9:16"], null, false],
    ["I do not want a square one, I want landscape", ["16:9"], null, false], ["no black bars, vertical", ["9:16"], null, false],
    ["Please don't add any subtitles or music, keep it wide", ["16:9"], false, false], ["don't add captions to the vertical version", ["9:16"], false, false],
    ["Don't make it vertical or square, landscape instead", ["16:9"], null, false], ["no more than 30 seconds, vertical", ["9:16"], null, false],
  ]) {
    const read = readVideoDirection(`Cut 00:18 to 00:42. ${text}`);
    assert.deepEqual([read.aspects, read.captions, read.audioCleanup, read.clarify], [aspects, captions, cleanup, ""], text);
  }
  for (const text of ["and don't start on the logo", "don't open with the intro", "do not run over 30 seconds", "don't touch the audio", "hold on the last frame", "never start with silence"]) {
    assert.notEqual(parseVideoRequest({ text: `Cut 00:18 to 00:42, ${text}`, attachments: ["C:/footage/a.mp4"] }).draft, true, text);
  }
});

/* ---------- B. delivered or it did not happen ---------- */

const words = { captions: null };
/** The real queue, edit store and delivery around a renderer that only writes a file. */
function desk(name, { copyOutput = null, finish = null } = {}) {
  const home = join(root, name), edits = createEditStore(join(home, "edits.json"));
  const delivery = createDelivery(join(home, "out"), copyOutput ? { copy: copyOutput } : {});
  let queue;
  const save = () => { mkdirSync(home, { recursive: true }); writeFileSync(join(home, "jobs.json"), JSON.stringify({ jobs: queue.list() })); };
  let turn = 0;
  queue = createVideoQueue({
    jobs: loadJobs(join(home, "jobs.json")), onChange: save, deliveryId: () => `${name}-${turn += 1}`, onDelivery: save,
    writeOutput: ({ job, output, name: file }) => delivery.write({ id: job.delivery, jobId: job.id, name: file, from: output.tempPath }),
    discardOutput: (_job, entry) => rmSync(entry.path, { force: true }), onFinish: (job) => delivery.settle(job.delivery),
    runner: async (job, ctx) => {
      const edit = job.request.editId ? edits.find(job.request.editId, "local") : null, base = edits.revisionOf(edit);
      const outputs = ["a.mp4", "a.srt"].map((file) => { const tempPath = join(root, `${name}-${job.id}-${file}`); writeFileSync(tempPath, `${file} ${job.request.start}`); return { name: file, tempPath }; });
      const plan = checkCutPlan({ ...planFor("Cut 00:01 to 00:03"), cuts: [{ id: "cut-1", start: job.request.start, end: 3, title: "", focusX: 0.5 }], ...words });
      await finish?.({ job, ctx, queue });
      return { ok: true, outputs, receipt: { files: [] }, commit: ({ delivery: id, outputs: files }) => { const saved = edits.record({ editId: job.request.editId ?? "", base, owner: "local", plan, label: "cut", jobId: job.id, selected: "cut-1", delivery: { id, files } }); return { receipt: { version: saved.version }, note: `${saved.id} version ${saved.version}` }; } };
    },
  });
  return { home, out: join(home, "out"), queue, edits, delivery, go: (request) => queue.run(queue.enqueue({ kind: "edit", source: "x", args: {}, ...request }).id) };
}
const files = (folder) => existsSync(folder) ? readdirSync(folder).sort() : [];

test("a file that cannot be copied leaves no version, and the last delivered one stays current", async () => {
  let full = false, copies = 0;
  const { copyFileSync } = await import("node:fs");
  const host = desk("copy", { copyOutput: (...args) => { copies += 1; if (full && copies % 2 === 0) throw Object.assign(new Error("ENOSPC: no space left on device"), { code: "ENOSPC" }); copyFileSync(...args); } });
  full = true;
  const failed = await host.go({ start: 1 });
  assert.equal(failed.status, "failed");
  assert.match(failed.error, /no space left/);
  assert.deepEqual(failed.outputs ?? [], []);
  assert.equal(host.edits.last("local"), null, "nothing was delivered, so there is no edit to follow up");
  assert.deepEqual(files(host.out), [], "the first of the two files is not left behind either");

  full = false;
  const first = await host.go({ start: 1 });
  assert.equal(first.status, "done");
  assert.equal(first.receipt.version, 1);
  assert.match(first.note, /version 1/);
  const id = host.edits.last("local").id, delivered = host.edits.current(host.edits.last("local"));
  full = true; copies = 0;
  assert.equal((await host.go({ start: 2, editId: id })).status, "failed");
  assert.deepEqual(host.edits.current(host.edits.last("local")), delivered);
  assert.equal(host.edits.last("local").history.undo.length, 0, "no phantom undo step");
  assert.deepEqual(files(host.out), [`${first.id}-a.mp4`, `${first.id}-a.srt`]);

  full = false;
  assert.equal((await host.go({ start: 2, editId: id })).receipt.version, 2);
  assert.equal(host.edits.undo("local").plan.cuts[0].start, 1);
  assert.equal(host.edits.redo("local").plan.cuts[0].start, 2);
});

test("cancelling, and an edit that moved meanwhile, deliver nothing", async () => {
  const stopped = desk("cancel", { finish: ({ job, queue }) => { queue.cancel(job.id); } });
  assert.equal((await stopped.go({ start: 1 })).status, "cancelled");
  assert.equal(stopped.edits.last("local"), null);
  assert.deepEqual(files(stopped.out), []);
  const moved = desk("moved", { finish: ({ job }) => { if (job.request.interrupt) moved.edits.undo("local"); } });
  const first = await moved.go({ start: 1 }), id = moved.edits.last("local").id;
  await moved.go({ start: 2, editId: id });
  const late = await moved.go({ start: 1.5, editId: id, interrupt: true });
  assert.equal(late.status, "failed");
  assert.match(late.error, /changed after this was asked for/);
  assert.equal(moved.edits.current(moved.edits.last("local")).cuts[0].start, 1);
  assert.equal(files(moved.out).length, 4);
  assert.ok(files(moved.out).includes(`${first.id}-a.mp4`));
});

test("a note that cannot be saved stops the delivery before any file appears", async () => {
  const host = desk("journal");
  const queue = createVideoQueue({ runner: async () => ({ ok: true, outputs: [{ name: "a.mp4", tempPath: "x" }], commit() { throw new Error("must not run"); } }), onDelivery() { throw new Error("ENOSPC: disk full"); }, writeOutput() { throw new Error("must not write"); } });
  const job = await queue.run(queue.enqueue({ kind: "edit", source: "x", args: {} }).id);
  assert.equal(job.status, "failed");
  assert.match(job.error, /disk full/);
  assert.deepEqual(files(host.out), []);
});

test("a crash during the hand-over is settled one way or the other", () => {
  const host = desk("crash"), from = join(root, "finished.mp4"), old = join(host.out, "vid-1-a.mp4");
  writeFileSync(from, "same bytes");
  mkdirSync(host.out, { recursive: true });
  // Somebody's earlier file, byte for byte the same, under the name this job wants.
  writeFileSync(old, "same bytes");
  const plan = planFor("Cut 00:01 to 00:03"), running = (delivery) => [{ id: "vid-1", status: "running", delivery, logs: [] }];
  const recover = (jobs) => closeInterrupted(jobs, { home: host.home, delivered: host.edits.delivered, takeBack: (id) => host.delivery.takeBack(id), settle: (id) => host.delivery.settle(id) });

  const path = host.delivery.write({ id: "one", jobId: "vid-1", name: "a.mp4", from });
  assert.notEqual(path, old);
  const lost = recover(running("one"));
  assert.deepEqual(lost.closed, ["vid-1"]);
  assert.equal(lost.jobs[0].status, "failed");
  assert.deepEqual(files(host.out), ["vid-1-a.mp4"], "only this delivery's own file is taken back");
  assert.equal(readFileSync(old, "utf8"), "same bytes");

  const kept = host.delivery.write({ id: "two", jobId: "vid-1", name: "a.mp4", from });
  host.edits.record({ owner: "local", plan, label: "cut", jobId: "vid-1", selected: "cut-1", delivery: { id: "two", files: [{ name: "a.mp4", path: kept }] } });
  const saved = recover(running("two"));
  assert.deepEqual([saved.closed, saved.finished], [[], ["vid-1"]]);
  assert.equal(saved.jobs[0].status, "done");
  assert.equal(saved.jobs[0].output, kept);
  assert.deepEqual(files(host.out), ["vid-1-a (2).mp4", "vid-1-a.mp4"], "delivered files stay and the hidden copies go");
});
