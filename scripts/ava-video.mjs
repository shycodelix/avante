#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-video — the CLI face of Ava's video-editing job path.

   Same parser, same queue, same logs as Telegram, the Desktop OS and the API:
   this file only supplies the real clipfarm/ffmpeg runner, a JSON job store
   under ~/.avante/video and the final output folder.

     node scripts/ava-video.mjs edit <file or url> [instruction]
     node scripts/ava-video.mjs clip <file or url> <what you want>
     node scripts/ava-video.mjs captions <file or url>
     node scripts/ava-video.mjs reframe <file or url>
     node scripts/ava-video.mjs status [job-id]
     node scripts/ava-video.mjs cancel [job-id]
     node scripts/ava-video.mjs --text "edit this video" --attach /path/clip.mp4
     node scripts/ava-video.mjs say "cut 00:18 to 00:42 and add captions" --attach talk.mp4 --attach talk.srt
     node scripts/ava-video.mjs render <plan.json>     (a plan you reviewed)
     node scripts/ava-video.mjs edits [show|undo|redo]
   --------------------------------------------------------------------------- */

import { randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  VideoCancelledError,
  VIDEO_ASK_FOR_FILE,
  cliVideoInvoke,
  handleVideoRequest,
  parseCliVideoArgs,
  parseVideoRequest,
  createVideoQueue,
  videoHelpText,
} from "../packages/avante-engine-sdk/src/video-edit.js";
import { createEdlHistory, diffPlans, formatPlanLines, normalizePlan, validatePlan, frameTimeForClip } from "../packages/avante-engine-sdk/src/edl.js";
import { buildCreatorBrief } from "../packages/avante-engine-sdk/src/video-brief.js";
import { describeCutPlan } from "../packages/avante-engine-sdk/src/video-cut-plan.js";
import { createClipfarmRunner, sourceBindingForProject } from "./lib/video-runner.mjs";
import { createCutRunner, createEditStore } from "./lib/video-cut-runner.mjs";
import { createDelivery } from "./lib/video-delivery.mjs";
import { askToStop, clearStop, closeInterrupted, currentWorker, replaceFile, requestAgain, stopAsked, takeWorker } from "./lib/video-worker.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const VIDEO_HOME = process.env.AVANTE_VIDEO_HOME || join(homedir(), ".avante", "video");
export const JOBS_PATH = join(VIDEO_HOME, "jobs.json");
export const OUT_DIR = join(VIDEO_HOME, "out");
export const WORK_DIR = join(VIDEO_HOME, "work");

export function loadJobs(path = JOBS_PATH) {
  if (!existsSync(path)) return [];
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`job store is unreadable: ${path} (${error?.message || error}); original left untouched`);
  }
  const jobs = Array.isArray(parsed) ? parsed : parsed?.jobs;
  if (!Array.isArray(jobs) || jobs.some((job) => !job || typeof job !== "object" || Array.isArray(job) || typeof job.id !== "string" || !job.id.trim())) {
    throw new Error(`job store is invalid: ${path}; original left untouched`);
  }
  return jobs;
}

export function saveJobs(jobs, path = JOBS_PATH) {
  saveText(`${JSON.stringify({ jobs }, null, 2)}\n`, path);
}

/** Replace a file whole, or leave it as it was. */
function saveText(text, path) {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  try {
    writeFileSync(temporary, text);
    replaceFile(temporary, path);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
}

/** Written once a highlight job's files are out; gone when the job is saved as done. */
const deliveredNote = (home, jobId) => join(home, "work", String(jobId).replace(/[^\w-]/g, ""), "delivered.json");

function readPlanFile(file) {
  if (!file) throw new Error("no plan file given");
  if (!existsSync(file)) throw new Error(`no plan file: ${file}`);
  let parsed;
  try { parsed = JSON.parse(readFileSync(file, "utf8")); } catch (error) { throw new Error(`not JSON: ${file} (${error?.message || error})`); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(`not a plan object: ${file}`);
  return parsed;
}

function loadPlanHistory(path) {
  if (!existsSync(path)) return null;
  try {
    const parsed = JSON.parse(readFileSync(path, "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function stateLine(state) {
  const undo = state.undoDepth > 0 ? `${state.undoLabel || "edit"} (${state.undoDepth} step${state.undoDepth === 1 ? "" : "s"})` : "none";
  const redo = state.redoDepth > 0 ? `${state.redoLabel || "edit"} (${state.redoDepth} step${state.redoDepth === 1 ? "" : "s"})` : "none";
  return `undo: ${undo} · redo: ${redo}`;
}

export function createVideoHost({
  home = VIDEO_HOME,
  clipfarm = process.env.CLIPFARM_BIN || "",
  ffmpeg = process.env.CLIPFARM_FFMPEG || "ffmpeg",
  ffprobe = process.env.CLIPFARM_FFPROBE || process.env.CLIPFARM_FFPROBE_PATH || "ffprobe",
  clipfarmHome = process.env.CLIPFARM_HOME || join(home, "clipfarm"),
  // The folder a remote surface saves uploads to. Without it only the person at
  // this computer can cut files here.
  inbox = "",
  // How a finished file is copied out; tests make it fail.
  copyOutput = null,
  now = () => Date.now(),
} = {}) {
  const paths = {
    home,
    jobs: join(home, "jobs.json"),
    out: join(home, "out"),
    work: join(home, "work"),
    metrics: join(home, "metrics.jsonl"),
    plan: join(home, "plan-history.json"),
    edits: join(home, "edits.json"),
  };
  const edits = createEditStore(paths.edits);
  const cutter = createCutRunner({ clipfarm, ffmpeg, ffprobe, workspaceRoot: paths.work, inbox, edits, now });
  const exact = (request) => Boolean(request?.direction || request?.cutPlan);
  const savedPlan = loadPlanHistory(paths.plan);
  let currentProjectFile = savedPlan?.projectFile || "";
  let currentBinding = savedPlan?.sourceBinding || null;
  const native = (plan) => {
    const { creative, ...rest } = plan;
    return rest;
  };
  const assertSameSource = (a, b) => {
    if (a.projectId !== b.projectId || a.path !== b.path || a.size !== b.size || a.sha256 !== b.sha256 || a.nativePath !== b.nativePath || a.duration !== b.duration) {
      throw new Error("video: source or project changed since the saved plan");
    }
  };
  const checkCandidate = (plan) => {
    if (!currentBinding) return;
    if (plan.id !== currentBinding.projectId || plan.source?.path !== currentBinding.nativePath) throw new Error("video: plan project or source identity changed");
    if (!Number.isFinite(plan.media?.duration) || Math.abs(plan.media.duration - currentBinding.duration) > 0.05) throw new Error("video: plan media duration differs from source");
    validatePlan(plan, { sourceDuration: currentBinding.duration, timelineDuration: currentBinding.duration });
    if (plan.clips?.some((clip) => !Number.isFinite(clip.start) || !Number.isFinite(clip.end) || clip.end > currentBinding.duration)) throw new Error("video: clip ends beyond actual source duration");
    for (const choice of plan.creative?.thumbnailSelections || []) frameTimeForClip(plan, choice);
  };
  const history = createEdlHistory({ limit: 20, state: savedPlan, validate: checkCandidate });
  const planStoreText = () => `${JSON.stringify({ version: 2, projectFile: currentProjectFile, sourceBinding: currentBinding, ...history.state() }, null, 2)}\n`;
  // The highlight job now running, and the plan to go back to if its files never arrive.
  let held = null;
  const savePlanStore = () => {
    if (held) held.changed = true;
    else saveText(planStoreText(), paths.plan);
  };
  const planSummary = (result, { initial = false } = {}) => {
    const depth = history.depth();
    const base = {
      label: result.label || "edit",
      changed: Array.isArray(result.changes) ? result.changes.length : 0,
      diffLines: Array.isArray(result.diffLines) ? [...result.diffLines] : [],
      changes: Array.isArray(result.changes) ? result.changes : [],
      summary: result.summary || "",
      undoDepth: depth.undo,
      redoDepth: depth.redo,
      undoLabel: history.undoLabel(),
      redoLabel: history.redoLabel(),
    };
    if (initial) {
      const plan = history.current() || {};
      const cuts = normalizePlan(plan).cuts.length;
      return { ...base, initial: true, cuts, changed: 0, diffLines: formatPlanLines(plan), summary: `initial plan (${cuts} cut${cuts === 1 ? "" : "s"})` };
    }
    return base;
  };
  const readBoundProject = () => {
    if (!currentProjectFile) throw new Error("video: no project file");
    const expected = resolve(clipfarmHome, "projects", basename(currentProjectFile));
    if (resolve(currentProjectFile) !== expected || realpathSync(currentProjectFile) !== join(realpathSync(clipfarmHome), "projects", basename(currentProjectFile))) throw new Error("video: plan project file is outside the project store");
    const plan = readPlanFile(currentProjectFile);
    if (basename(currentProjectFile) !== `${plan.id}.json`) throw new Error("video: saved project file identity does not match");
    if (plan.source?.path && !currentBinding) throw new Error("video: project lacks verified source binding; load a fresh validated selection");
    if (currentBinding) {
      const actual = sourceBindingForProject(clipfarmHome, currentBinding.projectId, { ffprobe });
      assertSameSource(actual.binding, currentBinding);
      if (resolve(actual.file) !== resolve(currentProjectFile)) throw new Error("video: saved project file identity mismatch");
      return actual.plan;
    }
    return plan;
  };
  const applyPlanToFile = (plan, actual) => {
    if (actual.id !== plan.id) throw new Error("video: cannot restore a different project");
    checkCandidate(plan);
    const output = native(plan);
    // Creative-only changes belong to the sidecar, never overwrite native output metadata.
    if (!diffPlans(actual, output).hasChanges) return false;
    const temporary = `${currentProjectFile}.${process.pid}.tmp`;
    try {
      writeFileSync(temporary, `${JSON.stringify(output, null, 2)}\n`);
      renameSync(temporary, currentProjectFile);
    } catch (error) { rmSync(temporary, { force: true }); throw error; }
    return true;
  };
  const onPlan = (entry) => {
    // Exact cuts keep their own versions; the Clipfarm project history below
    // belongs to the highlight path and must not be reset by them.
    if (entry.edit) {
      const { version, lines, changes, summary, undoDepth, undoLabel } = entry.edit;
      return { label: entry.label, changed: changes.length, diffLines: version > 1 ? lines : describeCutPlan(entry.after), changes, summary, initial: version === 1, cuts: entry.after.cuts.length, undoDepth, redoDepth: 0, undoLabel, redoLabel: "" };
    }
    const label = String(entry?.label || "edit");
    if (!entry.projectFile || basename(entry.projectFile) !== `${entry.after.id}.json` ||
        resolve(entry.projectFile) !== resolve(clipfarmHome, "projects", basename(entry.projectFile))) {
      throw new Error("video: plan file identity mismatch");
    }
    const different = !currentProjectFile || resolve(entry.projectFile) !== resolve(currentProjectFile);
    const priorHistory = history.state(), priorFile = currentProjectFile, priorBinding = currentBinding;
    const candidateBinding = entry.sourceBinding || (entry.after.source?.path
      ? sourceBindingForProject(clipfarmHome, entry.after.id, { ffprobe }).binding : null);
    if (!different && currentBinding && candidateBinding) assertSameSource(candidateBinding, currentBinding);
    try {
      if (different || entry.before === null) {
        currentProjectFile = entry.projectFile;
        currentBinding = candidateBinding;
        // A new ingest is a new project. Never leave another project's plan in undo.
        history.reset(null);
      } else if (candidateBinding) currentBinding = candidateBinding;
      if (entry.sourceBinding && (!history.current() || diffPlans(native(history.current()), entry.before).hasChanges)) {
        checkCandidate(entry.before);
        history.reset(entry.before);
      }
      const result = history.commit(label, entry.after);
      if (result.changed || different || entry.sourceBinding) savePlanStore();
      return planSummary(result, { initial: entry.before === null });
    } catch (error) {
      currentProjectFile = priorFile; currentBinding = priorBinding; history.restore(priorHistory);
      throw error;
    }
  };
  const highlights = createClipfarmRunner({
    clipfarm,
    ffmpeg,
    ffprobe,
    clipfarmHome,
    workspaceRoot: paths.work,
    now,
  });
  /* Plan history follows delivered files, like exact edits do. What a highlight
     job works out is held in memory, and saved with a note of the files it
     handed over, so a crash in between can be finished instead of guessed at. */
  const highlight = async (job, ctx) => {
    while (held) await held.over;
    let end;
    held = { job: job.id, changed: false, state: history.state(), file: currentProjectFile, binding: currentBinding, over: new Promise((finish) => { end = finish; }), end: () => end() };
    ctx.checkCancelled();
    const result = await highlights(job, ctx);
    if (!result?.ok) return result;
    return { ...result, commit({ delivery: id, outputs }) {
      const plan = held.changed ? planStoreText() : "", note = deliveredNote(home, job.id);
      saveText(JSON.stringify({ id, files: outputs, plan }), note);
      try { if (plan) saveText(plan, paths.plan); } catch (error) { rmSync(note, { force: true }); throw error; }
      held.changed = held.state = null;
    } };
  };
  const runner = Object.assign(async (job, ctx) => {
    // A selected cut (R-411) is refused by its own renderer unless its project
    // and source were matched first, so it cannot point anywhere new.
    if (!Object.hasOwn(job.request, "creativeSelection")) cutter.assertReachable(job.request);
    clearStop(home, job.id);
    const isCancelled = () => ctx.isCancelled() || stopAsked(home, job.id);
    return (exact(job.request) ? cutter : highlight)(job, { ...ctx, isCancelled, checkCancelled() { if (isCancelled()) throw new VideoCancelledError(); } });
  }, { prepareRequest: highlights.prepareRequest });
  const delivery = createDelivery(paths.out, copyOutput ? { copy: copyOutput } : {});
  let queue;
  queue = createVideoQueue({
    runner,
    prepareRequest(request) {
      if (exact(request)) return cutter.prepareRequest(request);
      const prepared = runner.prepareRequest(request);
      if (currentBinding?.projectId === prepared.sourceBinding.projectId) assertSameSource(prepared.sourceBinding, currentBinding);
      return prepared;
    },
    now,
    jobs: loadJobs(paths.jobs),
    onPlan,
    deliveryId: randomUUID,
    // Unlike a progress note, this one has to reach the disk.
    onDelivery: () => saveJobs(queue.list(), paths.jobs),
    writeOutput: ({ job, output, name }) => delivery.write({ id: job.delivery, jobId: job.id, name, from: output.tempPath }),
    discardOutput: (_job, entry) => rmSync(entry.path, { force: true, maxRetries: 10, retryDelay: 50 }),
    onChange() {
      saveJobs(queue.list(), paths.jobs);
    },
    onMetrics(record) {
      mkdirSync(dirname(paths.metrics), { recursive: true });
      appendFileSync(paths.metrics, `${JSON.stringify(record)}\n`);
    },
    onFinish(job) {
      clearStop(home, job.id);
      if (held?.job === job.id) {
        const { state, file, binding, end } = held;
        held = null;
        if (state) { history.restore(state); currentProjectFile = file; currentBinding = binding; }
        end();
      }
      // If how it ended cannot be saved, what is left here tells the next start.
      saveJobs(queue.list(), paths.jobs);
      if (job.status === "done") delivery.settle(job.delivery);
      else if (job.delivery) delivery.takeBack(job.delivery);
      rmSync(join(paths.work, job.id), { recursive: true, force: true });
    },
  });
  const edl = {
    history,
    state() {
      const depth = history.depth();
      return {
        projectFile: currentProjectFile,
        plan: history.current(),
        undoDepth: depth.undo,
        redoDepth: depth.redo,
        undoLabel: history.undoLabel(),
        redoLabel: history.redoLabel(),
      };
    },
    show(file = "") {
      let plan = null;
      if (file) plan = readPlanFile(file);
      else if (history.current()) plan = history.current();
      else if (currentProjectFile && existsSync(currentProjectFile)) plan = readPlanFile(currentProjectFile);
      if (!plan) return { ok: false, lines: ["no plan yet"], plan: null, line: "no plan yet" };
      const lines = formatPlanLines(plan);
      return { ok: true, lines, plan, line: lines.join("\n") };
    },
    diff(firstFile = "", secondFile = "") {
      let before = null;
      let after = null;
      if (firstFile) {
        before = readPlanFile(firstFile);
      } else {
        const saved = history.state();
        const previous = saved.undo[saved.undo.length - 1]?.plan;
        if (!previous) throw new Error("no previous plan to compare; pass a plan file");
        before = previous;
      }
      if (secondFile) after = readPlanFile(secondFile);
      else if (!firstFile) after = history.current();
      else after = history.current() || (currentProjectFile && existsSync(currentProjectFile) ? readPlanFile(currentProjectFile) : null);
      if (!before || !after) throw new Error("need two plans to compare; pass plan files or run a job first");
      return { ...diffPlans(before, after), before, after };
    },
    undo() {
      if (!history.canUndo()) return { ...history.undo(), line: stateLine(edl.state()) };
      const previous = history.state();
      const actual = readBoundProject();
      const target = previous.undo.at(-1)?.plan;
      if (!target || actual.id !== target.id) throw new Error("video: saved history belongs to a different project");
      checkCandidate(target);
      const result = history.undo();
      try { applyPlanToFile(result.plan, actual); savePlanStore(); }
      catch (error) { history.restore(previous); throw error; }
      return { ...result, label: result.label, state: edl.state(), line: `${stateLine(edl.state())}` };
    },
    redo() {
      if (!history.canRedo()) return { ...history.redo(), line: stateLine(edl.state()) };
      const previous = history.state();
      const actual = readBoundProject();
      const target = previous.redo.at(-1)?.plan;
      if (!target || actual.id !== target.id) throw new Error("video: saved history belongs to a different project");
      checkCandidate(target);
      const result = history.redo();
      try { applyPlanToFile(result.plan, actual); savePlanStore(); }
      catch (error) { history.restore(previous); throw error; }
      return { ...result, label: result.label, state: edl.state(), line: `${stateLine(edl.state())}` };
    },
  };
  return { queue, paths, runner, edl, edits, propose: cutter.propose };
}

export function usage() {
  return [
    videoHelpText(),
    "",
    "CLI: node scripts/ava-video.mjs edit|clip|captions|reframe|status|cancel ...",
    "     node scripts/ava-video.mjs plan [show [file]] | diff [a.json] [b.json] | undo | redo",
    "     node scripts/ava-video.mjs brief <brief.json>  (draft only: no queue, render, upload or post)",
    "     node scripts/ava-video.mjs --text \"edit this video\" --attach <file>",
    "     node scripts/ava-video.mjs say \"cut 00:18 to 00:42 and add captions\" --attach <video> [--attach <captions.srt>]",
    "     node scripts/ava-video.mjs render <plan.json>  (render a plan you reviewed)",
    "     node scripts/ava-video.mjs edits [show | undo | redo]  (versions of the last exact edit)",
    "     node scripts/ava-video.mjs retry [job-id]  (run an interrupted, failed or cancelled job again)",
    "env: CLIPFARM_BIN (overrides vendor/clipfarm/target/release/clipfarm), CLIPFARM_FFMPEG, CLIPFARM_FFPROBE, CLIPFARM_HOME, AVANTE_VIDEO_HOME",
  ].join("\n");
}

function printPlanState(state) {
  console.log(stateLine(state));
}

function runPlanCommand(host, args = []) {
  const sub = args[0] || "show";
  try {
    if (sub === "show" || sub === "plan") {
      const out = host.edl.show(args[1] || "");
      if (!out.ok) {
        console.log(out.line);
        return 2;
      }
      for (const line of out.lines) console.log(line);
      printPlanState(host.edl.state());
      return 0;
    }
    if (sub === "diff") {
      const report = host.edl.diff(args[1] || "", args[2] || "");
      for (const line of report.lines) console.log(line);
      console.log(`plan diff: ${report.summary}`);
      return 0;
    }
    if (sub === "undo" || sub === "redo") {
      const out = sub === "undo" ? host.edl.undo() : host.edl.redo();
      if (!out.ok) {
        console.log(out.summary || `nothing to ${sub}`);
        printPlanState(host.edl.state());
        return 2;
      }
      console.log(`${sub} ${out.label}: ${out.summary}`);
      for (const line of out.diffLines || []) console.log(line);
      printPlanState(host.edl.state());
      return 0;
    }
    console.error(`video: unknown plan command \"${sub}\" (show | diff | undo | redo)`);
    return 2;
  } catch (error) {
    console.error(`video: ${error?.message || error}`);
    return 2;
  }
}

function printPlanResult(result) {
  if (!result?.plan) return;
  for (const line of result.planDiffLines || result.plan?.diffLines || []) console.log(line);
  if (result.planLine) console.log(result.planLine);
}

/** Close jobs whose worker died. Only safe while holding the folder. */
export function recoverVideoHome(home = VIDEO_HOME) {
  const list = join(home, "jobs.json"), delivery = createDelivery(join(home, "out")), edits = createEditStore(join(home, "edits.json"));
  const delivered = (id, job) => {
    if (!id) return null;
    const edit = edits.delivered(id);
    if (edit || !job) return edit;
    try {
      const note = JSON.parse(readFileSync(deliveredNote(home, job.id), "utf8"));
      if (note.id !== id) return null;
      if (note.plan) saveText(note.plan, join(home, "plan-history.json"));
      return note;
    } catch (error) { if (error?.code === "ENOENT" || error instanceof SyntaxError) return null; throw error; }
  };
  const { jobs, closed, finished } = closeInterrupted(loadJobs(list), { home, delivered, takeBack: delivery.takeBack });
  if (closed.length || finished.length) saveJobs(jobs, list);
  delivery.sweep(jobs, delivered);
  // Half-written lists from a process that died; nobody else writes while this one holds the folder.
  for (const name of existsSync(home) ? readdirSync(home) : []) if (/^(?:jobs|edits|plan-history)\.json\.\d+\.tmp$/.test(name)) rmSync(join(home, name), { force: true });
  // An encoder can outlive the process that started it and still hold a file.
  for (const job of jobs) if (["done", "failed", "cancelled"].includes(job.status)) { try { rmSync(dirname(deliveredNote(home, job.id)), { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); } catch { /* the next start tries again */ } }
  return closed;
}

/** Run something that renders or changes saved work, one process at a time. */
async function asWorker(action) {
  const worker = await takeWorker(VIDEO_HOME, { onWait: () => console.error("another video job is running; this one starts after it") });
  try {
    for (const id of recoverVideoHome()) console.error(`${id} was interrupted earlier; "retry ${id}" runs it again`);
    const host = createVideoHost();
    // Ctrl+C stops the job properly the first time and the process the second.
    process.once("SIGINT", () => host.queue.cancel());
    return await action(host);
  } finally { worker.release(); }
}

/** Stop a job that another window is running. */
async function cancelElsewhere(jobId) {
  const job = loadJobs().filter((entry) => entry.status === "running" && (!jobId || entry.id === jobId)).at(-1);
  if (!job) { console.log(jobId ? `${jobId} is not running` : "no video job to cancel"); return 2; }
  askToStop(VIDEO_HOME, job.id);
  for (let turn = 0; turn < 100; turn += 1) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const status = loadJobs().find((entry) => entry.id === job.id)?.status;
    if (status !== "running") { console.log(`${job.id} is ${status}`); return status === "cancelled" ? 0 : 2; }
  }
  console.log(`${job.id} was asked to stop and has not finished stopping yet`);
  return 0;
}

async function main(argv = process.argv.slice(2)) {
  if (!argv.length) {
    console.log(usage());
    return 0;
  }
  if (argv[0] === "plan" || argv[0] === "edl") {
    const act = (host) => runPlanCommand(host, argv.slice(1));
    return ["undo", "redo"].includes(argv[1]) ? asWorker(act) : act(createVideoHost());
  }
  if (argv[0] === "retry") {
    return asWorker(async ({ queue }) => {
      const job = argv[1] ? queue.get(argv[1]) : queue.list().filter((entry) => entry.status === "failed" || entry.status === "cancelled").at(-1);
      if (!job || !["failed", "cancelled"].includes(job.status)) { console.error(`video: ${job ? `${job.id} is ${job.status}` : `no unfinished job${argv[1] ? ` ${argv[1]}` : ""}`}, nothing to retry`); return 2; }
      if ((job.request?.owner ?? "local") !== "local") { console.error(`video: ${job.id} was asked for by somebody else`); return 2; }
      const done = await queue.run(queue.enqueue(requestAgain(job)).id);
      return printResult({ ok: done.status === "done", kind: done.kind, job: done, files: done.outputs, output: done.output, note: done.note, line: done.error });
    });
  }
  if (argv[0] === "brief") {
    try {
      if (!argv[1]) throw new Error("brief: pass a brief JSON file");
      const draft = buildCreatorBrief(readPlanFile(argv[1]));
      console.log(JSON.stringify(draft, null, 2));
      console.error(draft.exportNote);
      return 0;
    } catch (error) {
      console.error(`video: ${error?.message || error}`);
      return 2;
    }
  }
  if (argv[0] === "edits") {
    const move = argv[1] || "show";
    if (move === "undo" || move === "redo") {
      return asWorker(({ edits }) => {
        const out = edits[move]("local");
        for (const line of out.lines) console.log(line);
        return out.ok ? 0 : 2;
      });
    }
    const { edits } = createVideoHost();
    const plan = edits.current(edits.last("local"));
    if (!plan || move !== "show") { console.log(plan ? "use: edits show | undo | redo" : "there is no edit yet"); return 2; }
    console.log(`${edits.last("local").id} · ${plan.source.name}`);
    for (const line of describeCutPlan(plan)) console.log(line);
    return 0;
  }
  if (argv[0] === "say") argv = ["--text", ...argv.slice(1)];
  if (argv[0] === "render") {
    // A draft prints { plan }; a bare plan works too.
    const saved = readPlanFile(argv[1]);
    return asWorker(async ({ queue }) => printResult(await handleVideoRequest({ command: "edit", instruction: "", cutPlan: saved.plan ?? saved }, { queue, surface: "cli" })));
  }
  // Drafts are pure and should not depend on a job store, previous history, or runner.
  const request = parseVideoRequest(parseCliVideoArgs(argv));
  if (request?.draft) return printResult(await cliVideoInvoke({ argv, propose: request.direction ? (draft) => createVideoHost().propose(draft) : null }));
  if (request?.kind === "cancel" && currentWorker(VIDEO_HOME)) return cancelElsewhere(request.args.jobId);
  // Looking at the list never waits, unless a dead worker left it out of date.
  const looks = !request || request.missingSource || request.clarify || (request.kind === "status" && (currentWorker(VIDEO_HOME) || !loadJobs().some((job) => job.status === "running")));
  const invoke = async ({ queue }) => printResult(await cliVideoInvoke({ argv, queue }));
  return looks ? invoke(createVideoHost()) : asWorker(invoke);
}

function printResult(result) {
  if (!result || result.kind === "help") {
    console.log(result?.line || usage());
    return 0;
  }
  if (result.missingSource || result.clarify) {
    console.log(result.line || VIDEO_ASK_FOR_FILE);
    return 2;
  }
  if (result.kind === "status") {
    console.log(result.line);
    if (result.metricsLine) console.log(result.metricsLine);
    printPlanResult(result);
    return 0;
  }
  if (result.kind === "cancel") {
    console.log(result.line);
    if (result.metricsLine) console.log(result.metricsLine);
    printPlanResult(result);
    return result.ok ? 0 : 2;
  }
  if (result.proposal) {
    // The review goes to stderr, so `> plan.json` keeps a clean plan to render.
    console.error(result.line);
    for (const line of result.proposal.lines) console.error(line);
    console.log(JSON.stringify(result.proposal.plan, null, 2));
    return 0;
  }
  if (result.outline) {
    console.error(result.line);
    for (const line of result.outline.lines) console.error(line);
    console.error(`not looked at yet: ${result.outline.unchecked.join("; ")}`);
  } else if (result.draft) {
    console.log(result.line);
  }
  if (result.draft) {
    if (result.proposalNote) console.error(`video: ${result.proposalNote}`);
    console.log(JSON.stringify(result.draftPlan, null, 2));
    return 0;
  }
  if (result.ok) {
    const files = (result.files || []).map((file) => file.path);
    console.log(files.length > 1 ? files.join("\n") : result.output || result.line);
    if (result.note) console.log(result.note);
    if (result.metricsLine) console.log(result.metricsLine);
    printPlanResult(result);
    return 0;
  }
  console.error(`video: ${result.job?.error || result.line || "video edit failed"}`);
  return 1;
}

if (process.argv[1] && basename(process.argv[1]) === "ava-video.mjs") {
  main().then((code) => process.exit(code), (error) => {
    console.error(`video: ${error?.message || error}`);
    process.exit(1);
  });
}
