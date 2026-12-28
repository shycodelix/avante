#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-handoff — a standalone brief for an agent that knows nothing.

     node scripts/ava-handoff.mjs --make main --goal "ship part 5"
     node scripts/ava-handoff.mjs --plan main --goal "ship part 5"
     node scripts/ava-handoff.mjs --approve main-20261214T090000
     node scripts/ava-handoff.mjs --list
     node scripts/ava-handoff.mjs --prune --keep 5
     node scripts/ava-handoff.mjs --check memory/handoffs/main-....md
     node scripts/ava-handoff.mjs --check            newest of each chat
     node scripts/ava-handoff.mjs "/handoff ship part 5"

   The document is built from the journal, ROADMAP_LEDGER.md and the trusted
   local status snapshot from bot-status collect(root), never the public
   status.json (which carries build metadata only). No model is asked, and
   nothing is invented. `--plan` stops at the goal and the
   ordered list of what is left: the full document needs `--approve <id>`.

   Every line is scrubbed before it is written: a token-shaped string becomes
   `[redacted]` and the count is printed.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  HANDOFF_DIR, buildHandoff, buildPlan, checkHandoff, goalLine, handoffCommand, handoffName, isPlan, planId,
} from "../packages/avante-engine-sdk/src/handoff.js";
import { threadPath } from "../packages/avante-engine-sdk/src/thread.js";
import { collect } from "./bot-status.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const HANDOFF_ROOT = join(ROOT, HANDOFF_DIR);
export const LEDGER = join(ROOT, "ROADMAP_LEDGER.md");

/** The three files a handoff is built from, read once. */
export function readSources(root = ROOT, chat = "main") {
  const journalPath = join(root, threadPath(chat));
  return {
    journal: existsSync(journalPath) ? readFileSync(journalPath, "utf8") : "",
    ledger: existsSync(join(root, "ROADMAP_LEDGER.md")) ? readFileSync(join(root, "ROADMAP_LEDGER.md"), "utf8") : "",
    status: (() => {
      try {
        return collect(root);
      } catch {
        return {};
      }
    })(),
  };
}

/** The handoffs on disk for one chat, newest first. */
export function handoffsIn(root = ROOT, chat = "") {
  const dir = join(root, HANDOFF_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .filter((name) => !chat || name.startsWith(`${chat}-`))
    .sort()
    .reverse()
    .map((name) => ({ name, path: join(HANDOFF_DIR, name), chat: name.replace(/-[^-]+\.md$/, ""), plan: isPlan(name) }));
}

/** Write one file, making the folder when it is missing. */
export function writeDoc(path, text, root = ROOT) {
  const full = path.startsWith("/") ? path : join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text, "utf8");
  return path;
}

const VALUE_FLAGS = new Set(["make", "plan", "approve", "out", "keep", "check", "chat", "goal", "root"]);
const has = (name) => process.argv.includes(`--${name}`);
function arg(name, fallback = "") {
  const at = process.argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = process.argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}
function freeArgs() {
  const out = [];
  for (let i = 2; i < process.argv.length; i += 1) {
    const part = process.argv[i];
    if (part.startsWith("--")) {
      if (VALUE_FLAGS.has(part.slice(2))) i += 1;
      continue;
    }
    out.push(part);
  }
  return out;
}

/** Keep the newest `keep` full handoffs and the newest `keep` plans for each
    chat, separately, so plans never reduce full handoff retention. */
export function pruneHandoffs(root = ROOT, keep = 5, { log = console.log } = {}) {
  const keepCount = Math.max(1, Math.floor(Number(keep)) || 5);
  const groups = new Map();
  for (const entry of handoffsIn(root)) {
    const key = `${entry.chat}\u0000${entry.plan ? "plan" : "handoff"}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }
  const deleted = [];
  for (const list of groups.values()) {
    for (const entry of list.slice(keepCount)) {
      unlinkSync(join(root, entry.path));
      log(`deleted ${entry.path}`);
      deleted.push(entry.path);
    }
  }
  log(`ava-handoff: ${deleted.length} deleted, ${keepCount} kept per chat for handoffs and plans`);
  return { removed: deleted.length, keep: keepCount, deleted };
}

/** `--check` with no path: the newest full handoff of each chat. */
async function checkAll(root = ROOT) {
  const all = handoffsIn(root).filter((entry) => !entry.plan);
  if (!all.length) {
    console.log("ava-handoff: no handoffs yet, nothing to check");
    return 0;
  }
  const newestByChat = new Map();
  for (const entry of all) if (!newestByChat.has(entry.chat)) newestByChat.set(entry.chat, entry);
  let bad = 0;
  for (const entry of newestByChat.values()) {
    const problems = checkHandoff(readFileSync(join(root, entry.path), "utf8"));
    if (problems.length) {
      bad += 1;
      for (const problem of problems) console.error(`ava-handoff: ${entry.path}: ${problem}`);
    }
  }
  if (bad) {
    console.error(`ava-handoff: ${bad} handoff(s) are not usable`);
    return 1;
  }
  console.log(`ava-handoff: ${newestByChat.size} handoff(s) are well-formed`);
  return 0;
}

async function main() {
  const chat = arg("make") || arg("plan") || arg("chat") || (freeArgs()[0] && !freeArgs()[0].startsWith("/") ? freeArgs()[0] : "main");
  const goal = arg("goal");

  if (has("make")) {
    const sources = readSources(ROOT, chat);
    const text = buildHandoff({ chat, goal, ...sources });
    const path = arg("out") || `${HANDOFF_DIR}/${handoffName(chat)}`;
    writeDoc(path, text);
    console.log(`ava-handoff: wrote ${path}`);
    console.log(`goal: ${goalLine(text)}`);
    return 0;
  }

  if (has("plan")) {
    const sources = readSources(ROOT, chat);
    const text = buildPlan({ chat, goal, ledger: sources.ledger });
    const id = planId(chat);
    writeDoc(`${HANDOFF_DIR}/${id}.plan.md`, text);
    console.log(`ava-handoff: plan ${id}`);
    console.log(`goal: ${goalLine(text)}`);
    console.log(`approve with: node scripts/ava-handoff.mjs --approve ${id}`);
    return 0;
  }

  if (has("approve")) {
    const id = arg("approve");
    const planPath = join(ROOT, HANDOFF_DIR, `${id}.plan.md`);
    if (!existsSync(planPath)) {
      console.error(`ava-handoff: no plan ${id}`);
      return 1;
    }
    // The chat is the plan's name without the stamp: `main-20261214T090000`.
    const chatName = id.replace(/-\d{8}T\d{6}$/, "");
    const planText = readFileSync(planPath, "utf8");
    const approvedGoal = goalLine(planText);
    const sources = readSources(ROOT, chatName);
    const text = buildHandoff({ chat: chatName, goal: `Continue the approved plan: ${approvedGoal}`, ...sources });
    const path = `${HANDOFF_DIR}/${handoffName(chatName)}`;
    writeDoc(path, text);
    console.log(`ava-handoff: approved ${id}`);
    console.log(`wrote ${path}`);
    return 0;
  }

  if (has("check")) {
    const path = arg("check");
    if (!path) return checkAll();
    const full = path.startsWith("/") ? path : join(ROOT, path);
    if (!existsSync(full)) {
      console.error(`ava-handoff: no such file ${path}`);
      return 1;
    }
    const problems = checkHandoff(readFileSync(full, "utf8"));
    if (problems.length) {
      for (const problem of problems) console.error(`ava-handoff: ${path}: ${problem}`);
      return 1;
    }
    console.log(`ava-handoff: ${path} is well-formed`);
    return 0;
  }

  if (has("list")) {
    const entries = handoffsIn(ROOT, arg("chat"));
    if (!entries.length) console.log("no handoffs yet");
    for (const entry of entries) console.log(`${entry.path}${entry.plan ? " (plan)" : ""}`);
    return 0;
  }

  if (has("prune")) {
    pruneHandoffs(arg("root", ROOT), arg("keep", "5"));
    return 0;
  }

  // The Telegram text, answered the way the site answers it.
  const said = freeArgs().join(" ");
  if (said) {
    const sources = readSources(ROOT, chat);
    const out = handoffCommand(said, {
      chat,
      ...sources,
      write: (path, text) => writeDoc(path, text),
    });
    console.log(out.reply);
    return 0;
  }

  console.error("usage: ava-handoff --make <chat> [--goal \"...\"] [--out path] | --plan <chat> | --approve <id> | --list | --prune --keep 5 [--root dir] | --check [path]");
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().then((code) => process.exit(code)).catch((error) => {
    console.error(`ava-handoff: ${error.message}`);
    process.exit(1);
  });
}
