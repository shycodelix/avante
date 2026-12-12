#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:media — the three media invariants, as runnable checks:
   1. an export plan never downscales (crop stays inside the source);
   2. a caption line never runs outside the 9:16 safe area;
   3. an adopted file never lacks a licence entry (delegates to
      check-licences.mjs, run here so one command gates media work).
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { cropRect, planExport } from "../packages/avante-engine-sdk/src/media.js";
import { fitsSafeArea, popLines } from "../packages/avante-engine-sdk/src/captions.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];
const note = (message) => problems.push(message);

// 1. Zero downscale: every crop is inside the source at native size.
for (const source of [
  { width: 3840, height: 2160 },
  { width: 1920, height: 1080 },
  { width: 1280, height: 720 },
  { width: 720, height: 1280 },
]) {
  for (const aspect of ["9:16", "16:9", "1:1"]) {
    const crop = cropRect(source, aspect, { x: 0.5, y: 0.5 });
    if (crop.width > source.width || crop.height > source.height) {
      note(`downscaled export: ${aspect} crop ${crop.width}x${crop.height} exceeds ${source.width}x${source.height}`);
    }
    if (crop.x < 0 || crop.y < 0 || crop.x + crop.width > source.width || crop.y + crop.height > source.height) {
      note(`crop escapes source: ${JSON.stringify(crop)} in ${source.width}x${source.height}`);
    }
    // Full-height or full-width: a native crop touches one source edge fully.
    if (crop.width !== source.width && crop.height !== source.height) {
      note(`crop is a downscale, not a native rect: ${JSON.stringify(crop)}`);
    }
  }
  const plan = planExport({ source, aspect: "9:16", slug: "clip" });
  if (plan.crop.width > source.width || plan.crop.height > source.height) {
    note(`export plan downscales for ${source.width}x${source.height}`);
  }
}

// 2. Captions respect the safe area at phone widths.
const words = Array.from({ length: 24 }, (_, i) => ({
  text: `word${i}`,
  start: i * 0.4,
  end: i * 0.4 + 0.35,
}));
for (const line of popLines(words, 5)) {
  if (line.words.length > 5) note(`pop line has ${line.words.length} words (>5)`);
  if (!fitsSafeArea(line.text, 1080, 48)) note(`caption outside safe area: "${line.text}"`);
}
if (fitsSafeArea("a very long caption line that surely overflows the safe box", 1080, 48)) {
  note("safe-area check accepts an overflowing line");
}

// 3. Licence gate (media mode: adopted entries need Source + licence + author).
try {
  execFileSync(process.execPath, [path.join(root, "scripts", "check-licences.mjs"), "--media"], {
    stdio: "pipe",
    cwd: root,
  });
} catch (error) {
  note(`licence gate failed:\n${String(error.stdout ?? "")}${String(error.stderr ?? "")}`.trim());
}

if (problems.length) {
  console.error(`check:media — ${problems.length} problem${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  process.exit(1);
}
console.log("check:media ok: no downscaled exports, captions inside the safe area, licences gated");
