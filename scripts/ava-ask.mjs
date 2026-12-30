#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-ask — search the local knowledge index and answer with sources.

     node scripts/ava-ask.mjs build [--root DIR] [--night-dir DIR]
     node scripts/ava-ask.mjs search "where does the site deploy" [--limit 6]
     node scripts/ava-ask.mjs ask "where does the site deploy" [--json]

   The index covers docs, live lessons, reviewed feeds, past reports, roadmap
   rows and docs/andrew-rules.md. Search is local and free: BM25 plus a local
   feature-hash embedding, no model and no network. Every fact in an answer
   names its source; a question with no source makes no claim.

   Every command reads docs/andrew-rules.md first and returns the rules block
   with the result.
   --------------------------------------------------------------------------- */

import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  KNOWLEDGE_INDEX_PATH,
  answerQuestion,
  buildKnowledgeIndex,
  indexFromJson,
  indexSummary,
  indexToJson,
  searchKnowledge,
} from "../packages/avante-engine-sdk/src/ava-index.js";
import { LESSONS_JOURNAL_PATH, lessonState } from "../packages/avante-engine-sdk/src/lessons.js";
import { collectKnowledgeDocs, collectKnowledgeIndex, collectKnowledgeParts } from "./lib/knowledge-sources.mjs";
import { readEntryContext, readIf, writeAt } from "./lib/ava-entry.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function flag(argv, name, fallback = "") {
  const at = argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}
const has = (argv, name) => argv.includes(`--${name}`);
const words = (argv) => {
  const valueFlags = new Set(["root", "night-dir", "limit", "surface"]);
  const out = [];
  for (let i = 0; i < argv.length; i += 1) {
    const part = argv[i];
    if (part.startsWith("--")) {
      if (valueFlags.has(part.slice(2))) i += 1;
      continue;
    }
    out.push(part);
  }
  return out;
};

// R463: a generic word match (e.g. "work" or "project") is not intent
// to retrieve this engineering playbook. All other docs retain their normal
// retrieval path. Scope before indexing so cached and fresh search agree.
function scopedDocs(docs, question) {
  const text = String(question ?? "");
  const project = /\b(?:avante|ava|kanda|shycodelix(?:-site)?|shy\s+(?:website|site))\b/i.test(text);
  const engineering = /\b(?:engineering|code|coding|implement(?:ation)?|architecture|design|security|review|verify|verification|test(?:ing|s)?|benchmark|optimization|refactor|invariants?|deployment|ci)\b/i.test(text);
  // A matching "room" or "return" alone is not a Kanda playtest request.
  const playtest = /\b(?:play[ -]?tests?|play[ -]?testing|gr[ae]ybox(?:ing)?)\b/i.test(text);
  const gameContext = /\b(?:kanda afterlight|room\s*03|archive|penthouse|player|collision)\b/i.test(text);
  const roomCheck = gameContext && /\b(?:room|penthouse|archive|street)\b/i.test(text)
    && /\b(?:verify|prove|test|testing|validate)\b/i.test(text);
  const kandaPlaytest = /\bkanda\b/i.test(text) && (playtest || roomCheck);
  // R577: explicit technical reference, not identity or a creative prompt.
  // Keep this narrow to these three sources; it is not a general intent classifier.
  const direct = text.trim().replace(/^(?:(?:hey|hi|hello)[,\s!]+)?(?:ava[,\s!:]+)?(?:please\s+)?(?:(?:can|could|would|will)\s+you\s+(?:please\s+)?)?/i, "");
  const creative = /^(?:write|make|create|compose|generate|draft|sing|give\s+me|tell\s+me)\s+(?:me\s+)?(?:(?:a|an|some|the)\s+)?(?:(?!(?:of|for|about|whether|if|how|why|what|which|to|with|on)\b)[\w.-]+\s+){0,4}(?:joke|parody|song|poem|story|skit|meme|rap|lyrics|caption)\b/i.test(direct);
  const identity = /^(?:are\s+you\s+(?:(?:currently|actually|really)\s+)?(?:freeai(?:\.com)?|(?:using|running|on|powered\s+by|based\s+on)\s+freeai(?:\.com)?)\b|(?:what|which)\s+(?:(?:ai|llm|free|actual|current)\s+)*(?:model|provider)(?:\s+provider)?\s+(?:(?:are|were|do|did)\s+you|you\s+(?:are|were|use))\b|(?:what|which)(?:'s|\s+is)\s+your\s+(?:model|provider)\b|is\s+freeai(?:\.com)?\s+(?:your\s+(?:model|provider)|the\s+(?:model|provider)\s+you\s+(?:are\s+using|use))\b|your\s+(?:model|provider)\b)/i.test(direct.replace(/^(?:tell|show)\s+me\s+/i, ""));
  const freeAiReference = !creative && !identity
    && /\b(?:freeai(?:\.com)?|cheaper\s+inference)\b/i.test(text)
    && /\b(?:ava|avante|codex)\b/i.test(text)
    && /\b(?:reference|offline|evaluate|evaluation|evidence|routing|router|privacy|private|local[ -]only|attribution|substitution|quota|allowance|workplace\s+credits?|eligibility|cost|pricing|fallback|provider|integrat(?:e|ion)|replace(?:ment)?|activat(?:e|ion)|benchmark|second[ -]opinion|task[ -]limit)\b/i.test(text);
  // R579: narrow Blender Skills catalog / PS2 static asset handoff reference,
  // not skill installation, provider or runtime asset authority.
  const blenderSkillsExplicit = /\b(?:blender-skills|blender\s+skills)\b/i.test(text);
  const blenderUnrelated = /\b(?:joke|parody|song|poem|story|caption|lyrics|clipfarm|video|speech-lock|creator\s+brief|thumbnail|subscription|pricing|which\s+model|model\s+provider|are\s+you)\b/i.test(text);
  const floorSpecific = /\b(?:floor|oak|wood_floor|parquet|albedo|roughness)\b/i.test(text)
    && !/\b(?:handoff|receipt|export|import|target|glb|gltf|pivot|axis|scale|bounds|ps2)\b/i.test(text);
  const blenderAssetTerms = /\b(?:asset|skill|catalog|reference|export|handoff|pipeline|receipt|import|target|loader|qa|review|scale|axis|facing|pivot|bounds|metres|meters|budget|provenance|licen[cs]e|texture|rights|simready|cc0|cc\s*by|verify-3d-assets|verify-glb-parse)\b/i.test(text);
  const blenderReference = !blenderUnrelated && !floorSpecific
    && (blenderSkillsExplicit || (/\b(?:blender|ps2|psx|glb|gltf)\b/i.test(text) && blenderAssetTerms));
  const blenderRowExplicit = /\bR-579\b/i.test(text);
  return docs.filter(doc => {
    const source = String(doc.source ?? "");
    if (source === "knowledge/LESSONS.md#k-0041") return kandaPlaytest;
    if (source === "ROADMAP_LEDGER.md#R-577") return freeAiReference || /\bR-577\b/i.test(text);
    if (source === "knowledge/LESSONS.md#k-0045" || source.startsWith("docs/FREEAI-OFFLINE-REFERENCE.md#")) return freeAiReference;
    if (source === "ROADMAP_LEDGER.md#R-579") return blenderReference || blenderRowExplicit;
    if (source === "knowledge/LESSONS.md#k-0048" || source.startsWith("docs/BLENDER-SKILLS-REFERENCE.md#")) return blenderReference;
    if (source.startsWith("docs/PROJECT-ENGINEERING-CONTRACT.md#")) return project && engineering;
    return true;
  });
}

// R668: an explicit stale mark removes the corresponding cached journal lesson
// from retrieval, not from the append-only journal or stored cache. Missing or
// malformed current journals keep the previous cache-hit behavior.
function withoutStaleJournalLessons(docs, journal) {
  let lessons;
  try {
    lessons = lessonState(journal).lessons;
  } catch {
    return docs;
  }
  const staleSources = new Set(lessons.filter(lesson => lesson.stale === true)
    .map(lesson => `${LESSONS_JOURNAL_PATH}#${lesson.id}`));
  return staleSources.size
    ? docs.filter(doc => !(doc?.kind === "lesson" && staleSources.has(doc.source)))
    : docs;
}

export function loadOrBuildIndex(root, { fresh = false, nightDir = "", question = "" } = {}) {
  const cache = join(root, KNOWLEDGE_INDEX_PATH);
  if (!fresh && existsSync(cache)) {
    try {
      const stored = JSON.parse(readIf(root, KNOWLEDGE_INDEX_PATH, "{}"));
      const parts = collectKnowledgeParts({ root, nightDir });
      if (Array.isArray(stored.docs)) {
        stored.docs = scopedDocs(withoutStaleJournalLessons(stored.docs, parts.lessonsJournal), question);
      }
      return { index: indexFromJson(stored), cached: true, parts };
    } catch {
      /* a broken cache is rebuilt, never trusted */
    }
  }
  const { parts, docs } = collectKnowledgeDocs({ root, nightDir });
  return { index: buildKnowledgeIndex(scopedDocs(docs, question)), cached: false, parts };
}

export function buildIndexFile({ root = ROOT, nightDir = "" } = {}) {
  const ctx = readEntryContext(root, "cli");
  const built = collectKnowledgeIndex({ root, nightDir, secrets: [] });
  const json = indexToJson(built.index);
  writeAt(root, KNOWLEDGE_INDEX_PATH, `${JSON.stringify(json, null, 2)}\n`);
  return { ...built, summary: indexSummary(built.index), entry: ctx, path: KNOWLEDGE_INDEX_PATH };
}

/** The answer entry point every surface can call. Reads the rules file first. */
export function runAsk({ root = ROOT, surface = "cli", question = "", fresh = false, nightDir = "", limit = 4, minScore, secrets = [] } = {}) {
  const ctx = readEntryContext(root, surface);
  const loaded = loadOrBuildIndex(root, { fresh, nightDir, question });
  const result = answerQuestion({
    question,
    index: loaded.index,
    rulesText: ctx.rulesText,
    limit,
    ...(minScore !== undefined ? { minScore } : {}),
    secrets,
  });
  return {
    ...result,
    surface,
    root,
    cached: loaded.cached,
    rulesPath: ctx.rulesPath,
    rulesPresent: ctx.rulesPresent,
    rulesText: ctx.rulesText,
  };
}

export function askCli(argv = process.argv.slice(2), { root = ROOT, stdout = console.log, stderr = console.error } = {}) {
  const clean = [...argv];
  const rootAt = clean.indexOf("--root");
  if (rootAt >= 0) {
    root = clean[rootAt + 1] || root;
    clean.splice(rootAt, 2);
  }
  const nightDir = flag(clean, "night-dir", "");
  const surface = flag(clean, "surface", "cli");
  const verb = words(clean)[0] || "ask";
  if (!["build", "search", "ask", "rules"].includes(verb)) {
    stderr("usage: ava-ask build | search <question> | ask <question> [--json] | rules");
    return 2;
  }
  if (verb === "build") {
    const out = buildIndexFile({ root, nightDir });
    stdout(`knowledge index: ${out.summary.docs} document(s), ${out.summary.terms} term(s), ${out.summary.bytes} bytes of docs; wrote ${out.path}; rules read: ${out.entry.rulesPresent ? "yes" : "no"}`);
    return 0;
  }
  const ctx = readEntryContext(root, surface);
  if (verb === "rules") {
    stdout(ctx.rulesBlock || "no rules file");
    return ctx.rulesPresent ? 0 : 1;
  }
  const question = words(clean).slice(1).join(" ");
  if (!question.trim()) {
    stderr(`usage: ava-ask ${verb} "question"`);
    return 2;
  }
  const loaded = loadOrBuildIndex(root, { fresh: has(clean, "fresh"), nightDir, question });
  if (verb === "search") {
    const limit = Number(flag(clean, "limit", "6")) || 6;
    const hits = searchKnowledge(loaded.index, question, { limit });
    if (has(clean, "json")) {
      stdout(JSON.stringify({ question, hits, cached: loaded.cached, rulesPath: ctx.rulesPath, rulesRead: Boolean(ctx.rulesText.trim()), rulesBlock: ctx.rulesBlock }, null, 2));
      return 0;
    }
    if (!hits.length) stdout(`no source in the index for "${question}"`);
    for (const hit of hits) stdout(`${hit.score.toFixed(3)} · ${hit.kind} · ${hit.source} · ${hit.title}`);
    return 0;
  }
  const result = answerQuestion({
    question,
    index: loaded.index,
    rulesText: ctx.rulesText,
    limit: Number(flag(clean, "limit", "4")) || 4,
  });
  const out = {
    ...result,
    surface,
    cached: loaded.cached,
    rulesPath: ctx.rulesPath,
    rulesPresent: ctx.rulesPresent,
  };
  if (has(clean, "json")) stdout(JSON.stringify(out, null, 2));
  else {
    stdout(out.reply);
    if (ctx.rulesBlock) stdout(`rules read: ${ctx.rulesPath}`);
  }
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(askCli());
}
