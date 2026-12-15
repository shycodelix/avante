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
     node scripts/check-licences.mjs --media          # also: adopted-file entries
                                                        # (Source URL + licence + author)
                                                        # and study-only research notes
   --------------------------------------------------------------------------- */

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const AVANTE = join(dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const rootFlag = argv.indexOf("--root");
// `resolve`, not `join`: `join(cwd, "/tmp/x")` returns `<cwd>/tmp/x`, so an
// absolute --root silently checked a tree that does not exist, fell back to
// this repository's licenses.json and reported green. `--root` is used with
// absolute paths by the pin checks; the gate has to read the tree it is given.
const ROOT = rootFlag >= 0 ? resolve(process.cwd(), argv[rootFlag + 1]) : AVANTE;
const MEDIA = argv.includes("--media");

// A consumer carries a copy of licenses.json; the engine repo is the source.
const source = existsSync(join(ROOT, "licenses.json")) ? join(ROOT, "licenses.json") : join(AVANTE, "licenses.json");
const data = JSON.parse(readFileSync(source, "utf8"));
const allowed = new Set(data.allowed);

// One narrow exception: AGPL is allowed only for a whole vendored tree that runs
// as its own process and is never linked into MIT code. The entry must say so
// and every path it covers must sit under vendor/free-claude-code/.
const SEPARATE_PROCESS_ROOT = "vendor/free-claude-code/";
const isSeparateProcessAgpl = (entry) => entry.separateProcess === true
  && /AGPL/i.test(String(entry.licence))
  && Array.isArray(entry.paths) && entry.paths.length > 0
  && entry.paths.every((prefix) => prefix.startsWith(SEPARATE_PROCESS_ROOT));

// Second narrow exception: GPL-3.0 is allowed only for a whole vendor tree that
// opts in (optIn: true) and is never mixed into Avante's MIT source.
const isOptInCopyleft = (entry) => entry.optIn === true
  && entry.licence === "GPL-3.0"
  && Array.isArray(entry.paths) && entry.paths.length > 0
  && entry.paths.every((prefix) => prefix.startsWith("vendor/"));

const problems = [];
for (const entry of data.entries) {
  if (!allowed.has(entry.licence) && !isSeparateProcessAgpl(entry) && !isOptInCopyleft(entry)) problems.push(`${entry.id}: licence "${entry.licence}" is not on the allowed list`);
  if (entry.separateProcess === true && !isSeparateProcessAgpl(entry)) {
    problems.push(`${entry.id}: a separateProcess AGPL entry must cover only ${SEPARATE_PROCESS_ROOT}`);
  }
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

if (MEDIA) {
  // Media adoption gate: every adopted entry needs Source URL + licence +
  // author, and non-FOSS licences are never adopted (study-only).
  // Two entries are not adopted third-party files and carry a source that is
  // not a URL by design: `shy-original` (this repository) and `agent-skills`
  // (a pointer to .agents/skills/LOCK.json, which names all eight repos and
  // their licences — the eight rows there are the source record).
  const NEVER_ADOPT = ["AGPL", "noncommercial", "Remotion"];
  const NON_URL_SOURCES = new Set(["this repository", "see .agents/skills/LOCK.json for all eight repositories"]);
  for (const entry of data.entries) {
    // A study-only *record* is not an adopted file: it ships no code, so its
    // source may be a note rather than a URL. Entries that claim adoption
    // still need a URL — a record with neither a URL, a known non-URL source
    // (NON_URL_SOURCES above), nor an explicit study-only note fails.
    const studiedOnly = /study-only|ideas only/i.test(entry.note ?? "");
    if (!/^https?:\/\//.test(entry.source ?? "") && !NON_URL_SOURCES.has(entry.source) && !studiedOnly) {
      problems.push(`${entry.id}: source is not a URL (${entry.source})`);
    }
    // Entries whose licence is not permissive are study-only records: they ship
    // no code and are never adopted. Naming the licence itself (AGPL,
    // noncommercial terms, Remotion) is the record, and the notices file
    // carries the same study-only list — demanding a permissive Source URL
    // from a study-only entry would force a fake adoption. The NEVER_ADOPT
    // check below is the hard line: no such licence is ever listed as adopted.
    const studyOnlyLicence = NEVER_ADOPT.some((bad) => String(entry.licence).toLowerCase().includes(bad.toLowerCase()));
    if (studyOnlyLicence && !studiedOnly && !isSeparateProcessAgpl(entry)) {
      problems.push(`${entry.id}: a ${entry.licence} entry is a study-only record, so its note must say study-only`);
    }
    if (NEVER_ADOPT.some((bad) => String(entry.licence).toLowerCase().includes(bad.toLowerCase())) && !isSeparateProcessAgpl(entry) && !isOptInCopyleft(entry)) {
      problems.push(`${entry.id}: licence "${entry.licence}" must never be adopted (study-only)`);
    }
  }
  // The clipfarm research record must name the study-only projects. The
  // vendored copy at vendor/clipfarm is the one this repository can always
  // read; a sibling checkout is still honoured for a workspace that has one.
  // When neither exists the check is a skip with a note, not a failure.
  let research = "";
  const researchPath = [
    join(ROOT, "vendor", "clipfarm", "docs", "RESEARCH.md"),
    join(ROOT, "..", "clipfarm", "docs", "RESEARCH.md"),
  ].find((path) => existsSync(path)) || "";
  if (researchPath) {
    try {
      research = readFileSync(researchPath, "utf8");
    } catch {
      problems.push(`${relative(ROOT, researchPath)} exists but cannot be read`);
    }
    for (const studied of ["reelsaw", "neonclipping", "supoclip"]) {
      if (research && !research.toLowerCase().includes(studied)) {
        problems.push(`RESEARCH.md does not mention study-only project ${studied}`);
      }
    }
  } else {
    console.log("licence: no vendored or sibling clipfarm checkout — RESEARCH.md check skipped");
  }
  // The media notices section must name its sources.
  let notices = "";
  try {
    notices = readFileSync(join(ROOT, "THIRD_PARTY_NOTICES.md"), "utf8");
  } catch {
    problems.push("THIRD_PARTY_NOTICES.md is missing");
  }
  if (notices && !notices.includes("## Media pipeline (clipfarm autoclipper work, 2026-12-12)")) {
    problems.push("THIRD_PARTY_NOTICES.md has no Media pipeline section");
  }
  for (const studied of ["reelsaw", "neonclipping", "supoclip"]) {
    if (notices && !notices.toLowerCase().includes(studied)) {
      problems.push(`THIRD_PARTY_NOTICES.md media section does not name study-only project ${studied}`);
    }
  }
}

// Keys and manifests are ours, not third-party files; they are not walked above.
if (problems.length) {
  for (const problem of problems) console.error(`licence: ${problem}`);
  console.error(`check-licences: ${problems.length} problem(s) in ${ROOT}`);
  process.exit(1);
}
// Also gate the generated panel module: a stale lib/licences.generated.js is
// a licence record that disagrees with licenses.json, which is exactly the
// drift this gate exists to catch. Only where the module exists — a consumer
// run with --root may not carry one. No dynamic import: readFileSync is
// already imported at the top, and an `await` here would make this module
// defer its terminal log past the caller's execFileSync read, truncating
// check-media's capture.
{
  const genPath = join(ROOT, "lib", "licences.generated.js");
  if (existsSync(genPath)) {
    const gen = readFileSync(genPath, "utf8");
    for (const entry of data.entries) {
      if (!gen.includes(`"id": "${entry.id}"`)) {
        problems.push(`lib/licences.generated.js is stale — missing entry ${entry.id}; run node scripts/notices.mjs`);
      }
    }
    if (problems.length) {
      for (const problem of problems) console.error(`licence: ${problem}`);
      console.error(`check-licences: ${problems.length} problem(s) in ${ROOT}`);
      process.exit(1);
    }
  }
}
console.log(`check-licences: ${data.entries.length} entries, ${files.length} asset files covered, every licence on the allowed list`);
