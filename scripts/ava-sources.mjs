#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-sources — the files a project depends on, copied where they cannot move.

     node scripts/ava-sources.mjs --add avante docs/ava-handoff.md
     node scripts/ava-sources.mjs --list avante
     node scripts/ava-sources.mjs --remove avante a1b2c3d4e5f6
     node scripts/ava-sources.mjs --check

   A file is copied to `memory/sources/<project>/<sha256>-<name>` and its bytes
   and sha256 are recorded at add time. The caps are 10 MB a file and 50 a
   project, and both fail with the number instead of skipping a file.

   A source is data. This script never runs one and never reads one as an
   instruction.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  MAX_SOURCE_BYTES, PROJECTS_PATH, SOURCES_DIR, addSource, displayName, projectState, removeSource,
  resolveProject, sourceFileName,
} from "../packages/avante-engine-sdk/src/projects.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const STORE = join(ROOT, PROJECTS_PATH);

const readStore = () => (existsSync(STORE) ? readFileSync(STORE, "utf8") : "");
const save = (text) => {
  mkdirSync(dirname(STORE), { recursive: true });
  writeFileSync(STORE, text, "utf8");
};
const sha256Of = (buffer) => createHash("sha256").update(buffer).digest("hex");

function fail(reason) {
  console.error(`ava-sources: ${reason}`);
  process.exit(1);
}

function wordsAfter(argv, name) {
  const at = argv.indexOf(name);
  const out = [];
  for (let i = at + 1; at >= 0 && i < argv.length && !argv[i].startsWith("--"); i += 1) out.push(argv[i]);
  return out;
}

function add(argv) {
  const [project, ...paths] = wordsAfter(argv, "--add");
  if (!project || !paths.length) fail("usage: --add <project> <path...>");
  let text = readStore();
  const found = resolveProject(text, project);
  if (found.error) fail(found.error);
  let added = 0;
  for (const path of paths) {
    const from = join(ROOT, path);
    if (!existsSync(from) || !statSync(from).isFile()) fail(`no such file ${path}`);
    const size = statSync(from).size;
    if (size > MAX_SOURCE_BYTES) fail(`${path} is ${size} bytes, over the ${MAX_SOURCE_BYTES}-byte (10 MB) cap; nothing was copied`);
    const sha256 = sha256Of(readFileSync(from));
    const folder = join(ROOT, SOURCES_DIR, found.project.id);
    mkdirSync(folder, { recursive: true });
    const name = sourceFileName(sha256, path);
    const stored = join(SOURCES_DIR, found.project.id, name);
    const out = addSource(text, found.project.id, { path: stored, bytes: size, sha256, name: path });
    if (!out.created) fail(`${path}: ${out.reason}`);
    copyFileSync(from, join(ROOT, stored));
    text = out.text;
    save(text);
    console.log(`ava-sources: ${out.reason} -> ${stored}`);
    added += 1;
  }
  console.log(`ava-sources: ${added} file(s) added to ${found.project.name}; they are data, never run`);
}

function list(project) {
  const found = resolveProject(readStore(), project);
  if (found.error) fail(found.error);
  const entry = found.project;
  console.log(`${entry.name} · ${entry.sources.length} source(s) of at most ${MAX_SOURCE_BYTES} bytes each`);
  for (const source of entry.sources) console.log(`- ${source.id} · ${displayName(source)} · ${source.path} · ${source.bytes} B · sha ${source.sha256.slice(0, 12)}`);
  if (!entry.sources.length) console.log("none yet");
}

function remove(project, id) {
  const out = removeSource(readStore(), project, id);
  if (!out.created) fail(out.reason);
  save(out.text);
  console.log(`ava-sources: ${out.reason}; the stored copy is left on disk`);
}

/** Every stored file against the bytes and sha256 the store recorded. */
function check(only = "") {
  const text = readStore();
  const projects = only ? (() => {
    const found = resolveProject(text, only);
    if (found.error) fail(found.error);
    return [found.project];
  })() : projectState(text);
  const problems = [];
  let files = 0;
  for (const project of projects) {
    for (const source of project.sources) {
      files += 1;
      const path = join(ROOT, source.path);
      if (!existsSync(path)) {
        problems.push(`${project.name}/${source.id}: ${source.path} is missing`);
        continue;
      }
      const buffer = readFileSync(path);
      if (buffer.length !== source.bytes) problems.push(`${project.name}/${source.id}: ${source.path} is ${buffer.length} bytes, the store says ${source.bytes}`);
      const sha256 = sha256Of(buffer);
      if (sha256 !== source.sha256) problems.push(`${project.name}/${source.id}: ${source.path} has sha ${sha256.slice(0, 12)}, the store says ${source.sha256.slice(0, 12)}`);
    }
  }
  for (const problem of problems) console.error(`ava-sources: ${problem}`);
  if (problems.length) return 1;
  console.log(`ava-sources: ${files} source file(s) match the bytes and the sha256 in the store`);
  return 0;
}

const argv = process.argv.slice(2);
if (argv.includes("--add")) add(argv);
else if (argv.includes("--list")) list(wordsAfter(argv, "--list").join(" "));
else if (argv.includes("--remove")) {
  const [project, id] = wordsAfter(argv, "--remove");
  remove(project, id);
} else if (argv.includes("--check")) {
  process.exit(check(wordsAfter(argv, "--check").join(" ")));
} else {
  console.error("usage: ava-sources --add <project> <path...> | --list <project> | --remove <project> <id> | --check [project]");
  process.exit(2);
}
