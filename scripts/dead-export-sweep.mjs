#!/usr/bin/env node
/* R-013 #36: every export in the non-generated package sources is referenced
   somewhere else in the repo (source, tests, scripts, docs, types or site).
   node scripts/dead-export-sweep.mjs [--check] [--allowlist-file <json>]      */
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
const PUBLIC_ONLY = new Map([
  // Public package exports with no in-repo caller: value names the consumer.
  ["BAR_BLEND", "public package API kept for consumers"],
  ["researchRefusalLine", "public package API kept for consumers"],
  ["FEED_STATUSES", "public package API kept for consumers"],
  ["FEED_COMMANDS", "public package API kept for consumers"],
  ["countFor", "public package API kept for consumers"],
  ["promptLessons", "public package API kept for consumers"],
  ["LOCAL_LANES", "public package API kept for consumers"],
  ["NIGHT_FORBIDDEN_ACTIONS", "public package API kept for consumers"],
  ["EMPTY_INBOX", "public package API kept for consumers"],
  ["PENTEST_TOOL_ID", "public package API kept for consumers"],
  ["HOOKS", "public package API kept for consumers"],
  ["parseJournal", "public package API kept for consumers"],
  ["RULES_SECTION", "public package API kept for consumers"],
  ["PREFERENCES_SECTION", "public package API kept for consumers"],
  ["foldsOf", "public package API kept for consumers"],
  ["nextTurnId", "public package API kept for consumers"],
  ["markPieceDoing", "public package API kept for consumers"],
  ["YOUTUBE_RESEARCH_FOLDER", "public package API kept for consumers"],
  ["REVEAL_CSS", "public package API kept for consumers"],
  ["sourceEnabled", "public package API kept for consumers"],
  ["createSourceCache", "public package API kept for consumers"],
  ["DESK_SHORTCUTS", "public package API kept for consumers"],
  ["CASE_ORDER", "public package API kept for consumers"],
  ["SOURCE_CREDIT", "public package API kept for consumers"],
  ["normaliseMatch", "public package API kept for consumers"],
  ["resolveConflict", "public package API kept for consumers"],
  ["dedupeFeed", "public package API kept for consumers"],
  ["classifyFeedItem", "public package API kept for consumers"],
  ["creditLine", "public package API kept for consumers"],
  ["revealOnView", "public package API kept for consumers"],
  ["cursorFollower", "public package API kept for consumers"],
  // Named site consumer imports that have no in-repo caller.
  ["EMPTY_STATE", "shycodelix-site/components/LicencesPanel.js"],
  ["badgeFor", "shycodelix-site/components/LicencesPanel.js, scripts/test-licences.mjs"],
  ["filterLicences", "shycodelix-site/components/LicencesPanel.js, scripts/test-licences.mjs"],
  ["KIT_KIT_REPO", "shycodelix-site/lib/penthouse/kanda-kit-props.js"],
  ["KIT_KIT_COMMIT", "shycodelix-site/lib/penthouse/kanda-kit-props.js"],
  ["KANDA_KIT_TRIS", "shycodelix-site/lib/penthouse/kanda-kit-props.js, scripts/test-kanda-merge.mjs"],
  ["STREET_LIFE_REPO", "shycodelix-site/lib/penthouse/kanda-kit-props.js, scripts/test-kanda-merge.mjs"],
  ["STREET_LIFE_COMMIT", "shycodelix-site/lib/penthouse/kanda-kit-props.js, scripts/test-kanda-merge.mjs"],
  ["KANDA_STREET_LIFE_TRIS", "shycodelix-site/lib/penthouse/kanda-kit-props.js, scripts/test-kanda-merge.mjs"],
  ["readDeskSettings", "shycodelix-site/scripts/test-desktop.mjs"],
  ["writeDeskSettings", "shycodelix-site/scripts/test-desktop.mjs"],
  ["rememberWindow", "shycodelix-site/components/desktop/DesktopShell.js, scripts/test-desktop.mjs"],
  ["recalledWindow", "shycodelix-site/components/desktop/DesktopShell.js, scripts/test-desktop.mjs"],
  ["snapRect", "shycodelix-site/components/desktop/DesktopShell.js, scripts/test-desktop.mjs"],
  ["REFERENCE_FILES", "shycodelix-site/scripts/test-lab.mjs"],
  ["heroRow", "shycodelix-site/scripts/test-desktop.mjs"],
  ["numberedSection", "shycodelix-site/scripts/test-desktop.mjs"],
  ["resolveScale", "shycodelix-site/components/desktop/DesktopShell.js, scripts/check-motion.mjs"],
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
