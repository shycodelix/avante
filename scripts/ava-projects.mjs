#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-projects — what the work lives in.

     node scripts/ava-projects.mjs --add avante --mode code --repo https://…
             --branch master --where "this repo"
     node scripts/ava-projects.mjs --rename main "the engine"
     node scripts/ava-projects.mjs --archive main
     node scripts/ava-projects.mjs --restore main
     node scripts/ava-projects.mjs --list [--all]
     node scripts/ava-projects.mjs --show avante
     node scripts/ava-projects.mjs --check
     node scripts/ava-projects.mjs "/project avante"

   The store is `memory/projects.jsonl`, append-only, and the last line wins per
   field. A project is never created by looking it up: `--show nope` fails.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  PROJECTS_PATH, addProject, archiveProject, checkProjects, describeProject, liveProjects, projectCommand,
  projectState, removeSource, renameProject, resolveProject, restoreProject,
} from "../packages/avante-engine-sdk/src/projects.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const STORE = join(ROOT, PROJECTS_PATH);

export function readStore(root = ROOT) {
  const path = join(root, PROJECTS_PATH);
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

function save(text, root = ROOT) {
  const path = join(root, PROJECTS_PATH);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, "utf8");
}

const VALUE_FLAGS = new Set(["add", "rename", "archive", "restore", "show", "mode", "where", "branch", "repo", "remove"]);
const has = (name) => process.argv.includes(`--${name}`);
function arg(name, fallback = "") {
  const at = process.argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = process.argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}
/** The words after a flag, up to the next flag. */
function wordsAfter(name) {
  const at = process.argv.indexOf(`--${name}`);
  const out = [];
  for (let i = at + 1; at >= 0 && i < process.argv.length && !process.argv[i].startsWith("--"); i += 1) out.push(process.argv[i]);
  return out;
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

function fail(reason, code = 1) {
  console.error(`ava-projects: ${reason}`);
  process.exit(code);
}

function main() {
  const text = readStore();

  if (has("add")) {
    const name = arg("add") || freeArgs()[0];
    const out = addProject(text, { id: name, name, mode: arg("mode", "code"), where: arg("where"), branch: arg("branch"), repo: arg("repo") });
    if (!out.created) fail(out.reason);
    save(out.text);
    console.log(`ava-projects: ${out.reason}`);
    return 0;
  }

  if (has("rename")) {
    const [query, ...rest] = wordsAfter("rename");
    const out = renameProject(text, query, rest.join(" "));
    if (!out.created) fail(out.reason);
    save(out.text);
    console.log(`ava-projects: ${out.reason}`);
    return 0;
  }

  if (has("archive") || has("restore")) {
    const archiving = has("archive");
    const query = arg(archiving ? "archive" : "restore");
    const out = archiving ? archiveProject(text, query) : restoreProject(text, query);
    if (!out.created) fail(out.reason);
    save(out.text);
    console.log(`ava-projects: ${out.reason}; its sources stay on disk`);
    return 0;
  }

  if (has("show")) {
    const found = resolveProject(text, arg("show"));
    if (found.error) fail(found.error);
    console.log(describeProject(found.project));
    return 0;
  }

  if (has("check")) {
    const problems = checkProjects(text);
    for (const problem of problems) console.error(`ava-projects: ${problem}`);
    if (problems.length) return 1;
    const live = liveProjects(text).length;
    console.log(`ava-projects: ${live} live project(s), ${projectState(text).length} in the store, the caps hold`);
    return 0;
  }

  if (has("list")) {
    const entries = liveProjects(text, { all: has("all") });
    if (!entries.length) console.log(has("all") ? "no projects yet" : "no live projects; --all shows the archived ones");
    for (const project of entries) {
      console.log(`${project.name} · ${project.mode}${project.repo ? ` · ${project.repo}` : ""}${project.branch ? ` · ${project.branch}` : ""} · ${project.sources.length} source(s)${project.archived ? " · archived" : ""}`);
    }
    return 0;
  }

  // The Telegram text: `/project <name>` and `/sources <name>`.
  const said = freeArgs().join(" ");
  if (said) {
    console.log(projectCommand(said, { text }).reply);
    return 0;
  }

  console.error('usage: ava-projects --add <name> [--mode code|chat] [--repo u] [--branch b] [--where w] | --rename <name> <title> | --archive | --restore | --list [--all] | --show <name> | --check | "/project <name>"');
  return 2;
}

process.exit(main());
