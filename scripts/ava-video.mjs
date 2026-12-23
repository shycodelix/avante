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

import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  VIDEO_ASK_FOR_FILE,
  cliVideoInvoke,
  createVideoQueue,
  videoHelpText,
} from "../packages/avante-engine-sdk/src/video-edit.js";
import { createEdlHistory, diffPlans, formatPlanLines, normalizePlan } from "../packages/avante-engine-sdk/src/edl.js";
import { buildCreatorBrief } from "../packages/avante-engine-sdk/src/video-brief.js";
import { createClipfarmRunner } from "./lib/video-runner.mjs";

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
  const history = createEdlHistory({ limit: 20, state: savedPlan });
  const savePlanStore = () => {
    mkdirSync(dirname(paths.plan), { recursive: true });
    writeFileSync(paths.plan, `${JSON.stringify({ version: 1, projectFile: currentProjectFile, ...history.state() }, null, 2)}\n`);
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
  const applyPlanToFile = (plan) => {
    if (!currentProjectFile) return false;
    mkdirSync(dirname(currentProjectFile), { recursive: true });
    writeFileSync(currentProjectFile, `${JSON.stringify(plan, null, 2)}\n`);
    return true;
  };
  const onPlan = (entry) => {
    const label = String(entry?.label || "edit");
    if (entry?.before === null) {
      const result = history.commit(label, entry.after);
      if (entry.projectFile) currentProjectFile = entry.projectFile;
      savePlanStore();
      return planSummary(result, { initial: true });
    }
    const result = history.commit(label, entry.after);
    if (result.changed) {
      if (entry?.projectFile) currentProjectFile = entry.projectFile;
      savePlanStore();
    }
    return planSummary(result);
  };
  const runner = createClipfarmRunner({
    clipfarm,
    ffmpeg,
    clipfarmHome,
    workspaceRoot: paths.work,
    now,
  });
  let queue;
  queue = createVideoQueue({
    runner,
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
      const result = history.undo();
      if (!result.ok) return { ...result, line: stateLine(edl.state()) };
      applyPlanToFile(result.plan);
      savePlanStore();
      return { ...result, label: result.label, state: edl.state(), line: `${stateLine(edl.state())}` };
    },
    redo() {
      const result = history.redo();
      if (!result.ok) return { ...result, line: stateLine(edl.state()) };
      applyPlanToFile(result.plan);
      savePlanStore();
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
  const host = createVideoHost();
  if (argv[0] === "plan" || argv[0] === "edl") return runPlanCommand(host, argv.slice(1));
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
  const { queue } = host;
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
