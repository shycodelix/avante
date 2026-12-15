#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-learn — the memory/skill loop Hermes had and Ava did not.

     node scripts/ava-learn.mjs --search "drainer" [--dir memory/threads] [--limit 10]
     node scripts/ava-learn.mjs --from-task task.json --out skills/learned
     node scripts/ava-learn.mjs --nudge <turn> [--every 10] [--last <turn>]

   Lessons from NousResearch/hermes-agent (Nous Research, MIT). Session search
   reads the engine's journals (memory/threads/*.jsonl), a learned skill is
   written only from a finished task with an outcome, and the memory nudge
   fires every N turns at most once per turn.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  learnedSkillFromTask,
  memoryNudge,
  renderLearnedSkill,
  searchSessions,
} from "../packages/avante-engine-sdk/src/ava-learning.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function arg(argv, name, fallback = "") {
  const at = argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}

function readJournals(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => name.endsWith(".jsonl")).sort().map((name) => {
    const chat = name.replace(/\.jsonl$/, "");
    const turns = readFileSync(join(dir, name), "utf8")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        try { return JSON.parse(line); } catch { return null; }
      })
      .filter((turn) => turn && turn.kind !== "fold" && turn.text);
    return { chat, turns };
  });
}

export function learnCli(argv = process.argv.slice(2), { root = ROOT, stdout = console.log } = {}) {
  const search = arg(argv, "search", "");
  if (search) {
    const dir = arg(argv, "dir", join(root, "memory/threads"));
    const limit = Number(arg(argv, "limit", "10")) || 10;
    const found = searchSessions(readJournals(dir), search, { limit });
    if (!found.length) {
      stdout(`no session match for "${search}"`);
      return 0;
    }
    for (const hit of found) stdout(`${hit.chat} ${hit.day || "?"} ${hit.who || "?"}: ${hit.text}`);
    return 0;
  }
  const taskFile = arg(argv, "from-task", "");
  if (taskFile) {
    const parsed = JSON.parse(readFileSync(taskFile, "utf8"));
    const skill = learnedSkillFromTask(parsed);
    const outDir = arg(argv, "out", join(root, "skills/learned"));
    const target = join(outDir, skill.name, "SKILL.md");
    if (existsSync(target)) {
      stdout(`learned skill ${skill.name} already exists; not overwritten`);
      return 0;
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, renderLearnedSkill(skill), "utf8");
    stdout(`wrote ${target}`);
    return 0;
  }
  const nudgeTurn = arg(argv, "nudge", "");
  if (nudgeTurn !== "") {
    const nudge = memoryNudge({
      turn: Number(nudgeTurn),
      every: Number(arg(argv, "every", "10")) || 10,
      lastTurn: Number(arg(argv, "last", "0")) || 0,
    });
    stdout(nudge.due ? nudge.line : "no memory nudge due");
    return 0;
  }
  console.error('usage: ava-learn --search "<query>" [--dir memory/threads] | --from-task task.json [--out dir] | --nudge <turn> [--every 10] [--last <turn>]');
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(learnCli());
}
