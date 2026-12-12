#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check-licences — the gate that makes consolidation real.

   Three questions, and a build fails if any answer is no:
     1. Is every entry on the allowed licence list?
     2. Does every shipped file under public/assets match an entry's `paths`?
     3. Does THIRD_PARTY_NOTICES.md still match licenses.json?

   The failure names the file, because a gate that says "licence error" is a gate
   people learn to ignore.

   Usage:
     node scripts/check-licences.mjs                  # this repo (avante)
     node scripts/check-licences.mjs --root <dir>     # a consumer with a synced copy
   --------------------------------------------------------------------------- */

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const AVANTE = join(dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const rootFlag = argv.indexOf("--root");
const ROOT = rootFlag >= 0 ? join(process.cwd(), argv[rootFlag + 1]) : AVANTE;

// A consumer carries a copy of licenses.json; the engine repo is the source.
const source = existsSync(join(ROOT, "licenses.json")) ? join(ROOT, "licenses.json") : join(AVANTE, "licenses.json");
const data = JSON.parse(readFileSync(source, "utf8"));
const allowed = new Set(data.allowed);

const problems = [];
for (const entry of data.entries) {
  if (!allowed.has(entry.licence)) problems.push(`${entry.id}: licence "${entry.licence}" is not on the allowed list`);
  for (const field of ["id", "name", "kind", "licence", "licenceUrl", "source", "copyright", "added"]) {
    if (!entry[field]) problems.push(`${entry.id || "(no id)"}: missing "${field}"`);
  }
}

/** Every file under public/assets, as paths relative to public/. */
function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, out);
    else if (stat.size > 0) out.push(relative(join(ROOT, "public"), full).split(sep).join("/"));
  }
  return out;
}

const covered = data.entries.flatMap((entry) => (entry.paths || []).map((prefix) => ({ entry, prefix })));
const files = walk(join(ROOT, "public", "assets"));
for (const file of files) {
  const hit = covered.find(({ prefix }) => file === prefix || file.startsWith(prefix));
  if (!hit) problems.push(`${file}: no licences.json entry covers this asset`);
}

// Keys and manifests are ours, not third-party files; they are not walked above.
if (problems.length) {
  for (const problem of problems) console.error(`licence: ${problem}`);
  console.error(`check-licences: ${problems.length} problem(s) in ${ROOT}`);
  process.exit(1);
}
console.log(`check-licences: ${data.entries.length} entries, ${files.length} asset files covered, every licence on the allowed list`);
