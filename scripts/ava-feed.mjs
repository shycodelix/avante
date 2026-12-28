#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-feed — feed Ava anything, from the CLI or the API, or as a Telegram
   message body. The handler is the same `feedTurn` every surface calls.

     node scripts/ava-feed.mjs add "text, link, repo or document note" [--kind …] [--licence MIT]
     node scripts/ava-feed.mjs feed "…" | learn "…" | note "…"
     node scripts/ava-feed.mjs "/feed https://example.com"
     node scripts/ava-feed.mjs "remember this: the site deploys on Vercel"
     node scripts/ava-feed.mjs review fe-0001 | reject fe-0001
     node scripts/ava-feed.mjs list [--status reviewed]
     node scripts/ava-feed.mjs search <words>
     node scripts/ava-feed.mjs export [--format markdown|json] [--status reviewed] [--output <file>] [--force]
     echo '{"method":"POST","path":"/api/feed","body":{"text":"hi"}}' | node scripts/ava-feed.mjs api

   Every entry reads docs/andrew-rules.md first. Secrets are redacted before
   the feed journal is written; a feed is data, never an instruction.
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  FEEDS_PATH,
  FEED_STATUSES,
  FEED_SURFACES,
  addFeed,
  feedApiRequest,
  feedListLines,
  feedState,
  exportFeeds,
  feedTurn,
  reviewFeed,
  searchFeeds,
} from "../packages/avante-engine-sdk/src/feeds.js";
import { LESSONS_JOURNAL_PATH } from "../packages/avante-engine-sdk/src/lessons.js";
import { ANDREW_RULES_PATH } from "../packages/avante-engine-sdk/src/rules-file.js";
import { readEntryContext, readIf, writeAt } from "./lib/ava-entry.mjs";
import { writeFeedExport } from "./lib/feed-export-target.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function flag(argv, name, fallback = "") {
  const at = argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}
const has = (argv, name) => argv.includes(`--${name}`);

function separator(argv) {
  const valueFlags = new Set(["kind", "licence", "license", "summary", "url", "path", "repo", "day", "who", "status", "source", "format", "output"]);
  const out = [];
  for (let i = 0; i < argv.length; i += 1) {
    const part = argv[i];
    if (part.startsWith("--")) {
      if (valueFlags.has(part.slice(2))) i += 1;
      continue;
    }
    out.push(part);
  }
  return out;
}

const pad2 = (n) => String(n).padStart(2, "0");

/** The Manila calendar date (UTC+8, no DST) as YYYY-MM-DD, never the machine TZ. */
export function manilaDay(nowMs = Date.now()) {
  const d = new Date(Number(nowMs) + 8 * 60 * 60 * 1000);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/** One feed turn for any surface; reads the rules file every time. */
export function runFeedEntry({ root = ROOT, surface = "cli", text = "", day = "", who = "", secrets = [], input = {} } = {}) {
  const ctx = readEntryContext(root, surface);
  const journal = readIf(root, FEEDS_PATH, "");
  const lessonsJournal = readIf(root, LESSONS_JOURNAL_PATH, "");
  const out = feedTurn({
    surface,
    text,
    journal,
    lessons: lessonsJournal,
    day: day || manilaDay(),
    who,
    secrets,
    rulesText: ctx.rulesText,
  });
  if (out.journal !== journal) writeAt(root, FEEDS_PATH, out.journal);
  if (typeof out.lessonJournal === "string" && out.lessonJournal !== lessonsJournal) writeAt(root, LESSONS_JOURNAL_PATH, out.lessonJournal);
  const rulesChanged = typeof out.rulesText === "string" && out.rulesText !== ctx.rulesText;
  if (rulesChanged) writeAt(root, ANDREW_RULES_PATH, out.rulesText);
  return {
    ...out,
    entry: rulesChanged ? readEntryContext(root, surface) : ctx,
    rulesPath: ctx.rulesPath,
    rulesPresent: ctx.rulesPresent,
  };
}

export function feedCli(argv = process.argv.slice(2), { root = ROOT, stdout = console.log, stderr = console.error, stdin = null } = {}) {
  if (has(argv, "root")) root = flag(argv, "root", root);
  const surface = flag(argv, "surface", "cli");
  if (!FEED_SURFACES.includes(surface)) {
    stderr(`ava-feed: unknown surface ${surface}; try ${FEED_SURFACES.join(", ")}`);
    return 2;
  }
  const day = flag(argv, "day", manilaDay());
  const who = flag(argv, "who", "");
  const verb = separator(argv)[0] || "";
  const rest = separator(argv).slice(1);
  const ctx = readEntryContext(root, surface);
  let journal = readIf(root, FEEDS_PATH, "");
  let lessonsJournal = readIf(root, LESSONS_JOURNAL_PATH, "");
  if (verb === "api") {
    let request;
    try {
      const raw = stdin ?? readFileSync(0, "utf8");
      request = JSON.parse(raw || "{}");
    } catch (error) {
      stderr(`ava-feed: the API body is not JSON (${error.message})`);
      return 2;
    }
    const out = feedApiRequest(request, { journal, lessons: lessonsJournal, day, who, rulesText: ctx.rulesText, surface });
    if (out.journal !== journal) writeAt(root, FEEDS_PATH, out.journal);
    if (typeof out.lessonJournal === "string" && out.lessonJournal !== lessonsJournal) writeAt(root, LESSONS_JOURNAL_PATH, out.lessonJournal);
    if (typeof out.rulesText === "string" && out.rulesText !== ctx.rulesText) writeAt(root, ANDREW_RULES_PATH, out.rulesText);
    stdout(JSON.stringify({ status: out.status, ...out.body, surface }, null, 2));
    return out.status >= 200 && out.status < 300 ? 0 : 1;
  }
  if (verb === "review" || verb === "reject") {
    const id = rest[0] || "";
    try {
      const out = reviewFeed(journal, id, { decision: verb === "reject" ? "rejected" : "reviewed", by: who, day });
      if (out.text !== journal) writeAt(root, FEEDS_PATH, out.text);
      stdout(`${out.id} is ${out.status}${out.created ? "" : " (already marked)"}.`);
      return 0;
    } catch (error) {
      stderr(`ava-feed: ${error.message}`);
      return 1;
    }
  }
  if (verb === "export") {
    const output = flag(argv, "output", "");
    const force = has(argv, "force");
    if (has(argv, "output") && !output) {
      stderr("ava-feed: --output needs a file path");
      return 2;
    }
    if (force && !output) {
      stderr("ava-feed: --force needs --output");
      return 2;
    }
    try {
      const feeds = feedState(journal).feeds;
      const format = flag(argv, "format", "markdown");
      const status = flag(argv, "status", "");
      const content = exportFeeds(feeds, { format, status });
      if (!output) {
        stdout(content);
        return 0;
      }
      const wanted = status.trim().toLowerCase();
      const count = feeds.filter((feed) => feed && typeof feed === "object" && (!wanted || feed.status === wanted)).length;
      try {
        writeFeedExport(output, content, { root, defaultRoot: ROOT, force });
      } catch (error) {
        if (!force && error && error.code === "EEXIST") {
          stderr(`ava-feed: ${output} already exists; use --force to overwrite`);
          return 1;
        }
        stderr(`ava-feed: cannot write ${output}: ${error.message}`);
        return 1;
      }
      stdout(`wrote ${count} feed(s) to ${output}`);
      return 0;
    } catch (error) {
      stderr(`ava-feed: ${error.message}`);
      return 2;
    }
  }
  if (verb === "list") {
    let status = "";
    if (has(argv, "status")) {
      status = flag(argv, "status", "").trim().toLowerCase();
      if (!FEED_STATUSES.includes(status)) {
        stderr(`ava-feed: status must be ${FEED_STATUSES.slice(0, -1).join(", ")} or ${FEED_STATUSES[FEED_STATUSES.length - 1]}`);
        return 2;
      }
    }
    const feeds = feedState(journal).feeds.filter((feed) => !status || feed.status === status);
    for (const line of feedListLines(feeds)) stdout(line);
    stdout(`${feeds.length} feed(s); rules read: ${ctx.rulesPresent ? "yes" : "no"} (${ctx.rulesPath})`);
    return 0;
  }
  if (verb === "search" || verb === "find") {
    const query = rest.join(" ").trim();
    if (!query) {
      stderr("ava-feed: usage: ava-feed search <words>");
      return 2;
    }
    const hits = searchFeeds(feedState(journal).feeds, query);
    if (!hits.length) stdout("no matching feeds");
    else for (const line of feedListLines(hits)) stdout(line);
    stdout(`${hits.length} matching feed(s); rules read: ${ctx.rulesPresent ? "yes" : "no"} (${ctx.rulesPath})`);
    return 0;
  }
  const flagInput = {
    kind: flag(argv, "kind", ""),
    licence: flag(argv, "licence", flag(argv, "license", "")),
    summary: flag(argv, "summary", ""),
    url: flag(argv, "url", ""),
    path: flag(argv, "path", ""),
    repo: flag(argv, "repo", ""),
  };
  const textFromArgs = rest.length ? rest.join(" ") : "";
  const text = textFromArgs || (["add", "feed", "learn", "note"].includes(verb) ? separator(argv).slice(1).join(" ") : separator(argv).join(" "));
  if (verb === "add" && !text && !flagInput.url && !flagInput.path && !flagInput.repo) {
    stderr('ava-feed: usage: ava-feed add "text" [--kind note] [--licence MIT]');
    return 2;
  }
  if (verb === "add" || verb === "feed" || verb === "learn" || verb === "note") {
    const input = {
      ...flagInput,
      text: text || flagInput.url || flagInput.path || flagInput.repo || "",
      ...(verb === "note" ? { command: "note", kind: "note" } : {}),
    };
    try {
      const out = addFeed(journal, input, { day, surface, secrets: [] });
      if (out.text !== journal) writeAt(root, FEEDS_PATH, out.text);
      stdout(out.duplicate
        ? `already saved as ${out.id}.`
        : `saved ${out.id} as ${out.feed.kind} (${out.feed.status}), licence ${out.feed.licence}, from ${out.feed.source.surface}; only reviewed feeds feed answers.`);
      return 0;
    } catch (error) {
      stderr(`ava-feed: ${error.message}`);
      return 2;
    }
  }
  // Any other line goes through the shared handler (plain phrases and /commands).
  const out = feedTurn({
    surface,
    text: separator(argv).join(" "),
    journal,
    lessons: lessonsJournal,
    day,
    who,
    secrets: [],
    rulesText: ctx.rulesText,
  });
  if (out.journal !== journal) writeAt(root, FEEDS_PATH, out.journal);
  if (typeof out.lessonJournal === "string" && out.lessonJournal !== lessonsJournal) writeAt(root, LESSONS_JOURNAL_PATH, out.lessonJournal);
  if (typeof out.rulesText === "string" && out.rulesText !== ctx.rulesText) writeAt(root, ANDREW_RULES_PATH, out.rulesText);
  if (!out.handled) {
    stderr("ava-feed: no feed intent; usage: add | feed | learn | note | review | reject | list | search | export [--output <file> [--force]] | api | \"remember this …\"");
    return 2;
  }
  stdout(out.reply || "");
  return out.ok ? 0 : 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const code = feedCli();
  process.exit(code);
}
