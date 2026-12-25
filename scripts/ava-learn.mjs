#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-learn — lessons from finished jobs, Hermes' session search, and the
   lasting ones as rules.

   Existing flags:
     node scripts/ava-learn.mjs --search "drainer" [--dir memory/threads] [--limit 10]
     node scripts/ava-learn.mjs --from-task task.json --out skills/learned
     node scripts/ava-learn.mjs --nudge <turn> [--every 10] [--last <turn>]

   Lessons from jobs:
     node scripts/ava-learn.mjs record --task "…" --asked "…" --worked "…" \
       --failed "…" --rule "…" [--day 2026-12-16] [--lasting] [--queue]
     node scripts/ava-learn.mjs list
     node scripts/ava-learn.mjs tips
     node scripts/ava-learn.mjs promote l-0001
     node scripts/ava-learn.mjs check

   A lesson is short, deduped, redacted and ranked by use. It enters the
   knowledge index as a document and the next prompt as a tip; it is never a
   command. A lasting rule or preference is also appended to
   docs/andrew-rules.md, so Buffy and Freebuff read the same rule.

   `--queue` is the daytime hook: one improvement from this task waits for the
   night runner. Every command reads docs/andrew-rules.md first.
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
import { containsSecret } from "../packages/avante-engine-sdk/src/ava-secrets.js";
import { countLabel } from "../packages/avante-engine-sdk/src/pluralize.js";
import {
  LESSONS_JOURNAL_PATH,
  lessonBlock,
  lessonLines,
  lessonState,
  lessonsForTask,
  markLessonStale,
  parseLessonArgs,
  parseLessonJournal,
  promoteLessonRule,
  recordJobLesson,
  reviewLessons,
} from "../packages/avante-engine-sdk/src/lessons.js";
import {
  IMPROVE_QUEUE_PATH,
  queueFromTaskLesson,
} from "../packages/avante-engine-sdk/src/self-improve.js";
import { ANDREW_RULES_PATH } from "../packages/avante-engine-sdk/src/rules-file.js";
import { readEntryContext, readIf, writeAt } from "./lib/ava-entry.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function arg(argv, name, fallback = "") {
  const at = argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}
const has = (argv, name) => argv.includes(`--${name}`);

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

/** Record one finished job's lesson for any surface. */
export function recordLessonEntry({
  root = ROOT,
  surface = "cli",
  task = "",
  asked = "",
  worked = "",
  failed = "",
  rule = "",
  learned = "",
  source = "",
  appliesTo = "",
  day = "",
  who = "",
  lastingRule = false,
  queue = false,
  secrets = [],
  journalPath = LESSONS_JOURNAL_PATH,
} = {}) {
  const ctx = readEntryContext(root, surface);
  const journal = readIf(root, journalPath, "");
  const out = recordJobLesson({
    journal,
    rulesText: ctx.rulesText,
    task,
    asked,
    worked,
    failed,
    rule,
    learned,
    source,
    appliesTo,
    day: day || new Date().toISOString().slice(0, 10),
    who,
    lastingRule,
    secrets,
    journalPath,
  });
  if (out.journal !== journal) writeAt(root, journalPath, out.journal);
  if (out.ruleAdded) writeAt(root, ANDREW_RULES_PATH, out.rulesText);
  let queued = { queued: false, improvement: null, id: "" };
  if (queue) {
    const queueText = readIf(root, IMPROVE_QUEUE_PATH, "");
    queued = queueFromTaskLesson({ queueText, lesson: out.lesson, day: day || new Date().toISOString().slice(0, 10) });
    if (queued.text !== queueText) writeAt(root, IMPROVE_QUEUE_PATH, queued.text);
  }
  return { ...out, entry: ctx, rulesPath: ctx.rulesPath, rulesPresent: ctx.rulesPresent, queued };
}

export function learnCli(argv = process.argv.slice(2), { root = ROOT, stdout = console.log, stderr = console.error } = {}) {
  if (has(argv, "root")) root = arg(argv, "root", root) || root;
  const ctx = readEntryContext(root, "cli");
  // The old Hermes flags keep working exactly as before.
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

  // The lessons half: record, list, tips, promote, check.
  const valueFlags = new Set(["root", "task", "asked", "worked", "failed", "rule", "learned", "source", "applies", "applies-to", "day", "who", "journal", "days", "as-of", "reason", "limit"]);
  const free = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith("--")) {
      if (valueFlags.has(argv[i].slice(2))) i += 1;
      continue;
    }
    free.push(argv[i]);
  }
  const verb = free[0] || "list";
  const journalPath = arg(argv, "journal", LESSONS_JOURNAL_PATH);
  const journal = readIf(root, journalPath, "");
  if (verb === "record") {
    const task = arg(argv, "task", "") || free.slice(1).join(" ").trim();
    try {
      const out = recordLessonEntry({
        root,
        surface: "cli",
        task,
        asked: arg(argv, "asked", ""),
        worked: arg(argv, "worked", ""),
        failed: arg(argv, "failed", ""),
        rule: arg(argv, "rule", ""),
        learned: arg(argv, "learned", ""),
        source: arg(argv, "source", "") || "cli",
        appliesTo: arg(argv, "applies", arg(argv, "applies-to", "")),
        day: arg(argv, "day", new Date().toISOString().slice(0, 10)),
        who: arg(argv, "who", ""),
        lastingRule: has(argv, "lasting"),
        queue: has(argv, "queue"),
        journalPath,
      });
      stdout(`${out.created ? "saved" : "already saved as"} ${out.lesson.id}: ${out.lesson.learned} (source: ${out.lesson.source}; applies to: ${out.lesson.appliesTo}; date: ${out.lesson.day})${out.ruleAdded ? `; rule added to ${ANDREW_RULES_PATH}` : ""}${out.queued?.queued ? `; queued ${out.queued.id} for the next night` : ""}`);
      return 0;
    } catch (error) {
      stderr(`ava-learn: ${error.message}`);
      return 2;
    }
  }
  if (verb === "teach" || verb === "add") {
    const body = free.slice(1).join(" ").trim();
    const meta = parseLessonArgs(body);
    if (!meta.what) {
      stderr("ava-learn: usage: teach \"<what was learned>\" [--source <where>] [--applies <task>]");
      return 2;
    }
    try {
      const out = recordLessonEntry({
        root,
        surface: "cli",
        task: meta.task || meta.appliesTo || "general",
        learned: meta.what,
        source: meta.source || "cli",
        appliesTo: meta.appliesTo || meta.task || "general",
        day: meta.day || arg(argv, "day", new Date().toISOString().slice(0, 10)),
        who: arg(argv, "who", "cli"),
        journalPath,
      });
      stdout(`${out.created ? "saved" : "already saved as"} ${out.lesson.id}: ${out.lesson.learned} (source: ${out.lesson.source}; applies to: ${out.lesson.appliesTo}; date: ${out.lesson.day})`);
      return 0;
    } catch (error) {
      stderr(`ava-learn: ${error.message}`);
      return 2;
    }
  }
  if (verb === "list") {
    for (const line of lessonLines(lessonState(journal).lessons)) stdout(line);
    stdout(`rules read: ${ctx.rulesPath} (${ctx.rulesPresent ? "present" : "missing"})`);
    return 0;
  }
  if (verb === "tips") {
    const task = arg(argv, "task", "") || free.slice(1).join(" ").trim();
    const block = lessonBlock(journal, task ? { task } : {});
    stdout(block || (task ? `no lesson matched "${task}"` : "no lessons yet: the prompt carries no lesson block"));
    stdout(`rules read: ${ctx.rulesPath}`);
    return 0;
  }
  if (verb === "find" || verb === "match") {
    const task = free.slice(1).join(" ").trim() || arg(argv, "task", "");
    if (!task) {
      stderr('ava-learn: usage: find "<task>"');
      return 2;
    }
    const hits = lessonsForTask(journal, task, { limit: Number(arg(argv, "limit", "5")) || 5 });
    if (!hits.length) stdout(`no lesson matched "${task}"`);
    for (const lesson of hits) stdout(`${lesson.id} · score ${lesson.score.toFixed(2)} · ${lesson.task || lesson.appliesTo}: ${lesson.learned || lesson.rule || lesson.worked}`);
    return 0;
  }
  if (verb === "review") {
    const days = Number(arg(argv, "days", "90")) || 90;
    const asOf = arg(argv, "as-of", new Date().toISOString().slice(0, 10));
    const candidates = reviewLessons(journal, { asOf, olderThanDays: days });
    if (!candidates.length) stdout(`no stale candidates (nothing older than ${days} days)`);
    for (const lesson of candidates) stdout(`${lesson.id} · ${countLabel(lesson.ageDays, "day")} old · ${lesson.task || lesson.appliesTo}: ${lesson.learned || lesson.rule || lesson.worked}`);
    stdout("mark one stale with: ava-learn stale <id> [reason]");
    return 0;
  }
  if (verb === "stale") {
    const id = free[1] || "";
    const reason = free.slice(2).join(" ").trim() || arg(argv, "reason", "") || "marked stale by review";
    try {
      const out = markLessonStale(journal, id, { day: arg(argv, "day", new Date().toISOString().slice(0, 10)), reason });
      if (out.text !== journal) writeAt(root, journalPath, out.text);
      stdout(`${out.created ? "marked stale" : "already stale"} ${id}: ${out.lesson.learned || out.lesson.task}`);
      return 0;
    } catch (error) {
      stderr(`ava-learn: ${error.message}`);
      return 2;
    }
  }
  if (verb === "promote") {
    const id = free[1] || "";
    const lesson = lessonState(journal).byId.get(id);
    if (!lesson) {
      stderr(`ava-learn: no lesson ${id || "(none)"}`);
      return 2;
    }
    const out = promoteLessonRule(ctx.rulesText, lesson);
    if (!out.added) {
      stderr(`ava-learn: ${out.reason}`);
      return out.reason === "already in docs/andrew-rules.md" ? 0 : 2;
    }
    writeAt(root, ANDREW_RULES_PATH, out.text);
    stdout(`promoted ${id}: ${out.line}`);
    return 0;
  }
  if (verb === "check") {
    try {
      parseLessonJournal(journal);
    } catch (error) {
      stderr(`ava-learn: ${error.message}`);
      return 1;
    }
    if (containsSecret(journal, [])) {
      stderr("ava-learn: a secret shape is in the lesson journal");
      return 1;
    }
    stdout(`lessons: ${lessonState(journal).lessons.length} lesson(s), no secrets; rules read: ${ctx.rulesPresent ? "yes" : "no"}`);
    return 0;
  }
  stderr('usage: ava-learn --search "<query>" | --from-task task.json | --nudge <turn> | record --task "…" [--learned …] [--source …] [--applies …] [--worked …] [--failed …] [--rule …] [--lasting] [--queue] | teach "<what>" [--source …] [--applies …] | list | tips [--task …] | find "<task>" | review [--days 90] | stale <id> [reason] | promote <id> | check');
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(learnCli());
}
