/* ---------------------------------------------------------------------------
   Where the knowledge index reads its documents.

   Only approved material enters: docs, live lessons, reviewed feeds, past
   reports, roadmap rows and the rules file. A feed that is new or rejected is
   not read. Secrets are scrubbed by the index after the text is collected.
   --------------------------------------------------------------------------- */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { knowledgeDocsFromParts, buildKnowledgeIndex } from "../../packages/avante-engine-sdk/src/ava-index.js";
import { ANDREW_RULES_PATH } from "../../packages/avante-engine-sdk/src/rules-file.js";

const LEDGER_MAX_BYTES = 2_000_000;

function readText(path, maxBytes = 400000) {
  try {
    const stat = statSync(path);
    if (!stat.isFile() || stat.size > maxBytes) return "";
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}

export function markdownFiles(root, dirPath, { skip = new Set() } = {}) {
  const full = join(root, dirPath);
  if (!existsSync(full)) return [];
  const out = [];
  const walk = (dir) => {
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.name.startsWith(".") || skip.has(entry.name)) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.md$/i.test(entry.name)) out.push(path);
    }
  };
  walk(full);
  return out;
}

/** All the text parts the index is built from, read from a repo root. */
export function collectKnowledgeParts({ root, nightDir = "", secrets = [] } = {}) {
  const docs = {};
  const docsDir = join(root, "docs");
  if (existsSync(docsDir)) {
    for (const full of markdownFiles(root, "docs", { skip: new Set(["node_modules", "vendor"]) })) {
      const rel = relative(root, full).split("\\").join("/");
      if (rel === ANDREW_RULES_PATH) continue;
      docs[rel] = readText(full);
    }
  }
  for (const extra of ["AVA.md", "memory/andy.md", "memory/rules.md", "knowledge/INDEX.md", "knowledge/buffy-freebuff.md"]) {
    const text = readText(join(root, extra));
    if (text) docs[extra] = text;
  }
  const reports = {};
  for (const dir of ["memory/reports", "reports", "qa/reports"]) {
    for (const full of markdownFiles(root, dir)) {
      const rel = relative(root, full).split("\\").join("/");
      reports[rel] = readText(full);
    }
  }
  if (nightDir && existsSync(nightDir)) {
    for (const full of markdownFiles(nightDir, ".")) {
      const rel = relative(nightDir, full).split("\\").join("/");
      if (/REPORT\.md$/i.test(full)) reports[`night/${rel}`] = readText(full);
    }
  }
  return {
    docs,
    lessonsText: readText(join(root, "knowledge/LESSONS.md")),
    lessonsJournal: readText(join(root, "memory/lessons.jsonl")),
    feedsText: readText(join(root, "memory/feeds.jsonl")),
    roadmapText: readText(join(root, "ROADMAP_LEDGER.md"), LEDGER_MAX_BYTES),
    reports,
    rulesText: readText(join(root, ANDREW_RULES_PATH)),
    secrets,
  };
}

export function collectKnowledgeDocs(options = {}) {
  const parts = collectKnowledgeParts(options);
  return { parts, docs: knowledgeDocsFromParts(parts) };
}

export function collectKnowledgeIndex(options = {}) {
  const { parts, docs } = collectKnowledgeDocs(options);
  return { parts, docs, index: buildKnowledgeIndex(docs, { secrets: options.secrets || [] }) };
}
