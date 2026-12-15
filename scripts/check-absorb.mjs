#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check-absorb — the absorb pass's invariants, checked against the tree.

     1. The ledger has one row per link (46), a pinned commit, an SPDX id,
        taken/skipped/speed fields, and only permissive licences copy files.
     2. Every copied file exists, and each copied repo has a ledger row.
     3. No restricted/paid licence is in licenses.json.
     4. Candidates are valid: nothing adopted without a measured bundle size
        within its budget.
     5. The seven runtime plugin manifests exist and validate; each matches its
        runtime plugin's id and licence.
     6. Every absorbed skill in the registry exists, its frontmatter commit and
        licence match the ledger row, and its licence is permissive.
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  RESTRICTED_ABSORB_LICENCES,
  copiedRepos,
  isPermissiveAbsorbLicence,
  validateAbsorbLedger,
  validateCandidates,
} from "../packages/avante-engine-sdk/src/absorb-ledger.js";
import {
  manifestFromRuntimePlugin,
  pluginManifestErrors,
  validatePluginManifest,
} from "../packages/avante-engine-sdk/src/plugin-manifest.js";
import { PLUGINS } from "../packages/avante-engine-sdk/src/plugins/index.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (path) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));

export function checkAbsorb() {
  const problems = [];
  const fail = (message) => problems.push(message);
  const ledger = readJson("registry/absorb-ledger.json");
  try {
    validateAbsorbLedger(ledger);
  } catch (error) {
    fail(`ledger: ${error.message}`);
    return problems;
  }
  const copied = copiedRepos(ledger);
  for (const row of ledger.rows) {
    for (const file of row.copied || []) {
      if (!existsSync(join(ROOT, file))) fail(`link ${row.link}: copied file ${file} is missing`);
    }
  }
  for (const repo of copied.keys()) {
    if (!ledger.rows.some((row) => `${row.repo}@${row.commit}` === repo)) fail(`copied repo ${repo} has no ledger row`);
  }

  const licences = readJson("licenses.json");
  for (const entry of licences.entries || []) {
    // A separate-process vendored tree (FCC) is not mixed into MIT code; it
    // carries its own licence and its own process, so it is exempt here and
    // only when every path it covers is under vendor/free-claude-code/.
    const separateProcess = entry.separateProcess === true
      && /AGPL/i.test(String(entry.licence))
      && Array.isArray(entry.paths) && entry.paths.every((prefix) => prefix.startsWith("vendor/free-claude-code/"));
    if (RESTRICTED_ABSORB_LICENCES.includes(entry.licence)) fail(`licenses.json has restricted licence ${entry.licence} on ${entry.id}`);
    if (!isPermissiveAbsorbLicence(entry.licence) && !separateProcess) fail(`licenses.json has non-permissive licence ${entry.licence} on ${entry.id}`);
  }
  for (const key of copied.keys()) {
    const repo = key.split("@")[0];
    if (!(licences.entries || []).some((entry) => String(entry.source || "").includes(`github.com/${repo}`))) {
      fail(`copied repo ${repo} has no licenses.json entry`);
    }
  }

  let candidates = null;
  try {
    candidates = readJson("registry/absorb-candidates.json");
    validateCandidates(candidates);
  } catch (error) {
    fail(`candidates: ${error.message}`);
  }
  const candidateRepos = new Set((candidates?.candidates || []).map((candidate) => candidate.repo));
  for (const required of [
    "pqoqubbw/icons", "itshover/itshover", "basmilius/meteocons", "lobehub/lobe-icons", "pheralb/svgl",
    "arrowtype/recursive", "0xType/0xProto", "zumerlab/snapdom", "kane50613/takumi",
  ]) {
    if (!candidateRepos.has(required)) fail(`candidate ${required} is missing from registry/absorb-candidates.json`);
  }
  for (const candidate of candidates?.candidates || []) {
    if (candidate.adopted && (!Number.isFinite(candidate.measuredBytes) || candidate.measuredBytes > candidate.budgetBytes)) {
      fail(`candidate ${candidate.id} adopted without a measured size inside its budget`);
    }
  }

  for (const descriptor of PLUGINS) {
    const path = `plugins/${descriptor.id}/.codex-plugin/plugin.json`;
    if (!existsSync(join(ROOT, path))) {
      fail(`plugin ${descriptor.id}: ${path} is missing`);
      continue;
    }
    let manifest = null;
    try {
      manifest = JSON.parse(readFileSync(join(ROOT, path), "utf8"));
    } catch (error) {
      fail(`plugin ${descriptor.id}: ${path} is not JSON (${error.message})`);
      continue;
    }
    const errors = pluginManifestErrors(manifest);
    if (errors.length) fail(`plugin ${descriptor.id}: ${errors.join("; ")}`);
    else {
      const checked = validatePluginManifest(manifest);
      if (checked.name !== descriptor.id) fail(`plugin ${descriptor.id}: manifest name is ${checked.name}`);
      if (checked.license !== descriptor.licence) fail(`plugin ${descriptor.id}: manifest licence ${checked.license}, runtime says ${descriptor.licence}`);
      validatePluginManifest(manifestFromRuntimePlugin(descriptor));
    }
  }

  const registry = readJson("registry/skills.json");
  const absorbed = registry.skills.filter((skill) => skill.source === "absorbed");
  if (absorbed.length !== 16) fail(`expected 16 absorbed skills, found ${absorbed.length}`);
  for (const skill of absorbed) {
    if (!skill.file || !skill.file.startsWith("skills/absorbed/") || !existsSync(join(ROOT, skill.file))) {
      fail(`skill ${skill.name}: file ${skill.file || "(none)"} is missing`);
      continue;
    }
    const text = readFileSync(join(ROOT, skill.file), "utf8");
    const front = text.match(/^---\n([\s\S]*?)\n---/);
    if (!front) {
      fail(`skill ${skill.name}: ${skill.file} has no frontmatter`);
      continue;
    }
    const field = (name) => (front[1].match(new RegExp(`^${name}:\\s*(.+)$`, "m")) || [])[1]?.trim() || "";
    if (field("name") !== skill.name) fail(`skill ${skill.name}: frontmatter name is ${field("name") || "(empty)"}`);
    const licence = field("licence");
    const source = field("source");
    const commit = field("commit");
    if (!isPermissiveAbsorbLicence(licence)) fail(`skill ${skill.name}: licence ${licence || "(empty)"} is not permissive`);
    const repo = source.replace(/^https:\/\/github\.com\//, "").replace(/\/$/, "");
    const row = ledger.rows.find((entry) => entry.repo === repo && entry.commit === commit && (entry.copied || []).includes(skill.file));
    if (!row) fail(`skill ${skill.name}: no ledger row lists ${skill.file} from ${repo}@${commit}`);
    else if (row.spdx !== licence) fail(`skill ${skill.name}: licences disagree (${licence} vs ${row.spdx})`);
  }
  return problems;
}

function main() {
  const problems = checkAbsorb();
  if (problems.length) {
    for (const problem of problems) console.error(`absorb: ${problem}`);
    console.error(`check-absorb: ${problems.length} problem(s)`);
    return 1;
  }
  const ledger = JSON.parse(readFileSync(join(ROOT, "registry/absorb-ledger.json"), "utf8"));
  const candidates = JSON.parse(readFileSync(join(ROOT, "registry/absorb-candidates.json"), "utf8"));
  console.log(`check-absorb: ${ledger.rows.length} ledger rows, ${ledger.rows.filter((row) => row.copied.length).length} copied rows, ${candidates.candidates.length} candidates, ${PLUGINS.length} plugin manifests, all checks passed`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(main());
}
