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

import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  VIDEO_ASK_FOR_FILE,
  cliVideoInvoke,
  createVideoQueue,
  videoHelpText,
} from "../packages/avante-engine-sdk/src/video-edit.js";
import { createClipfarmRunner } from "./lib/video-runner.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const VIDEO_HOME = process.env.AVANTE_VIDEO_HOME || join(homedir(), ".avante", "video");
export const JOBS_PATH = join(VIDEO_HOME, "jobs.json");
export const OUT_DIR = join(VIDEO_HOME, "out");
export const WORK_DIR = join(VIDEO_HOME, "work");

export function loadJobs(path = JOBS_PATH) {
  if (!existsSync(path)) return [];
  try {
    const parsed = JSON.parse(readFileSync(path, "utf8"));
    const jobs = Array.isArray(parsed) ? parsed : parsed?.jobs;
    return Array.isArray(jobs) ? jobs.filter((job) => job && typeof job === "object" && job.id) : [];
  } catch {
    return [];
  }
}

export function saveJobs(jobs, path = JOBS_PATH) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify({ jobs }, null, 2)}\n`);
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
  return { queue, paths, runner };
}

export function usage() {
  return [
    videoHelpText(),
    "",
    "CLI: node scripts/ava-video.mjs edit|clip|captions|reframe|status|cancel ...",
    "     node scripts/ava-video.mjs --text \"edit this video\" --attach <file>",
    "env: CLIPFARM_BIN (overrides vendor/clipfarm/target/release/clipfarm), CLIPFARM_FFMPEG, CLIPFARM_HOME, AVANTE_VIDEO_HOME",
  ].join("\n");
}

async function main(argv = process.argv.slice(2)) {
  if (!argv.length) {
    console.log(usage());
    return 0;
  }
  const { queue } = createVideoHost();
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
    return 0;
  }
  if (result.kind === "cancel") {
    console.log(result.line);
    if (result.metricsLine) console.log(result.metricsLine);
    return result.ok ? 0 : 2;
  }
  if (result.ok) {
    console.log(result.output || result.line);
    if (result.note) console.log(result.note);
    if (result.metricsLine) console.log(result.metricsLine);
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
