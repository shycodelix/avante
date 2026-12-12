#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check-motion — the motion gate.

   Usage:
     node scripts/check-motion.mjs <dir> [<dir> ...]          # fail on findings
     node scripts/check-motion.mjs <dir> --report             # print, exit 0
     node scripts/check-motion.mjs <dir> --changed[=<rev>]    # only what a commit touched
     node scripts/check-motion.mjs <dir> --guard <file>       # a stylesheet that carries the guard
     node scripts/check-motion.mjs <dir> --json               # machine-readable

   Three rules, and each one is a bug that shipped somewhere:

     animated-layout-property        `transition: width` is a reflow per frame.
     media-downscale                 a picture or a canvas drawn below its own
                                     resolution, or a pixel ratio capped by hand.
     hardcoded-timing                a duration typed as a number in a
                                     component, instead of read from the tokens.

   Motion policy: motion plays for everyone. There is no
   `animation-without-reduced-motion` rule, because nothing is reduced.

   The rules live in `packages/avante-engine/src/design/motion-gate.js`, beside
   the design lint and sharing its finding shape, so a consumer that vendors
   that one file runs the same list. This script is the walk, the options and
   the exit code; it holds no rules of its own.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { MOTION_RULES, formatFindings, lintMotionFiles } from "../packages/avante-engine/src/design/motion-gate.js";

const EXTENSIONS = /\.(css|js|jsx|ts|tsx)$/;
// Skip by folder name, not by full path: a checkout can live inside a folder
// called `.consumers`, and its own `app/` is exactly what we want.
const SKIP = /^(node_modules|\.next|out|\.git|target|patches|qa-reports|dist|build)$/;

const args = process.argv.slice(2);
const json = args.includes("--json");
const report = args.includes("--report");
const changedAt = args.findIndex((arg) => arg === "--changed" || arg.startsWith("--changed="));
const changed = changedAt >= 0;
const changedRev = changed && args[changedAt].includes("=") ? args[changedAt].split("=")[1] : "HEAD~1";

const guards = [];
const roots = [];
for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === "--guard") {
    if (!args[i + 1]) {
      console.error("check-motion: --guard needs a file");
      process.exit(2);
    }
    guards.push(args[i + 1]);
    i += 1;
  } else if (!arg.startsWith("--")) {
    roots.push(arg);
  }
}

if (roots.length === 0) {
  console.error("check-motion: give at least one directory");
  process.exit(2);
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.test(name)) continue;
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, files);
    else if (EXTENSIONS.test(name) && stat.size < 400_000) files.push(full);
  }
  return files;
}

/**
 * The files one commit touched, relative to the repo root. `--changed` is how a
 * tree that predates these rules adopts them: the gate holds the new commit and
 * says nothing about the history it inherited. A tree without git — a tarball, a
 * vendored copy — falls back to the whole walk and says so.
 */
function changedPaths(rev) {
  try {
    const out = execFileSync("git", ["diff", "--name-only", "--diff-filter=ACMR", rev, "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return new Set(out.split("\n").filter(Boolean));
  } catch {
    console.log(`check-motion: no git answer for ${rev}; checking every file`);
    return null;
  }
}

const touched = changed ? changedPaths(changedRev) : null;
const all = roots.flatMap((root) => walk(resolve(root)));
const picked = touched
  ? all.filter((file) => touched.has(relative(process.cwd(), file).split("\\").join("/")))
  : all;

const files = picked.map((file) => ({ file: relative(process.cwd(), file), source: readFileSync(file, "utf8") }));
const results = lintMotionFiles(files, { guards });
const total = results.reduce((sum, entry) => sum + entry.findings.length, 0);

if (json) {
  console.log(JSON.stringify({ scope: changed ? changedRev : "all", files: files.length, findings: total, results }, null, 2));
} else if (total === 0) {
  console.log(`check-motion: ${files.length} files, no findings${changed ? ` (${changedRev}..HEAD)` : ""}`);
} else {
  console.log(formatFindings(results));
  console.log(`\ncheck-motion: ${total} finding(s) in ${results.length} of ${files.length} files`);
  console.log(`rules: ${MOTION_RULES.map((rule) => rule.id).join(", ")}`);
  if (report) console.log("check-motion: --report, so this is not a failure");
}

process.exit(!report && total > 0 ? 1 : 0);
