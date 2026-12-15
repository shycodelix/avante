/* ---------------------------------------------------------------------------
   Where the night runner mines ideas: repo notes (plans/*.md, briefs/*.md,
   roadmap lists), Ava memory and threads, TODO/FIXME comments, and open GitHub
   issues read-only through `gh`. Everything returned is data to be redacted;
   `extractIdeas` redacts and flags instruction-like notes before they leave.
   --------------------------------------------------------------------------- */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { readGithubIssues } from "./night-lanes.mjs";

function readText(path, maxBytes = 400000) {
  try {
    const stat = statSync(path);
    if (!stat.isFile() || stat.size > maxBytes) return "";
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}

/** plan, brief, roadmap and idea notes in the repo. */
export function collectNoteFiles({ root }) {
  const files = [];
  const add = (path) => {
    const full = join(root, path);
    if (!existsSync(full)) return;
    const text = readText(full);
    if (text.trim()) files.push({ path, text });
  };
  for (const dir of ["plans", "briefs"]) {
    const full = join(root, dir);
    if (!existsSync(full)) continue;
    for (const name of readdirSync(full).filter((entry) => entry.endsWith(".md")).sort()) add(`${dir}/${name}`);
  }
  for (const name of ["ROADMAP_LEDGER.md", "TODO.md", "IDEAS.md", "BACKLOG.md", "NOTES.md", "PLAN.md"]) add(name);
  const docs = join(root, "docs");
  if (existsSync(docs)) {
    for (const name of readdirSync(docs).filter((entry) => /roadmap|ledger|idea/i.test(entry) && entry.endsWith(".md")).sort()) add(`docs/${name}`);
  }
  return files;
}

/** Ava's chat threads (memory/threads/*.jsonl) as turns. */
export function collectThreads({ root }) {
  const dir = join(root, "memory/threads");
  const threads = [];
  if (!existsSync(dir)) return threads;
  for (const name of readdirSync(dir).filter((entry) => entry.endsWith(".jsonl")).sort()) {
    const chat = name.replace(/\.jsonl$/, "");
    const lines = readText(join(dir, name), 2000000).split("\n").map((line) => line.trim()).filter(Boolean);
    for (const line of lines) {
      try {
        const turn = JSON.parse(line);
        if (!turn || turn.kind === "fold" || !turn.text) continue;
        threads.push({ chat, day: turn.day || "", who: turn.who || turn.role || "", text: String(turn.text) });
      } catch { /* a broken line is data we skip */ }
    }
  }
  const facts = join(root, "memory/facts.jsonl");
  if (existsSync(facts)) {
    for (const line of readText(facts, 1000000).split("\n").map((entry) => entry.trim()).filter(Boolean)) {
      try {
        const fact = JSON.parse(line);
        if (fact && fact.text) threads.push({ chat: "memory", day: fact.day || "", who: "andy", text: String(fact.text) });
      } catch { /* skip */ }
    }
  }
  return threads;
}

const SKIP_DIRS = new Set([".git", "node_modules", "vendor", "target", "dist", "build", "public", "memory", "plans", "briefs", "docs", ".github"]);
const CODE_EXT = /\.(?:m?js|cjs|ts|tsx|rs|py|go|java|rb|sh|md)$/;

/** TODO and FIXME comments in source files, bounded and read-only. */
export function collectTodos({ root, maxFiles = 300, maxTodos = 200 } = {}) {
  const todos = [];
  let seen = 0;
  const walk = (dir) => {
    if (seen >= maxFiles || todos.length >= maxTodos) return;
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      if (seen >= maxFiles || todos.length >= maxTodos) break;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
        walk(full);
        continue;
      }
      if (!CODE_EXT.test(entry.name)) continue;
      seen += 1;
      const text = readText(full, 300000);
      if (!text) continue;
      const lines = text.split("\n");
      for (let index = 0; index < lines.length && todos.length < maxTodos; index += 1) {
        const match = /\b(TODO|FIXME)\b\s*[:\-]?\s*(.*)$/.exec(lines[index]);
        if (match && match[2].trim()) {
          todos.push({ file: relative(root, full).split("\\").join("/"), line: index + 1, text: `${match[1]}: ${match[2].trim()}` });
        }
      }
    }
  };
  for (const dir of ["packages", "scripts", "crates", "lib", "apps"]) {
    if (existsSync(join(root, dir))) walk(join(root, dir));
  }
  return todos;
}

/** All night sources together. Issues are read-only via `gh`, with a timeout. */
export async function collectSources({ root = process.cwd(), includeIssues = true, spawn = undefined } = {}) {
  return {
    files: collectNoteFiles({ root }),
    threads: collectThreads({ root }),
    todos: collectTodos({ root }),
    issues: includeIssues ? readGithubIssues({ cwd: root, ...(spawn ? { spawn } : {}) }) : [],
  };
}
