/**
 * Client JS budget.
 *
 * Measures the gzipped JavaScript Next wrote to `.next/static/chunks` — every
 * chunk a client can be sent, including lazily loaded ones — and compares the
 * total and the largest single chunk against `docs/js-budgets.json`.
 *
 * It measures a build, so it must run after `npm run build`. With no build
 * present it says so and exits 0. `--report` prints the figures without
 * failing, which is how CI starts out until a baseline is recorded: see
 * docs/js-budgets.md.
 *
 * `node scripts/js-budgets.mjs [--report]`
 */

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chunksDir = path.join(root, ".next", "static", "chunks");
const budgetFile = path.join(root, "docs", "js-budgets.json");

const reportOnly = process.argv.includes("--report");
const FALLBACK_BUDGET = { totalKb: 2600, largestChunkKb: 700 };

async function findScripts(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const found = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await findScripts(full)));
    else if (entry.name.endsWith(".js")) found.push(full);
  }
  return found;
}

const files = await findScripts(chunksDir);

if (files.length === 0) {
  console.log("No client chunks found in .next/static/chunks — run `npm run build` first.");
  process.exit(0);
}

const measured = [];
for (const file of files) {
  const source = await readFile(file);
  measured.push({
    file: path.relative(chunksDir, file),
    kb: gzipSync(source).length / 1024,
  });
}

measured.sort((a, b) => b.kb - a.kb);

const totalKb = measured.reduce((total, entry) => total + entry.kb, 0);
const largest = measured[0];

let budget = FALLBACK_BUDGET;
try {
  budget = { ...FALLBACK_BUDGET, ...JSON.parse(await readFile(budgetFile, "utf8")) };
} catch {
  console.log(`No readable ${path.relative(root, budgetFile)}; using the fallback ceiling.`);
}

const kb = (value) => `${value.toFixed(1)} kB`;
const breaches = [];

console.log(`Client JS — ${measured.length} chunks, ${kb(totalKb)} gzipped in total\n`);
console.log("Largest chunks:");
for (const entry of measured.slice(0, 10)) {
  console.log(`  ${kb(entry.kb).padStart(11)}  ${entry.file}`);
}

if (totalKb > budget.totalKb) {
  breaches.push(`total ${kb(totalKb)} exceeds the ${budget.totalKb} kB budget`);
}
if (largest.kb > budget.largestChunkKb) {
  breaches.push(`largest chunk ${kb(largest.kb)} exceeds the ${budget.largestChunkKb} kB budget`);
}

console.log(
  `\nBudget: ${budget.totalKb} kB total, ${budget.largestChunkKb} kB largest chunk.`,
);

if (breaches.length === 0) {
  console.log("Within budget.");
  process.exit(0);
}

for (const breach of breaches) console.error(`FAIL ${breach}`);

if (reportOnly) {
  console.log("Reported only (--report); not failing this run.");
  process.exit(0);
}

process.exit(1);
