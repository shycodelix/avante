#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check-absorb — the absorb pass's invariants, checked against the tree.

     1. The ledger has one row per link, a pinned commit, an SPDX id,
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

import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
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
import { validateRegistry } from "../packages/avante-engine-sdk/src/skills.js";
import { validateVendorRegistry, verifyRepo } from "./vendor-agents.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (path) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
// Root `.consumers` is a gitignored local checkout used to verify consumer pins; it is
// not part of Avante source, so its copied site assets are not a vendor leak.
const COPY_SKIP_DIRS = new Set([".git", "node_modules", "vendor", ".site", "avanteesports", "target", ".next", "dist", ".agents", "licences"]);
// licences/ holds canonical licence texts (for example the CC0 1.0 text); an
// identical public licence file is a licence record, not vendor code.
// A one-line Python runtime pin that predates vendor/openprospect and is pinned
// equal to vendor/free-claude-code/.python-version by test-fcc. It is generic
// runtime metadata, not vendor code, so the copy guard skips only this path.
const COPY_SKIP_FILES = new Set([".python-version", "licences/awesome-motion-design-LICENSE.txt"]);
// Presenton bundles third-party OFL fonts (DM Sans, EB Garamond) that Avante
// already has in apps/ava-desktop/assets/fonts and its site builds. Font files
// and their OFL texts are assets, not vendor code, so the copy guard skips that
// vendor font folder; all presenton source and licence files are still checked.
const VENDOR_FONT_PATH = "servers/nextjs/public/vendor/fonts/";

/** Every file in a vendor folder keyed by digest, for the no-copy guard. */
export function vendorDigests(root, folder) {
  const out = new Map();
  const base = join(root, folder);
  if (!existsSync(base)) return out;
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const stat = lstatSync(full);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) walk(full);
      else if (stat.isFile() && stat.size <= 5_000_000) {
        const rel = relative(base, full).split("\\").join("/");
        if (rel.startsWith(VENDOR_FONT_PATH)) continue;
        const digest = sha256(readFileSync(full));
        if (!out.has(digest)) out.set(digest, relative(root, full).split("\\").join("/"));
      }
    }
  };
  walk(base);
  return out;
}

/** Fail when a file from one of the vendored repos appears in Avante source. */
export function findVendorCopyFaults({ root = ROOT, folders = null } = {}) {
  const faults = [];
  const digests = new Map();
  const vendorRoot = join(root, "vendor");
  const names = folders || readdirSync(vendorRoot).map((name) => `vendor/${name}`);
  for (const folder of names) {
    const dir = join(root, folder);
    if (!existsSync(dir) || !statSync(dir).isDirectory()) continue;
    for (const [digest, path] of vendorDigests(root, folder)) {
      if (!digests.has(digest)) digests.set(digest, []);
      digests.get(digest).push(path);
    }
  }
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (COPY_SKIP_DIRS.has(name) || (dir === root && name === ".consumers")) continue;
      const full = join(dir, name);
      const stat = statSync(full);
      if (stat.isDirectory()) walk(full);
      else if (stat.isFile() && stat.size <= 5_000_000) {
        const rel = relative(root, full).split("\\").join("/");
        if (COPY_SKIP_FILES.has(rel)) continue;
        const digest = sha256(readFileSync(full));
        if (digests.has(digest)) {
          faults.push(`${rel} is a copy of ${digests.get(digest)[0]}; vendor files stay under vendor/`);
        }
      }
    }
  };
  walk(root);
  return faults;
}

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
    // An opt-in GPL-3.0 part stays whole under vendor/ and is never mixed into
    // Avante's MIT source; its registry row must say optIn: true.
    const optInCopyleft = entry.optIn === true
      && entry.licence === "GPL-3.0"
      && Array.isArray(entry.paths) && entry.paths.length > 0
      && entry.paths.every((prefix) => prefix.startsWith("vendor/"));
    if (RESTRICTED_ABSORB_LICENCES.includes(entry.licence) && !optInCopyleft) fail(`licenses.json has restricted licence ${entry.licence} on ${entry.id}`);
    if (!isPermissiveAbsorbLicence(entry.licence) && !separateProcess && !optInCopyleft) fail(`licenses.json has non-permissive licence ${entry.licence} on ${entry.id}`);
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

  const vendorRegistry = readJson("registry/vendor-repos.json");
  try {
    validateVendorRegistry(vendorRegistry);
  } catch (error) {
    fail(`vendor registry: ${error.message}`);
  }
  for (const entry of vendorRegistry.repos || []) {
    for (const fault of verifyRepo({ root: ROOT, entry })) fail(`vendor ${entry.name}: ${fault}`);
    const licenceEntry = (licences.entries || []).find((item) => item.source === entry.repo || String(item.source || "").includes(`github.com/${entry.repo.replace(/^https:\/\/github\.com\//, "")}`));
    if (!licenceEntry) fail(`vendor ${entry.name}: no licenses.json entry for ${entry.repo}`);
    else if (licenceEntry.licence !== entry.licence) fail(`vendor ${entry.name}: licenses.json licence ${licenceEntry.licence}, registry says ${entry.licence}`);
  }
  for (const fault of findVendorCopyFaults({ root: ROOT, folders: (vendorRegistry.repos || []).map((entry) => entry.folder) })) fail(`vendor copy: ${fault}`);

  const registry = readJson("registry/skills.json");
  try {
    validateRegistry(registry);
  } catch (error) {
    fail(`skills registry: ${error.message}`);
  }
  const vendored = registry.skills.filter((skill) => skill.source === "vendored");
  for (const skill of vendored) {
    const entry = (vendorRegistry.repos || []).find((repo) => repo.repo.replace(/^https:\/\/github\.com\//, "") === skill.repo);
    if (!entry) {
      fail(`skill ${skill.name}: vendored repo ${skill.repo} is not in registry/vendor-repos.json`);
      continue;
    }
    if (!skill.repo || !skill.licence || !skill.path) fail(`skill ${skill.name}: needs repo, licence and path`);
    if (skill.licence !== entry.licence) fail(`skill ${skill.name}: licence ${skill.licence}, vendor registry says ${entry.licence}`);
    if (!skill.path.startsWith(`${entry.folder}/`) || !existsSync(join(ROOT, skill.path))) fail(`skill ${skill.name}: path ${skill.path} is not inside ${entry.folder}`);
    if (!isPermissiveAbsorbLicence(skill.licence)) fail(`skill ${skill.name}: licence ${skill.licence} is not permissive`);
  }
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
  const vendorRegistry = JSON.parse(readFileSync(join(ROOT, "registry/vendor-repos.json"), "utf8"));
  const skills = JSON.parse(readFileSync(join(ROOT, "registry/skills.json"), "utf8"));
  console.log(`check-absorb: ${ledger.rows.length} ledger rows, ${ledger.rows.filter((row) => row.copied.length).length} copied rows, ${candidates.candidates.length} candidates, ${PLUGINS.length} plugin manifests, ${vendorRegistry.repos.length} whole vendor repos, ${skills.skills.filter((skill) => skill.source === "vendored").length} vendored skills, all checks passed`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(main());
}
