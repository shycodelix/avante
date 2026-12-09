#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   design-lint — run the engine's design rules over a tree.

   Usage:
     node scripts/design-lint.mjs <dir> [<dir> ...]      # report, exit 0
     node scripts/design-lint.mjs <dir> --strict         # exit 1 on any finding
     node scripts/design-lint.mjs <dir> --json           # machine-readable

   The rules live in `packages/avante-engine/src/design/lint.js`, so the site,
   the desk and the two other consumers all run the same list.
   --------------------------------------------------------------------------- */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { formatFindings, lintFiles } from "../packages/avante-engine/src/design/lint.js";

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const json = args.includes("--json");
const roots = args.filter((arg) => !arg.startsWith("--"));
const EXTENSIONS = /\.(css|js|jsx|ts|tsx)$/;
// Skip by folder name, not by full path: a checkout can live inside a
// folder called `.consumers`, and its own `app/` is exactly what we want.
const SKIP = /^(node_modules|\.next|out|\.git|target|patches|qa-reports)$/;

if (roots.length === 0) {
  console.error("design-lint: give at least one directory");
  process.exit(2);
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (SKIP.test(name)) continue;
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, files);
    else if (EXTENSIONS.test(name) && stat.size < 400_000) files.push(full);
  }
  return files;
}

const files = roots.flatMap((root) => walk(resolve(root))).map((file) => ({ file: relative(process.cwd(), file), source: readFileSync(file, "utf8") }));
const results = lintFiles(files);
const total = results.reduce((sum, entry) => sum + entry.findings.length, 0);

if (json) {
  console.log(JSON.stringify({ files: files.length, findings: total, results }, null, 2));
} else if (total === 0) {
  console.log(`design-lint: ${files.length} files, no findings`);
} else {
  console.log(formatFindings(results));
  console.log(`\ndesign-lint: ${total} finding(s) in ${results.length} of ${files.length} files`);
}

process.exit(strict && total > 0 ? 1 : 0);
