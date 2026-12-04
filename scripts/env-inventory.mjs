/**
 * Environment inventory.
 *
 * Prints every variable the server code reads with `process.env.X`, the file that
 * reads it, and whether `.env.example` documents it as a variable. Run with
 * `--check` to fail when a variable the code reads is missing from the example:
 * a credential that works in code but is absent from the example file is how a
 * deployment ends up quietly unconfigured, with nothing on the page naming it.
 *
 * `node scripts/env-inventory.mjs [--check]`
 */

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "src");
const exampleFile = path.join(root, ".env.example");

/**
 * Read by the framework around a build rather than by a deployment, so the
 * example file documents neither.
 */
const INTERNAL = new Set(["NEXT_PHASE", "NODE_ENV"]);

const PATTERN = /process\.env\.([A-Za-z_][A-Za-z0-9_]*)/g;

async function findSources(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const found = [];

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await findSources(full)));
    else if (/\.(?:ts|tsx|mjs|js)$/.test(entry.name)) found.push(full);
  }

  return found;
}

/**
 * A prose mention is not documentation: the example file has to carry the name
 * as an assignment, commented out or not, for a reader to copy.
 */
function documentedAs(example, name) {
  return new RegExp(`(?:^|\\n)[ \\t]*#?[ \\t]*${name}[ \\t]*=`).test(example);
}

const example = await readFile(exampleFile, "utf8");
const reads = new Map();

for (const file of await findSources(srcDir)) {
  const source = await readFile(file, "utf8");
  const relative = path.relative(root, file).split(path.sep).join("/");

  for (const match of source.matchAll(PATTERN)) {
    const files = reads.get(match[1]) ?? new Set();
    files.add(relative);
    reads.set(match[1], files);
  }
}

const rows = [...reads.entries()]
  .map(([name, files]) => ({
    name,
    files: [...files].sort(),
    internal: INTERNAL.has(name),
    documented: documentedAs(example, name),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

if (process.argv.includes("--check")) {
  const missing = rows.filter((row) => !row.internal && !row.documented);

  if (missing.length > 0) {
    for (const row of missing) {
      console.error(
        `FAIL not documented in .env.example: ${row.name} (read by ${row.files.join(", ")})`,
      );
    }
    process.exit(1);
  }

  // The other direction is drift, not a failure: a documented variable the code
  // no longer reads is worth deleting by hand, not worth blocking a merge.
  const stale = [...example.matchAll(/^[ \t]*#?[ \t]*([A-Z][A-Z0-9_]*)[ \t]*=/gm)]
    .map((match) => match[1])
    .filter((name) => !reads.has(name));

  for (const name of [...new Set(stale)].sort()) {
    console.log(`note: .env.example documents ${name}, which the code does not read.`);
  }

  const checked = rows.filter((row) => !row.internal).length;
  console.log(`.env.example documents all ${checked} variables the code reads.`);
  process.exit(0);
}

console.log(`# Environment inventory (${rows.length} variables)\n`);
console.log("| Variable | Read by | .env.example |");
console.log("| --- | --- | --- |");

for (const row of rows) {
  const state = row.internal ? "internal" : row.documented ? "documented" : "**missing**";
  console.log(`| \`${row.name}\` | ${row.files.join(", ")} | ${state} |`);
}
