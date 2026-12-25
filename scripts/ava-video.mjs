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
   --------------------------------------------------------------------------- */

import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  VIDEO_ASK_FOR_FILE,
  cliVideoInvoke,
  parseCliVideoArgs,
  parseVideoRequest,
  createVideoQueue,
  videoHelpText,
} from "../packages/avante-engine-sdk/src/video-edit.js";
import { createEdlHistory, diffPlans, formatPlanLines, normalizePlan, validatePlan, frameTimeForClip } from "../packages/avante-engine-sdk/src/edl.js";
import { buildCreatorBrief } from "../packages/avante-engine-sdk/src/video-brief.js";
import { createClipfarmRunner, sourceBindingForProject } from "./lib/video-runner.mjs";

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
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  try {
    writeFileSync(temporary, `${JSON.stringify({ jobs }, null, 2)}\n`);
    renameSync(temporary, path);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
}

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
  now = () => Date.now(),
} = {}) {
  const paths = {
    home,
    jobs: join(home, "jobs.json"),
    out: join(home, "out"),
    work: join(home, "work"),
    metrics: join(home, "metrics.jsonl"),
    plan: join(home, "plan-history.json"),
  };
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
  const savePlanStore = () => {
    mkdirSync(dirname(paths.plan), { recursive: true });
    const temporary = `${paths.plan}.${process.pid}.tmp`;
    try {
      writeFileSync(temporary, `${JSON.stringify({ version: 2, projectFile: currentProjectFile, sourceBinding: currentBinding, ...history.state() }, null, 2)}\n`);
      renameSync(temporary, paths.plan);
    } catch (error) { rmSync(temporary, { force: true }); throw error; }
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
  const runner = createClipfarmRunner({
    clipfarm,
    ffmpeg,
    ffprobe,
    clipfarmHome,
    workspaceRoot: paths.work,
    now,
  });
  let queue;
  queue = createVideoQueue({
    runner,
    prepareRequest(request) {
      const prepared = runner.prepareRequest(request);
      if (currentBinding?.projectId === prepared.sourceBinding.projectId) assertSameSource(prepared.sourceBinding, currentBinding);
      return prepared;
    },
    now,
    jobs: loadJobs(paths.jobs),
    onPlan,
    writeOutput({ job, output, name }) {
      mkdirSync(paths.out, { recursive: true });
      const destination = join(paths.out, `${job.id}-${basename(name)}`);
      copyFileSync(output.tempPath, destination);
      return destination;
    },
    onChange() {
      saveJobs(queue.list(), paths.jobs);
    },
    onMetrics(record) {
      mkdirSync(dirname(paths.metrics), { recursive: true });
      appendFileSync(paths.metrics, `${JSON.stringify(record)}\n`);
    },
    onFinish(job) {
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
  return { queue, paths, runner, edl };
}

export function usage() {
  return [
    videoHelpText(),
    "",
    "CLI: node scripts/ava-video.mjs edit|clip|captions|reframe|status|cancel ...",
    "     node scripts/ava-video.mjs plan [show [file]] | diff [a.json] [b.json] | undo | redo",
    "     node scripts/ava-video.mjs brief <brief.json>  (draft only: no queue, render, upload or post)",
    "     node scripts/ava-video.mjs --text \"edit this video\" --attach <file>",
    "env: CLIPFARM_BIN (overrides vendor/clipfarm/target/release/clipfarm), CLIPFARM_FFMPEG, CLIPFARM_HOME, AVANTE_VIDEO_HOME",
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

async function main(argv = process.argv.slice(2)) {
  if (!argv.length) {
    console.log(usage());
    return 0;
  }
  if (argv[0] === "plan" || argv[0] === "edl") return runPlanCommand(createVideoHost(), argv.slice(1));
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
  // Drafts are pure and should not depend on a job store, previous history, or runner.
  const request = parseVideoRequest(parseCliVideoArgs(argv));
  const queue = request?.draft ? undefined : createVideoHost().queue;
  const result = await cliVideoInvoke({ argv, queue });
  if (!result || result.kind === "help") {
    console.log(result?.line || usage());
    return 0;
  }
  if (result.missingSource) {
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
  if (result.draft) {
    console.log(result.line);
    console.log(JSON.stringify(result.draftPlan, null, 2));
    return 0;
  }
  if (result.ok) {
    console.log(result.output || result.line);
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
