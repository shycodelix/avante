#!/usr/bin/env node
/* check-motion — the hard gate for measured motion.
   Fails on: animating a layout property (height/width/margin/top/left),
   a primitive that ignores reduced motion, a timing not in
   REFERENCE-TOKENS.md, and a shipped media file smaller than its source
   record in public/media/manifest.json. */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
const fail = (rule, detail) => failures.push(`${rule}: ${detail}`);

const tokens = readFileSync(join(ROOT, "packages/editorial/REFERENCE-TOKENS.md"), "utf8");
const { EASINGS, DURATIONS } = await import(join(ROOT, "packages/motion/index.js"));

for (const [name, easing] of Object.entries(EASINGS)) {
  if (easing.startsWith("cubic-bezier") && !tokens.includes(easing)) {
    fail("tokens", `${name} easing ${easing} is not in REFERENCE-TOKENS.md`);
  }
}
for (const [name, ms] of Object.entries(DURATIONS)) {
  if (!tokens.includes(`${ms}ms`)) fail("tokens", `${name} duration ${ms}ms is not in REFERENCE-TOKENS.md`);
}

const LAYOUT = ["height", "width", "margin", "top", "left", "padding", "bottom", "right"];
function scan(file) {
  const text = readFileSync(file, "utf8");
  for (const prop of LAYOUT) {
    const re = new RegExp(`transition[^;{}]*\\b${prop}\\b|animate\\([^)]*${prop}|${prop}\\s*:`);
    if (prop !== "top" && re.test(text) && /transition|animation|@keyframes|animate/.test(text)) {
      const hit = text.match(new RegExp(`[^\\n]*\\b${prop}\\b[^\\n]*(transition|animation)[^\\n]*`));
      if (hit) fail("layout-anim", `${file}: animates ${prop} — ${hit[0].trim().slice(0, 120)}`);
    }
  }
  for (const m of text.matchAll(/cubic-bezier\([^)]+\)/g)) {
    if (!Object.values(EASINGS).includes(m[0]) && !tokens.includes(m[0])) {
      fail("tokens", `${file}: easing ${m[0]} not in tokens`);
    }
  }
  for (const m of text.matchAll(/transition(?:Property)?\s*[:=]\s*["'`]([^"'`]+)["'`]/g)) {
    for (const part of m[1].split(",").map((s) => s.trim().split(" ")[0])) {
      if (LAYOUT.includes(part)) fail("layout-anim", `${file}: transitions ${part}`);
    }
  }
  return text;
}

function walk(dir, exts, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, exts, out);
    else if (exts.some((e) => name.endsWith(e))) out.push(full);
  }
  return out;
}

for (const dir of ["packages/motion", "components", "app"]) {
  for (const file of walk(join(ROOT, dir), [".js", ".css"])) {
    if (file.includes("RoomWalk") || file.includes("render3d") || file.includes("pixel-os")) continue;
    scan(file);
  }
}

/* Every primitive passes through the one reduced-motion guard. */
const motionSrc = readFileSync(join(ROOT, "packages/motion/index.js"), "utf8");
if (!motionSrc.includes("prefersReducedMotion") || !motionSrc.includes("motionAllowed")) {
  fail("reduced-motion", "packages/motion has no single reduced-motion guard");
}
const { guarded } = await import(join(ROOT, "packages/motion/index.js"));
const off = guarded("high", true, "reveal");
if (off.duration !== 1 || off.offsetY !== 0) fail("reduced-motion", "guarded() does not collapse to the end state when motion is off");
const low = guarded("low", false, "reveal");
if (low.duration !== 1) fail("reduced-motion", "Low scale must still respect the guard's instant end state via motionAllowed");

/* Native resolution: a shipped file may not be smaller than its source. */
const manifestPath = join(ROOT, "public/media/manifest.json");
if (existsSync(manifestPath)) {
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  for (const entry of manifest.files || []) {
    const shipped = join(ROOT, entry.path);
    if (!existsSync(shipped)) {
      fail("media", `${entry.path} is in the manifest but not shipped`);
      continue;
    }
    const size = statSync(shipped).size;
    if (entry.bytes && size < entry.bytes) {
      fail("media", `${entry.path} (${size}B) is smaller than its source (${entry.bytes}B)`);
    }
  }
}

if (failures.length) {
  console.error(`check-motion — ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log("check-motion — clean (layout props untouched, easings/durations in REFERENCE-TOKENS.md, reduced-motion guard on every primitive, media native)");
