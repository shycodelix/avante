#!/usr/bin/env node
/**
 * First-load JavaScript per prerendered route, measured from the built HTML.
 *
 * Reads the `<script src="/_next/static/...">` tags that the build actually wrote
 * into each page and sums their file sizes. That is exactly what the browser
 * downloads before the page is interactive, and it works with Turbopack builds,
 * which no longer emit `app-build-manifest.json`.
 *
 * Dynamic routes (those that read searchParams) are not prerendered, so they are
 * reported separately rather than guessed at.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { gzipSync } from "node:zlib";

const root = process.cwd();
const nextDir = join(root, ".next");
const appDir = join(nextDir, "server", "app");

// Budget is on the gzipped transfer size, which is what a browser actually
// downloads; raw bytes are printed for context only.
const BUDGET_KB = Number(process.env.JS_BUDGET_KB ?? 240);

function htmlFiles() {
  try {
    return execFileSync("find", [appDir, "-name", "*.html"], { encoding: "utf8" })
      .trim()
      .split("\n")
      .filter(Boolean);
  } catch {
    return [];
  }
}

const files = htmlFiles();
if (files.length === 0) {
  console.error("analyze-bundle: no prerendered HTML found — run `npm run build` first");
  process.exit(1);
}

const sizeCache = new Map();
function sizeOf(src) {
  if (sizeCache.has(src)) return sizeCache.get(src);
  let raw = 0;
  let gzip = 0;
  try {
    const file = join(nextDir, src.replace(/^\/_next\//, ""));
    const contents = readFileSync(file);
    raw = contents.length;
    gzip = gzipSync(contents, { level: 9 }).length;
  } catch {
    raw = 0;
    gzip = 0;
  }
  const result = { raw, gzip };
  sizeCache.set(src, result);
  return result;
}

const rows = files
  .map((file) => {
    const html = readFileSync(file, "utf8");
    const srcs = [...html.matchAll(/src="(\/_next\/static\/[^"]+\.js)"/g)].map(
      (match) => match[1],
    );
    const unique = [...new Set(srcs)];
    const sizes = unique.map(sizeOf);
    const gzip = sizes.reduce((total, size) => total + size.gzip, 0);
    const raw = sizes.reduce((total, size) => total + size.raw, 0);
    const route =
      "/" +
      relative(appDir, file)
        .replace(/\.html$/, "")
        .replace(/\/?index$/, "")
        .replace(/\\/g, "/");
    return { route: route === "/" ? "/" : route, gzip, raw, chunks: unique.length };
  })
  .sort((a, b) => b.gzip - a.gzip);

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`;

console.log(`First-load JS on prerendered routes (gzip, budget ${BUDGET_KB} kB)\n`);
for (const row of rows) {
  const flag = row.gzip / 1024 > BUDGET_KB ? "OVER" : "ok  ";
  console.log(
    `${flag}  ${kb(row.gzip).padStart(9)} gz  ${kb(row.raw).padStart(9)} raw  ${row.route}`,
  );
}

const total = rows.reduce((sum, row) => sum + row.gzip, 0);
console.log(
  `\n${rows.length} prerendered routes · mean ${kb(total / rows.length)} gz · heaviest ${kb(rows[0].gzip)} gz`,
);
console.log(
  "Dynamic (filter/search) routes stream the same shared chunks and are not listed.",
);

const overBudget = rows.filter((row) => row.gzip / 1024 > BUDGET_KB);
if (overBudget.length > 0) {
  console.error(`\n${overBudget.length} route(s) over the ${BUDGET_KB} kB budget.`);
  process.exit(1);
}
console.log("\nAll prerendered routes within budget.");
