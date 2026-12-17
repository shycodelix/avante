#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check-clipfarm-sunset — the clipfarm repo is sunsetting.

   Proves four things:
   1. no active path in this checkout points at the clipfarm repository,
      its remote, its relock workflow, or a clone/fetch of it;
   2. no sync or publish list still names clipfarm as a consumer;
   3. the vendored copy under vendor/clipfarm is whole and still MIT;
   4. which local tools clipfarm needs are present on this machine.

   Usage:
     node scripts/check-clipfarm-sunset.mjs
     node scripts/check-clipfarm-sunset.mjs --json
   --------------------------------------------------------------------------- */

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { readManifest, verifyVendor } from "./vendor-clipfarm.mjs";
import { resolveClipfarmBinary } from "./lib/video-runner.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Provenance and historical records may name the old repo; active paths may not. */
const PROVENANCE_FILES = new Set([
  "ROADMAP_LEDGER.md",
  "docs/roadmap.md",
  "docs/ABSORB-LEDGER.md",
  "docs/video-editing.md",
  "CHANGELOG.md",
  "status.json",
  "licenses.json",
  "THIRD_PARTY_NOTICES.md",
  "lib/licences.generated.js",
  "registry/clipfarm-vendor.json",
  "scripts/notices.mjs",
  "scripts/test-clipfarm-vendor.mjs",
  "scripts/check-clipfarm-sunset.mjs",
  "scripts/test-clipfarm-sunset.mjs",
]);
const PROVENANCE_PREFIXES = ["vendor/", "patches/", "packages/avante-embedded/", "briefs/", "memory/"];
const REPO_POINTER = /shycodelix\/clipfarm|github\.com\/shycodelix\/clipfarm|avante-relock/i;
const SYNC_FILES = [
  "scripts/sync-avante.mjs",
  "scripts/avante-sync.mjs",
  "scripts/dispatch-consumers.mjs",
  "scripts/consumer-convergence.mjs",
  "scripts/fixture-consumers.mjs",
  "scripts/sync-skills.mjs",
  ".github/workflows/engine.yml",
];
const RETIRED_WORKFLOWS = [".github/workflows/vendor-clipfarm.yml", ".github/workflows/publish-absorb-clipfarm.yml"];
const VENDOR_FETCH = /--clone\b|cloneAt\b|\bgit\s+(?:fetch|clone)\b|["']remote["']\s*,\s*["']add["']/i;

function isProvenance(path) {
  return PROVENANCE_FILES.has(path) || PROVENANCE_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/** Active files that still point at the clipfarm repo. */
export function findRepoPointers(files) {
  const faults = [];
  for (const [path, text] of Object.entries(files)) {
    if (isProvenance(path)) continue;
    const match = REPO_POINTER.exec(text);
    if (match) faults.push(`${path}: points at the clipfarm repo (${match[0]})`);
  }
  return faults;
}

/** Sync and publish lists that still name clipfarm as a consumer. */
export function findSyncListEntries(files) {
  const faults = [];
  for (const path of SYNC_FILES) {
    if (!(path in files)) continue;
    if (/\bclipfarm\b/i.test(files[path])) {
      faults.push(`${path}: still names clipfarm in a sync/publish path`);
    }
  }
  for (const path of RETIRED_WORKFLOWS) {
    if (path in files) faults.push(`${path}: retired clipfarm workflow is still present`);
  }
  return faults;
}

/** The vendor tool must not clone or fetch the old repo. */
export function findVendorFetches(files) {
  const text = files["scripts/vendor-clipfarm.mjs"] || "";
  const match = VENDOR_FETCH.exec(text);
  return match ? [`scripts/vendor-clipfarm.mjs: still fetches the clipfarm repo (${match[0]})`] : [];
}

/** Read active text files from git; binary and provenance trees are skipped. */
export function readActiveFiles(root = ROOT) {
  const paths = execFileSync(
    "git",
    [
      "ls-files",
      "-z",
      "--",
      ".",
      ":(exclude)vendor/**",
      ":(exclude)patches/**",
      ":(exclude)packages/avante-embedded/**",
      ":(exclude)briefs/**",
      ":(exclude)memory/**",
    ],
    { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  )
    .split("\0")
    .filter(Boolean)
    .filter((path) => !isProvenance(path));
  const files = {};
  for (const path of paths) {
    let bytes;
    try {
      bytes = readFileSync(join(root, path));
    } catch {
      continue;
    }
    if (bytes.includes(0)) continue;
    files[path] = bytes.toString("utf8");
  }
  return files;
}

function commandStatus(name, args = ["--version"], env = process.env) {
  const result = spawnSync(name, args, { encoding: "utf8", env });
  if (result.error) return { present: false, command: name };
  return {
    present: true,
    command: name,
    version: String(result.stdout || result.stderr || "").trim().split(/\r?\n/)[0] || "",
  };
}

export function localTools({ root = ROOT, env = process.env } = {}) {
  const binary = resolveClipfarmBinary({ root, env });
  return {
    ffmpeg: commandStatus(env.CLIPFARM_FFMPEG || "ffmpeg", ["-version"], env),
    ffprobe: commandStatus("ffprobe", ["-version"], env),
    cargo: commandStatus("cargo", ["--version"], env),
    rustc: commandStatus("rustc", ["--version"], env),
    clipfarm: {
      present: existsSync(binary),
      path: binary,
      source: env.CLIPFARM_BIN ? "CLIPFARM_BIN" : "vendor/clipfarm",
    },
  };
}

export function checkSunset({ root = ROOT, files = readActiveFiles(root), tools = true } = {}) {
  const faults = [
    ...findRepoPointers(files),
    ...findSyncListEntries(files),
    ...findVendorFetches(files),
  ];
  try {
    const manifest = readManifest(root);
    faults.push(...verifyVendor({ root, manifest }).map((fault) => `vendor check: ${fault}`));
  } catch (error) {
    faults.push(`vendor check: ${error?.message || error}`);
  }
  return { ok: faults.length === 0, faults, tools: tools ? localTools({ root }) : null };
}

function main(argv = process.argv.slice(2)) {
  const result = checkSunset();
  if (argv.includes("--json")) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    if (result.ok) {
      console.log("clipfarm sunset: ok — vendored copy whole, no active sync/publish path points at the clipfarm repo");
    } else {
      for (const fault of result.faults) console.error(`clipfarm sunset: ${fault}`);
      console.error(`clipfarm sunset: ${result.faults.length} fault(s)`);
    }
    const tools = result.tools;
    console.log(
      `local tools: ffmpeg=${tools.ffmpeg.present ? "present" : "missing"} ` +
        `ffprobe=${tools.ffprobe.present ? "present" : "missing"} ` +
        `cargo=${tools.cargo.present ? "present" : "missing"} ` +
        `rustc=${tools.rustc.present ? "present" : "missing"} ` +
        `clipfarm=${tools.clipfarm.present ? tools.clipfarm.path : "missing"}`,
    );
  }
  return result.ok ? 0 : 1;
}

if (process.argv[1] && basename(process.argv[1]) === "check-clipfarm-sunset.mjs") {
  process.exit(main());
}
