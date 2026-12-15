#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   Vendor the absorbed repositories, whole.

   The absorb rules say a permissive repo is kept whole in its own folder with
   its licence and its provenance. That is a copy of a tree, so this script runs
   where a shell exists — GitHub Actions, or any machine with git — and never in
   the chat, which has no clone.

   For each row of registry/absorb-vendor.json:
     vendor/<slug>/            the repository, whole, minus its .git
     vendor/<slug>/LICENSE     its own licence, exactly as shipped
     vendor/<slug>/PROVENANCE.md  url, the commit sha read, the licence, the take

   Refuses to run if a slug has no `code` row in the ledger's JSON, so a repo
   that was gated `reference` can never be vendored by a typo.

   Usage: node scripts/absorb-vendor.mjs [--only slug,slug] [--check]
*/
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const VENDOR = join(ROOT, "vendor");
const LEDGER = join(ROOT, "registry", "absorb-ledger.json");
const PLAN = join(ROOT, "registry", "absorb-vendor.json");

const args = process.argv.slice(2);
const only = (() => {
  const at = args.indexOf("--only");
  return at >= 0 && args[at + 1] ? new Set(args[at + 1].split(",").map((s) => s.trim()).filter(Boolean)) : null;
})();
const check = args.includes("--check");

const git = (cwd, ...rest) => execFileSync("git", rest, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

function ledgerVerdicts() {
  const rows = new Map();
  const ledger = JSON.parse(readFileSync(LEDGER, "utf8"));
  for (const pass of ledger.passes || []) for (const row of pass.rows || []) rows.set(row.id, row.verdict);
  return rows;
}

/* A directory that is only a checkout of this repo at the sha we expect. */
function alreadyVendored(dir, sha) {
  const note = join(dir, "PROVENANCE.md");
  if (!sha || !existsSync(note)) return false;
  return readFileSync(note, "utf8").includes(`commit: ${sha}`);
}

function sizeMb(dir) {
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const at = join(dir, entry.name);
    if (entry.isDirectory()) bytes += sizeMb(at);
    else if (entry.isFile()) bytes += statSync(at).size;
    // A symlink is not followed. A dangling one (laravel-crm's .ai/skills) is
    // part of the upstream tree as it ships and must not break the size report.
  }
  return bytes;
}

/* The size walker is also a tiny CLI, so a tree with a dangling symlink can be
   checked by the property test without cloning a repository. */
if (args[0] === "--size") {
  console.log(sizeMb(args[1]));
  process.exit(0);
}

const verdicts = ledgerVerdicts();
const plan = JSON.parse(readFileSync(PLAN, "utf8")).repos;
const wanted = plan.filter((row) => !only || only.has(row.slug));

/* Two gates before a byte is copied: the plan must name a ledger row, and that
   row must say `code`. */
const refused = [];
for (const row of wanted) {
  const verdict = verdicts.get(row.id);
  if (verdict !== "code") refused.push({ slug: row.slug, id: row.id, verdict: verdict ?? "no row" });
}
if (refused.length) {
  for (const row of refused) console.error(`absorb-vendor: refusing ${row.slug} — ledger says ${row.verdict}`);
  process.exit(1);
}

if (check) {
  const missing = wanted.filter((row) => !existsSync(join(VENDOR, row.slug, "PROVENANCE.md")));
  for (const row of missing) console.error(`absorb-vendor: ${row.slug} is not vendored yet`);
  console.log(`absorb-vendor --check: ${wanted.length - missing.length}/${wanted.length} vendored`);
  process.exit(missing.length ? 1 : 0);
}

mkdirSync(VENDOR, { recursive: true });
const report = [];

for (const row of wanted) {
  const dir = join(VENDOR, row.slug);
  const tmp = join(VENDOR, `.clone-${row.slug}`);
  rmSync(tmp, { recursive: true, force: true });

  // Whole tree, one branch, one commit: the shallow clone is the copy.
  const branch = row.branch ? ["--branch", row.branch] : [];
  execFileSync("git", ["clone", "--depth", "1", "--single-branch", ...branch, row.url, tmp], { stdio: ["ignore", "pipe", "pipe"] });
  const sha = git(tmp, "rev-parse", "HEAD");

  if (alreadyVendored(dir, sha)) {
    rmSync(tmp, { recursive: true, force: true });
    report.push({ slug: row.slug, sha, state: "already at this commit" });
    continue;
  }

  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  cpSync(tmp, dir, { recursive: true, dereference: false });
  rmSync(join(dir, ".git"), { recursive: true, force: true });
  rmSync(tmp, { recursive: true, force: true });

  writeFileSync(
    join(dir, "PROVENANCE.md"),
    [
      `# ${row.slug} — vendored, whole, unchanged`,
      "",
      `- source: ${row.url}`,
      `- commit: ${sha}`,
      `- licence: ${row.spdx} (the repository's own licence file is beside this one)`,
      `- read: ${new Date().toISOString().slice(0, 10)}`,
      `- ledger: ${row.id}`,
      `- what we take: ${row.take}`,
      row.weights ? `- weights: ${row.weights}` : null,
      "",
      "This folder is the upstream tree, untouched. Do not edit it: a change here",
      "is a fork with no provenance. Read it, take the technique, write it again in",
      "Avante's own code — that is the rule this folder exists to make honest.",
      "",
    ].filter((line) => line !== null).join("\n"),
    "utf8",
  );

  report.push({ slug: row.slug, sha, mb: +(sizeMb(dir) / 1048576).toFixed(1), state: "vendored" });
}

for (const row of report) console.log(`absorb-vendor: ${row.slug} ${row.state} ${row.sha}${row.mb ? ` (${row.mb} MB)` : ""}`);
const vendored = report.filter((row) => row.state === "vendored").length;
console.log(`absorb-vendor: ${vendored} vendored, ${report.length - vendored} already current`);
