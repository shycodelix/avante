#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   bot-status — the facts the Telegram bot answers from, in one JSON file.

   Section 12.4: before the bot answers a question about the run, the queue or
   an order, it reads the handover summary, the tail of the queue, the open
   orders, the last sync ledger line and the current run state. The Rust bot
   reads those files from a checkout. The deployed bridge has no checkout, so
   it reads this file at the engine's master branch instead: it carries the
   same facts, short enough to be safe in a public repository — headings,
   titles and ledger rows, never the handover prose.

   Usage:
     node scripts/bot-status.mjs                 # print the facts
     node scripts/bot-status.mjs --write         # write status.json
     node scripts/bot-status.mjs --check         # exit 1 when status.json is stale
     node scripts/bot-status.mjs --root DIR --write
   --------------------------------------------------------------------------- */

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
    const apinex = doc.apinex || {};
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
      apinex: {
        enabled: apinex.enabled === true,
        parked: apinex.enabled !== true,
        enableEnv: apinex.enableEnv || "APINEX_ENABLED",
        evidence: "docs/apinex-lane.md",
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
 * The whole file, from disk. `root` is the repository (or a fixture). The git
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
  // What she remembers is the fact journal, the same source the prompt block
  // reads, so `status.json` and the prompt cannot drift. The hand-written
  // `MEMORY.md` / `.internal/AGENT_MEMORY.md` lists are gone: two lists is two
  // answers, and the one a deployed bridge read was not the one a turn saw.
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
    // The notes the live bot reads, built from the journal above. Capped at 20
    // because the site keeps the first 20 of this array.
    memory: notesForStatus(facts),
    // The last 12 turns of the thread, so a live reply reads the same
    // conversation a terminal does. A fold line is not a turn and is not here.
    thread: threadForStatus(readIfPresent(newestJournal(root))),
    // The projects and their sources, the same array the prompt block renders:
    // the live ones, 20 projects and 12 sources each. A source is data, so only
    // its name and its byte count are published, never its contents.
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

function main(argv) {
  const args = argv.slice(2);
  const rootIndex = args.indexOf("--root");
  const root = rootIndex >= 0 ? args[rootIndex + 1] : ROOT;
  const status = collect(root);
  if (args.includes("--check")) {
    const path = join(root, STATUS_NAME);
    const current = existsSync(path) ? readFileSync(path, "utf8") : "";
    // `generated` is the minute the writer ran, not a fact about the tree. A
    // check that compared it would fail one minute after every write, so the
    // two sides are compared without it.
    // `generated` and `engine.head` are when and from where the writer ran, not
    // facts about the tree: a check that compared them would fail on every commit
    // that carries the file, which is every commit after the one that wrote it.
    const facts = (text) => {
      try {
        const { generated: _at, engine, ...rest } = JSON.parse(text);
        // `subject` is the head commit's title, read from git: it moves with
        // every commit, so it is not a fact about the tree either.
        const { head: _head, subject: _subject, ...engineRest } = engine || {};
        return JSON.stringify({ ...rest, engine: engineRest });
      } catch {
        return null;
      }
    };
    if (facts(current) === null || facts(current) !== facts(render(status))) {
      console.error(`bot-status: ${STATUS_NAME} is stale; run node scripts/bot-status.mjs --write`);
      process.exit(1);
    }
    console.log(`bot-status: ${STATUS_NAME} matches the facts on disk`);
    return;
  }
  if (args.includes("--write")) {
    writeFileSync(join(root, STATUS_NAME), render(status));
    console.log(`bot-status: wrote ${STATUS_NAME} for ${status.engine.head || "an unknown head"}`);
    return;
  }
  process.stdout.write(render(status));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main(process.argv);
