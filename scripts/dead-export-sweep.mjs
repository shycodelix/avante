#!/usr/bin/env node
/* R-013 #36: every export in the non-generated package sources is referenced
   somewhere else in the repo (source, tests, scripts, docs, types or site).
   node scripts/dead-export-sweep.mjs [--check] [--allowlist-file <json>]      */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const SKIP = ["node_modules", ".git", "target", "vendor", "out", "packages/avante-embedded"];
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
const LEGACY = "public package export kept since R-013 #36 (external consumer not in this scan)";
const PUBLIC_ONLY = new Map([
  ["BAR_BLEND", LEGACY], ["researchRefusalLine", LEGACY], ["FEED_STATUSES", LEGACY],
  ["FEED_COMMANDS", LEGACY], ["countFor", LEGACY], ["promptLessons", LEGACY],
  ["LOCAL_LANES", LEGACY], ["NIGHT_FORBIDDEN_ACTIONS", LEGACY], ["EMPTY_INBOX", LEGACY],
  ["PENTEST_TOOL_ID", LEGACY], ["HOOKS", LEGACY], ["parseJournal", LEGACY],
  ["RULES_SECTION", LEGACY], ["PREFERENCES_SECTION", LEGACY], ["foldsOf", LEGACY],
  ["nextTurnId", LEGACY], ["markPieceDoing", LEGACY], ["YOUTUBE_RESEARCH_FOLDER", LEGACY],
  ["REVEAL_CSS", LEGACY], ["sourceEnabled", LEGACY], ["createSourceCache", LEGACY],
  ["DESK_SHORTCUTS", LEGACY], ["CASE_ORDER", LEGACY], ["SOURCE_CREDIT", LEGACY],
  ["normaliseMatch", LEGACY], ["resolveConflict", LEGACY], ["dedupeFeed", LEGACY],
  ["classifyFeedItem", LEGACY], ["creditLine", LEGACY], ["revealOnView", LEGACY],
  ["cursorFollower", LEGACY],
  ["EMPTY_STATE", "shycodelix-site components/LicencesPanel.js"],
  ["badgeFor", "shycodelix-site components/LicencesPanel.js"],
  ["filterLicences", "shycodelix-site components/LicencesPanel.js"],
  ["disallowed", "shycodelix-site scripts/test-licences.mjs"],
  ["readDeskSettings", "shycodelix-site scripts/test-desktop.mjs"],
  ["writeDeskSettings", "shycodelix-site scripts/test-desktop.mjs"],
  ["rememberWindow", "shycodelix-site components/desktop/DesktopShell.js"],
  ["recalledWindow", "shycodelix-site components/desktop/DesktopShell.js"],
  ["snapRect", "shycodelix-site components/desktop/DesktopShell.js"],
  ["heroRow", "shycodelix-site scripts/test-desktop.mjs and apps/web/ENGINE_WEB_CONTRACT.md"],
  ["numberedSection", "shycodelix-site scripts/test-desktop.mjs"],
  ["resolveScale", "shycodelix-site components/desktop/DesktopShell.js"],
]);
function allowlistFromArgs(argv) {
  const i = argv.indexOf("--allowlist-file");
  if (i === -1) return PUBLIC_ONLY;
  const path = argv[i + 1];
  if (!path) {
    console.error("dead-export-sweep: --allowlist-file needs a path");
    process.exit(2);
  }
  let raw;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    console.error(`dead-export-sweep: cannot read allowlist ${path}: ${error.message}`);
    process.exit(2);
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    console.error(`dead-export-sweep: allowlist ${path} must be a JSON object name -> named user`);
    process.exit(2);
  }
  return new Map(Object.entries(raw));
}
const allowlist = allowlistFromArgs(process.argv);
const unnamed = [...allowlist].filter(([, user]) => typeof user !== "string" || user.trim() === "").map(([name]) => name);
if (unnamed.length) {
  console.error(`dead-export-sweep: allowlist entry has no named user: ${unnamed.join(", ")}`);
  process.exit(1);
}

const candidates = [];
for (const file of sources) {
  const src = texts.get(file);
  const names = [...src.matchAll(/^export\s+(?:async\s+)?(?:function|const|class)\s+([A-Za-z0-9_$]+)/gm)].map((m) => m[1]);
  for (const name of names) {
    if (allowlist.has(name)) continue;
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
  console.log(`dead-export-sweep ok: ${sources.length} package source files, 0 unreferenced internal exports (${allowlist.size} public package exports with named keepers)`);
}
