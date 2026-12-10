#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   bot-jobs — the schedule file the bot's /jobs command reads and writes (14.4).

   The schedule is committed at `plans/jobs.json`, not `.internal/SCHEDULE.json`,
   because a Vercel route cannot read a private checkout and a CI job cannot
   persist a gitignored file. The private path is still honoured when it exists,
   so the laptop runtime and the live bot agree.

   Commands (the same text Telegram sends):
     node scripts/bot-jobs.mjs "/jobs"                    list
     node scripts/bot-jobs.mjs "/jobs add 0 8 * * * check the repos"
     node scripts/bot-jobs.mjs "/jobs pause 1"
     node scripts/bot-jobs.mjs "/jobs rm 1"
     node scripts/bot-jobs.mjs --due                      jobs due at this minute
     node scripts/bot-jobs.mjs --mark 1                   stamp lastRun = now
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { applyJobCommand, dueJobs, jobCommand, jobsFrom } from "../packages/avante-engine-sdk/src/ai-cli.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SCHEDULE_PATH = "plans/jobs.json";

/** The private copy wins when it exists; it is the one a laptop writes. */
export function schedulePath(root = ROOT) {
  const privatePath = join(root, ".internal", "SCHEDULE.json");
  return existsSync(privatePath) ? privatePath : join(root, SCHEDULE_PATH);
}

export function loadSchedule(root = ROOT) {
  const path = schedulePath(root);
  if (!existsSync(path)) return { jobs: [] };
  try {
    return { jobs: jobsFrom(JSON.parse(readFileSync(path, "utf8"))) };
  } catch {
    return { jobs: [] };
  }
}

export function saveSchedule(schedule, root = ROOT) {
  const path = schedulePath(root);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify({ jobs: jobsFrom(schedule) }, null, 2) + "\n");
  return path;
}

/** The jobs due now, each stamped so a second pass this minute skips it. */
export function takeDue(root = ROOT, now = new Date()) {
  const schedule = loadSchedule(root);
  const due = dueJobs(schedule, now);
  if (due.length) {
    const stamp = now.toISOString();
    const marked = {
      jobs: jobsFrom(schedule).map((job) => (due.some((entry) => entry.id === job.id) ? { ...job, lastRun: stamp } : job)),
    };
    saveSchedule(marked, root);
  }
  return due;
}

function main(argv) {
  const args = argv.slice(2);
  const rootIndex = args.indexOf("--root");
  const root = rootIndex >= 0 ? args[rootIndex + 1] : ROOT;
  const rest = args.filter((arg, index) => !arg.startsWith("--root") && args[index - 1] !== "--root");

  if (args.includes("--due")) {
    const due = takeDue(root);
    if (!due.length) return;
    process.stdout.write(JSON.stringify(due, null, 2) + "\n");
    return;
  }
  if (args.includes("--mark")) {
    const id = args[args.indexOf("--mark") + 1];
    const schedule = loadSchedule(root);
    const now = new Date().toISOString();
    saveSchedule({ jobs: jobsFrom(schedule).map((job) => (job.id === id ? { ...job, lastRun: now } : job)) }, root);
    console.log(`job ${id} marked at ${now}`);
    return;
  }

  const command = jobCommand(rest.join(" "));
  if (!command) {
    console.error('bot-jobs: give a /jobs command, or --due, or --mark <id>');
    process.exit(2);
  }
  const schedule = loadSchedule(root);
  const result = applyJobCommand(schedule, command);
  if (command.action !== "list") saveSchedule(result.schedule, root);
  console.log(result.reply);
}

if (process.argv[1] && process.argv[1].endsWith("bot-jobs.mjs")) main(process.argv);
