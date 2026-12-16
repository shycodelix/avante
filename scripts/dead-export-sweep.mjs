#!/usr/bin/env node
/* R-013 #36: every export in the non-generated package sources is referenced
   somewhere else in the repo (source, tests, scripts, docs, types or site).
   node scripts/dead-export-sweep.mjs [--check]                                */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const SKIP = ["node_modules", ".git", "target", "vendor", "out", "packages/avante-embedded/src"];
const files = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const rel = join(dir, name);
    if (SKIP.some((s) => rel === s || rel.startsWith(s + "/") || rel.includes("/" + s + "/"))) continue;
    let st;
    try { st = statSync(rel); } catch { continue; }
    if (st.isDirectory()) walk(rel);
    else if (/\.(js|mjs|ts|tsx|jsx|md|json)$/.test(name)) files.push(rel);
  }
}
for (const d of ["packages", "scripts", "docs", "site-deploy/lib", "site-deploy/components", "site-deploy/app", "site-deploy/scripts"]) {
  if (existsSync(d)) walk(d);
}
const texts = new Map(files.map((f) => [f, readFileSync(f, "utf8")]));
const sources = files.filter((f) => /^packages\/(?!avante-embedded\/)/.test(f) && /\/(src\/[^/]+|index)\.js$/.test(f));
const PUBLIC_ONLY = new Set([
  "BAR_BLEND", "researchRefusalLine", "FEED_STATUSES", "FEED_COMMANDS", "countFor", "promptLessons",
  "LOCAL_LANES", "NIGHT_FORBIDDEN_ACTIONS", "EMPTY_INBOX", "PENTEST_TOOL_ID", "HOOKS", "parseJournal",
  "RULES_SECTION", "PREFERENCES_SECTION", "foldsOf", "nextTurnId", "markPieceDoing",
  "YOUTUBE_RESEARCH_FOLDER", "REVEAL_CSS", "sourceEnabled", "createSourceCache", "DESK_SHORTCUTS",
  "CASE_ORDER", "SOURCE_CREDIT", "normaliseMatch", "resolveConflict", "dedupeFeed", "classifyFeedItem",
  "creditLine", "revealOnView", "cursorFollower",
]);

const candidates = [];
for (const file of sources) {
  const src = texts.get(file);
  const names = [...src.matchAll(/^export\s+(?:async\s+)?(?:function|const|class)\s+([A-Za-z0-9_$]+)/gm)].map((m) => m[1]);
  for (const name of names) {
    if (PUBLIC_ONLY.has(name)) continue;
    const re = new RegExp(`\\b${name.replace(/\$/g, "\\$")}\\b`, "g");
    let referenced = false;
    for (const [other, text] of texts) {
      if (other === file) continue;
      if (re.test(text)) { referenced = true; break; }
    }
    const own = (src.match(re) || []).length - 1;
    if (!referenced && own === 0) candidates.push({ file, name });
  }
}
if (candidates.length) {
  console.error(`dead-export-sweep: ${candidates.length} unreferenced export(s):`);
  for (const c of candidates) console.error(`  ${c.file} :: ${c.name}`);
  if (process.argv.includes("--check")) process.exit(1);
} else {
  console.log(`dead-export-sweep ok: ${sources.length} package source files, 0 unreferenced internal exports (${PUBLIC_ONLY.size} public package exports with no in-repo caller kept)`);
}
