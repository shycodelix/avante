#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   changelog — the release notes are derived from the commits, not remembered.

     node scripts/changelog.mjs            print the notes
     node scripts/changelog.mjs --write    rewrite CHANGELOG.md
     node scripts/changelog.mjs --check    fail if a feat/fix commit is missing
     node scripts/changelog.mjs --write --tag v0.2.0   name the release section

   A changelog that is written by hand is a changelog that is wrong. The `--check`
   form is what CI runs: it reads `git log`, and fails when a `feat`, `fix` or
   `perf` subject is on master but not in the file. Everything else (build, docs,
   chore) is listed when the file is written but never gates a release.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = join(ROOT, "CHANGELOG.md");
const args = process.argv.slice(2);
const WRITE = args.includes("--write");
const CHECK = args.includes("--check");
// `--tag <name>` labels the section with a release instead of "Unreleased". The
// check form ignores it: a tag is a label on the file, not a membership test.
const tagIndex = args.indexOf("--tag");
const TAG = tagIndex >= 0 ? args[tagIndex + 1] : undefined;

/** Sections, in the order a reader wants them. */
const SECTIONS = [
  { kind: "feat", title: "Features", gated: true },
  { kind: "fix", title: "Fixes", gated: true },
  { kind: "perf", title: "Performance", gated: true },
  { kind: "refactor", title: "Refactors", gated: false },
  { kind: "build", title: "Build", gated: false },
  { kind: "docs", title: "Documentation", gated: false },
  { kind: "test", title: "Tests", gated: false },
  { kind: "chore", title: "Chores", gated: false },
];

function subjects() {
  try {
    return execFileSync("git", ["log", "--pretty=format:%H%x1f%s"], { cwd: ROOT, encoding: "utf8" })
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [hash, subject] = line.split("\x1f");
        return { hash: hash.slice(0, 7), subject: subject ?? "" };
      });
  } catch {
    return [];
  }
}

function classify(entry) {
  const match = entry.subject.match(/^(\w+)(?:\([^)]+\))?!?:\s*(.+)$/);
  if (!match) return { kind: null, text: entry.subject };
  return { kind: match[1], text: match[2] };
}

const entries = subjects().map((entry) => ({ ...entry, ...classify(entry) }));

if (CHECK) {
  if (!existsSync(FILE)) {
    console.error("changelog — CHANGELOG.md is missing; run `npm run changelog -- --write`");
    process.exit(1);
  }
  const text = readFileSync(FILE, "utf8");
  // The tip commit is the one being written right now, so it cannot yet be in
  // the file it is updating. Everything below it must be.
  const settled = entries.slice(1);
  const missing = settled.filter(
    (entry) => SECTIONS.some((section) => section.gated && section.kind === entry.kind) && !text.includes(entry.text),
  );
  if (missing.length) {
    console.error(`changelog — ${missing.length} release commit${missing.length === 1 ? "" : "s"} not in CHANGELOG.md:`);
    for (const entry of missing) console.error(`  ✖ ${entry.hash} ${entry.kind}: ${entry.text}`);
    console.error("  Run `npm run changelog -- --write` and commit the result.");
    process.exit(1);
  }
  console.log(`changelog ok: ${entries.length} commits, every release note is present`);
  process.exit(0);
}

const total = entries.length;
const lines = ["# Changelog", "", "Generated from conventional commits by `npm run changelog -- --write`.", ""];
lines.push(`## ${TAG || "Unreleased"}`, "");

let written = 0;
for (const section of SECTIONS) {
  const matching = entries.filter((entry) => entry.kind === section.kind);
  if (matching.length === 0) continue;
  lines.push(`### ${section.title}`, "");
  for (const entry of matching) lines.push(`- ${entry.text} (${entry.hash})`);
  lines.push("");
  written += matching.length;
}

if (written === 0) lines.push("No conventional commits yet.", "");
lines.push(`<!-- ${total} commits scanned -->`, "");

const text = lines.join("\n");

if (WRITE) {
  writeFileSync(FILE, text);
  console.log(`changelog: wrote ${written} entries from ${total} commits`);
} else {
  process.stdout.write(text);
}
