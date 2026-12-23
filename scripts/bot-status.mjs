#!/usr/bin/env node
/* Public build status: version, source commit and snapshot timestamp only.
   collect() is for trusted local consumers; the CLI never serializes it.
   Usage: node scripts/bot-status.mjs [--root DIR] [--write | --check] */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { contextFromSources, jobsFrom, taskFrom } from "../packages/avante-engine-sdk/src/ai-cli.js";
import { FACTS_PATH, notesForStatus } from "../packages/avante-engine-sdk/src/recall.js";
import { THREAD_DIR, threadForStatus, threadPath } from "../packages/avante-engine-sdk/src/thread.js";
import { PROJECTS_PATH, liveProjects, projectsForStatus } from "../packages/avante-engine-sdk/src/projects.js";
import { ANDREW_RULES_PATH, rulesForStatus } from "../packages/avante-engine-sdk/src/rules-file.js";
import { LESSONS_JOURNAL_PATH, lessonState } from "../packages/avante-engine-sdk/src/lessons.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const STATUS_NAME = "status.json";

/** `state: open` / `title: …` from an order file's first lines. */
export function orderFrom(text, id) {
  const fields = {};
  for (const line of String(text || "").split("\n").slice(0, 12)) {
    const match = /^([a-z]+):\s*(.+)$/i.exec(line.trim());
    if (match) fields[match[1].toLowerCase()] = match[2].trim();
  }
  const heading = /^#\s+(.+)$/m.exec(String(text || ""));
  return {
    id: fields.id || id,
    title: fields.title || (heading ? heading[1].trim() : id),
    state: (fields.state || "open").toLowerCase(),
    created: fields.created || "",
    ...(fields.receipt ? { receipt: fields.receipt } : {}),
    ...(fields.receipt_status ? { receiptStatus: fields.receipt_status.toLowerCase() } : {}),
  };
}

/** Every order file under a directory, sorted by name (oldest stamp first). */
export function ordersIn(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => orderFrom(readFileSync(join(dir, name), "utf8"), name.replace(/\.md$/, "")));
}

/** Every task log under `.internal/TASKS/`, the same shape as an order. */
export function tasksIn(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => taskFrom(readFileSync(join(dir, name), "utf8"), name.replace(/\.md$/, "")));
}

/**
 * The open items in `plans/nightly-queue.md`, as tasks. The private task logs
 * are not committed, so a CI run uses the queue it can see.
 */
export function tasksFromQueue(text) {
  return String(text || "")
    .split("\n")
    .map((line) => /^\s*-\s*\[ \]\s*(.+)$/.exec(line))
    .filter(Boolean)
    .slice(0, 12)
    .map((match, index) => ({ id: `q${index + 1}`, title: match[1].trim(), state: "open", next: "" }));
}

/** The committed schedule (`plans/jobs.json`), so the live bot can list it. */
export function jobsIn(root) {
  try {
    return jobsFrom(JSON.parse(readFileSync(join(root, "plans", "jobs.json"), "utf8")));
  } catch {
    return [];
  }
}

function readIfPresent(path) {
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

/** The default model lane facts, read from registry/fcc.json (never a key). */
function modelLaneFor(root) {
  try {
    const doc = JSON.parse(readFileSync(join(root, "registry/fcc.json"), "utf8"));
    return {
      default: "fcc",
      fcc: {
        router: `${doc.service.host}:${doc.service.port}`,
        healthPath: doc.service.healthPath,
        start: doc.service.startCommand,
        doctor: "node scripts/ava-fcc.mjs doctor",
        python: "3.12",
        voiceExtra: "voice_local",
      },
      lastLive: doc.live || null,
    };
  } catch {
    return null;
  }
}

function git(root, args) {
  try {
    return execFileSync("git", ["-C", root, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

/**
 * Local operational context, never used by the public writer. `root` is the repository (or a fixture). The git
 * fields are optional: a fixture has no history and must still produce facts.
 */
export function collect(root = ROOT, { generated = new Date().toISOString() } = {}) {
  const internal = join(root, ".internal");
  const version = (() => {
    try {
      return JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version || "";
    } catch {
      return "";
    }
  })();
  const queue = readIfPresent(join(root, "plans", "nightly-queue.md"));
  // Local context and local prompts use the same fact journal.
  const facts = readIfPresent(join(root, FACTS_PATH));
  const tasks = (() => {
    const logged = tasksIn(join(internal, "TASKS"));
    return logged.length ? logged : tasksFromQueue(queue);
  })();
  return {
    schema: 1,
    ...contextFromSources({
      handover: readIfPresent(join(internal, "HANDOVER_SUMMARY.md")),
      queue,
      orders: ordersIn(join(internal, "ORDERS")),
      ledger: readIfPresent(join(internal, "SYNC_LEDGER.md")),
      tasks,
      head: git(root, ["rev-parse", "--short", "HEAD"]),
      subject: git(root, ["log", "-1", "--format=%s"]),
      version,
      generated,
    }),
    // The bounded local view of the fact journal.
    memory: notesForStatus(facts),
    // The last 12 turns of the thread, so a live reply reads the same
    // conversation a terminal does. A fold line is not a turn and is not here.
    thread: threadForStatus(readIfPresent(newestJournal(root))),
    // The projects and their sources, the same array the prompt block renders:
    // the live ones, 20 projects and 12 source summaries each.
    projects: projectsForStatus(readIfPresent(join(root, PROJECTS_PATH))),
    jobs: jobsIn(root),
    // The user's rules read on every turn, and the tips from earlier jobs.
    rules: rulesForStatus(readIfPresent(join(root, ANDREW_RULES_PATH))),
    lessons: lessonState(readIfPresent(join(root, LESSONS_JOURNAL_PATH))).lessons.slice(-20),
    modelLane: modelLaneFor(root),
  };
}

/**
 * The journal the live bot answers from: the chat named by `AVANTE_CHAT`, or the
 * newest file under `memory/threads/`. Missing is an empty thread, not an error.
 */
export function newestJournal(root, chat = process.env.AVANTE_CHAT || "") {
  const dir = join(root, THREAD_DIR);
  if (chat) {
    const named = join(root, threadPath(chat));
    return existsSync(named) ? named : "";
  }
  if (!existsSync(dir)) return "";
  const files = readdirSync(dir).filter((name) => name.endsWith(".jsonl")).sort();
  return files.length ? join(dir, files[files.length - 1]) : "";
}

/** The same facts as text, so a diff of the file is readable in review. */
export function render(status) {
  return JSON.stringify(status, null, 2) + "\n";
}

// Collect independently of the local journal and work queues: even unexpected
// future fields in collect() can never cross this boundary.
export function publicStatus(root = ROOT, generated = new Date().toISOString()) {
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const head = git(root, ["rev-parse", "HEAD"]);
  if (typeof version !== "string" || !/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.+-]+)?$/.test(version) || version.length > 80) {
    throw new Error("invalid package version for public status");
  }
  if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(head)) throw new Error("invalid git revision for public status");
  return { version, engine: { head }, generated };
}

function validSnapshot(text, version) {
  try {
    const status = JSON.parse(text);
    return Object.keys(status).sort().join(",") === "engine,generated,version"
      && status.version === version
      && Object.keys(status.engine).join(",") === "head"
      && typeof status.engine.head === "string"
      && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(status.engine.head)
      && typeof status.generated === "string"
      && new Date(status.generated).toISOString() === status.generated;
  } catch {
    return false;
  }
}

function main(argv) {
  const args = argv.slice(2);
  const rootIndex = args.indexOf("--root");
  const root = rootIndex >= 0 ? args[rootIndex + 1] : ROOT;
  const status = publicStatus(root);
  const path = join(root, STATUS_NAME);
  if (args.includes("--check")) {
    // A snapshot describes the commit before its own publication commit.
    if (!validSnapshot(readIfPresent(path), status.version)) {
      console.error(`bot-status: invalid public ${STATUS_NAME}; run node scripts/bot-status.mjs --write`);
      process.exitCode = 1;
      return;
    }
    console.log(`bot-status: ${STATUS_NAME} matches the public build metadata contract`);
  } else if (args.includes("--write")) {
    writeFileSync(path, render(status));
    console.log(`bot-status: wrote public ${STATUS_NAME}`);
  } else {
    process.stdout.write(render(status));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main(process.argv);
