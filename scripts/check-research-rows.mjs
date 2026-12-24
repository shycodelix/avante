#!/usr/bin/env node
/* One shared check for the research-only loser rows.

   Reads the research records in docs/roadmap.md by row id and compares their
   facts with the matching ROADMAP_LEDGER.md proof cell. Each record must exist,
   name its source repo, commit, licence and licence hash, state what was
   rejected and why, and match the ledger on every fact.
*/

import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const RESEARCH_ROWS = Object.freeze(["R-332", "R-341", "R-350", "R-358", "R-366", "R-374"]);

const clean = (value) => String(value || "").replace(/\s+/g, " ").trim();

export function parseResearchRecords(markdown) {
  const lines = String(markdown || "").split(/\r?\n/);
  const records = new Map();
  for (let i = 0; i < lines.length; i += 1) {
    const m = /^- \*\*(R-\d{3}) — Research[^*]*\*\*(.*)$/.exec(lines[i]);
    if (!m) continue;
    const id = m[1];
    const parts = [m[2]];
    for (let j = i + 1; j < lines.length; j += 1) {
      if (/^- \*\*R-|^#{1,6}\s|^\s*$/.test(lines[j])) break;
      parts.push(lines[j]);
    }
    records.set(id, clean(parts.join(" ")));
  }
  return records;
}

export function parseLedgerProofs(markdown) {
  const proofs = new Map();
  for (const line of String(markdown || "").split(/\r?\n/)) {
    const m = /^\|\s*(R-\d{3})\s*\|/.exec(line);
    if (!m) continue;
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    if (cells.length >= 6) proofs.set(m[1], cells[5]);
  }
  return proofs;
}

function parseFactRecord(text, where) {
  const value = clean(text);
  const pkg = /^`?([@\w./-]+)`?\s+([0-9][\w.-]*)\s*,?\s+repo\s+`?(https:\/\/github\.com\/[^\s`]+)`?/.exec(value);
  const commit = /(?:^|\s)commit\s+`?([0-9a-f]{40})`?/.exec(value);
  const licenceHash = /LICENSE(?:\.md)?\s+sha256\s+`?([0-9a-f]{64})`?/.exec(value);
  const tail = /,? deps\s+`?(\{[^`]*\})`?,? peers\s+`?(\{[^`]*\})`?,? (\d+) files ([\d,]+) bytes/.exec(value);
  const licence = /commit\s+`?[0-9a-f]{40}`?\s+(?:\(same\s+)?([A-Za-z0-9.-]+)\b|,\s*(?:LICENSE(?:\.md)?\s+)?([A-Za-z0-9.-]+),?\s+LICENSE(?:\.md)?\s+sha256/.exec(value);
  const problems = [];
  if (!pkg) problems.push("package name, version or source repo URL is missing");
  if (!commit) problems.push("pinned commit is missing");
  if (!licenceHash) problems.push("LICENSE sha256 is missing");
  if (!tail) problems.push("deps, peers, file count or byte count is missing");
  const licenceId = licence ? (licence[1] || licence[2]) : "";
  if (!licenceId) problems.push("licence id is missing");
  if (!problems.length) return null;
  return `${where}: ${problems.join("; ")}`;
}

function factsOf(text, where) {
  const value = clean(text);
  const pkg = /^`?([@\w./-]+)`?\s+([0-9][\w.-]*)\s*,?\s+repo\s+`?(https:\/\/github\.com\/[^\s`]+)`?/.exec(value);
  const commit = /(?:^|\s)commit\s+`?([0-9a-f]{40})`?/.exec(value);
  const licenceHash = /LICENSE(?:\.md)?\s+sha256\s+`?([0-9a-f]{64})`?/.exec(value);
  const tail = /,? deps\s+`?(\{[^`]*\})`?,? peers\s+`?(\{[^`]*\})`?,? (\d+) files ([\d,]+) bytes/.exec(value);
  const licence = /commit\s+`?[0-9a-f]{40}`?\s+(?:\(same\s+)?([A-Za-z0-9.-]+)\b|,\s*(?:LICENSE(?:\.md)?\s+)?([A-Za-z0-9.-]+),?\s+LICENSE(?:\.md)?\s+sha256/.exec(value);
  if (!pkg || !commit || !licenceHash || !tail || !licence) return null;
  return {
    name: pkg[1],
    version: pkg[2],
    repo: pkg[3],
    commit: commit[1],
    licence: licence[1] || licence[2],
    licenceSha256: licenceHash[1],
    deps: tail[1],
    peers: tail[2],
    files: tail[3],
    bytes: tail[4],
    value,
    where,
  };
}

export function auditResearchRows({
  roadmap,
  ledger,
  rows = RESEARCH_ROWS,
}) {
  const faults = [];
  const records = parseResearchRecords(roadmap);
  const proofs = parseLedgerProofs(ledger);
  for (const id of rows) {
    const record = records.get(id);
    if (!record) {
      faults.push(`${id}: missing research record in docs/roadmap.md`);
      continue;
    }
    const proof = proofs.get(id);
    if (!proof) {
      faults.push(`${id}: missing ledger row`);
      continue;
    }
    if (!/(?:lost|rejected)\s+(?:because|as)\b/i.test(record)) faults.push(`${id}: research record does not state why the library was rejected`);
    if (!/no code vendored/i.test(record)) faults.push(`${id}: research record does not state that no code was vendored`);
    if (!/(?:lost|rejected)\s+(?:because|as)\b/i.test(proof)) faults.push(`${id}: ledger proof does not state why the library was rejected`);
    if (!/no code vendored/i.test(proof)) faults.push(`${id}: ledger proof does not state that no code was vendored`);
    const recordBad = parseFactRecord(record, `${id} roadmap record`);
    if (recordBad) {
      faults.push(recordBad);
      continue;
    }
    const proofBad = parseFactRecord(proof, `${id} ledger proof`);
    if (proofBad) {
      faults.push(proofBad);
      continue;
    }
    const a = factsOf(record, "roadmap");
    const b = factsOf(proof, "ledger");
    for (const key of ["name", "version", "repo", "commit", "licence", "licenceSha256", "deps", "peers", "files", "bytes"]) {
      if (a[key] !== b[key]) faults.push(`${id}: roadmap ${key} "${a[key]}" does not match ledger "${b[key]}"`);
    }
  }
  return { total: rows.length, present: rows.filter((id) => records.has(id)).length, faults };
}

export function loadResearchDocs({
  roadmapPath = join(root, "docs", "roadmap.md"),
  ledgerPath = join(root, "ROADMAP_LEDGER.md"),
} = {}) {
  return {
    roadmap: readFileSync(roadmapPath, "utf8"),
    ledger: readFileSync(ledgerPath, "utf8"),
  };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const option = (name, fallback) => {
    const at = args.indexOf(name);
    return at >= 0 && args[at + 1] ? args[at + 1] : fallback;
  };
  const result = auditResearchRows(loadResearchDocs({
    roadmapPath: option("--roadmap", join(root, "docs", "roadmap.md")),
    ledgerPath: option("--ledger", join(root, "ROADMAP_LEDGER.md")),
  }));
  if (result.faults.length) {
    for (const fault of result.faults) console.error(`check-research-rows: ${fault}`);
    process.exit(1);
  }
  console.log(`check-research-rows: ${result.total} research records match docs and ledger (${RESEARCH_ROWS.join(", ")})`);
}
