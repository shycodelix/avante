#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   vendor-clipfarm — copy the whole clipfarm repository into vendor/clipfarm.

   clipfarm is its own repository with its own MIT licence, Cargo workspace and
   build. It is vendored whole, never merged into Avante's MIT source tree, and
   every file is pinned by sha256 in registry/clipfarm-vendor.json so a hand
   edit or a dropped file is a failed check rather than a silent fork.

     node scripts/vendor-clipfarm.mjs --clone     # fetch the pinned commit and copy
     node scripts/vendor-clipfarm.mjs --from DIR  # copy an existing checkout
     node scripts/vendor-clipfarm.mjs --check     # prove vendor/clipfarm is whole
     node scripts/vendor-clipfarm.mjs             # print the pin and usage
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const MANIFEST_PATH = "registry/clipfarm-vendor.json";
export const DEFAULT_FOLDER = "vendor/clipfarm";

const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");

/** Every file under a directory, as sorted `/`-separated relative paths. */
export function walk(dir, base = dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    if (name === ".git") continue;
    const full = join(dir, name);
    const stat = lstatSync(full);
    if (stat.isDirectory()) out.push(...walk(full, base));
    else if (stat.isFile()) out.push(relative(base, full).split(sep).join("/"));
  }
  return out;
}

export function readManifest(root = ROOT) {
  return JSON.parse(readFileSync(join(root, MANIFEST_PATH), "utf8"));
}

/** The file digests of a tree, keyed by relative path. */
export function digests(dir) {
  const files = {};
  let bytes = 0;
  for (const path of walk(dir)) {
    const buffer = readFileSync(join(dir, path));
    files[path] = sha256(buffer);
    bytes += buffer.length;
  }
  return { files, bytes };
}

/**
 * Prove `vendor/clipfarm` is the pinned clipfarm tree, file for file.
 * Returns a list of faults; an empty list is the proof.
 */
export function verifyVendor({ root = ROOT, manifest = readManifest(root) } = {}) {
  const faults = [];
  if (!manifest || typeof manifest !== "object") return ["clipfarm-vendor.json is not an object"];
  if (manifest.licence !== "MIT") faults.push(`manifest licence is ${JSON.stringify(manifest.licence)}, expected MIT`);
  const folder = manifest.folder || DEFAULT_FOLDER;
  const target = join(root, folder);
  if (!existsSync(target)) return [`${folder} is missing; run node scripts/vendor-clipfarm.mjs --clone`];
  const expected = manifest.files && typeof manifest.files === "object" ? manifest.files : {};
  const expectedPaths = Object.keys(expected).sort();
  if (expectedPaths.length === 0) faults.push("manifest lists no files; the vendoring run has not stamped it yet");
  const actualPaths = walk(target);
  const actualSet = new Set(actualPaths);
  const expectedSet = new Set(expectedPaths);
  for (const path of expectedPaths) {
    if (!actualSet.has(path)) faults.push(`${folder}/${path} is missing`);
    else {
      const got = sha256(readFileSync(join(target, path)));
      if (got !== expected[path]) faults.push(`${folder}/${path} changed after it was vendored`);
    }
  }
  for (const path of actualPaths) {
    if (!expectedSet.has(path)) faults.push(`${folder}/${path} is not in the pinned manifest`);
  }
  const licencePath = join(target, "LICENSE");
  if (!existsSync(licencePath)) faults.push(`${folder}/LICENSE is missing`);
  else {
    const text = readFileSync(licencePath, "utf8");
    if (!/MIT License/.test(text) || !/Permission is hereby granted, free of charge/.test(text)) {
      faults.push(`${folder}/LICENSE is not the clipfarm MIT licence`);
    }
  }
  for (const required of ["Cargo.toml", "Cargo.lock", "crates/clipfarm-core/src/lib.rs", "crates/clipfarm-cli/src/main.rs"]) {
    if (!existsSync(join(target, required))) faults.push(`${folder}/${required} is missing`);
  }
  return faults;
}

function cloneAt(repo, commit) {
  const dir = mkdtempSync(join(tmpdir(), "clipfarm-vendor-"));
  const run = (args) => execFileSync("git", args, { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  run(["init", "--quiet"]);
  run(["remote", "add", "origin", repo]);
  run(["fetch", "--quiet", "--depth", "1", "origin", commit]);
  run(["checkout", "--quiet", "FETCH_HEAD"]);
  return dir;
}

/** Copy a clipfarm checkout into `folder` and stamp the manifest. */
export function vendor({ root = ROOT, source, manifest = readManifest(root) } = {}) {
  if (!source) throw new Error("vendor-clipfarm: a source checkout is required");
  const folder = manifest.folder || DEFAULT_FOLDER;
  const target = join(root, folder);
  rmSync(target, { recursive: true, force: true });
  mkdirSync(dirname(target), { recursive: true });
  cpSync(source, target, {
    recursive: true,
    filter: (entry) => basename(entry) !== ".git",
  });
  const { files, bytes } = digests(target);
  const next = {
    ...manifest,
    folder,
    licence: "MIT",
    files,
    count: Object.keys(files).length,
    bytes,
  };
  writeFileSync(join(root, MANIFEST_PATH), `${JSON.stringify(next, null, 2)}\n`);
  return next;
}

function main(argv = process.argv.slice(2)) {
  const manifest = readManifest();
  if (argv.includes("--check")) {
    const faults = verifyVendor({ manifest });
    if (faults.length) {
      for (const fault of faults) console.error(`vendor-clipfarm: ${fault}`);
      console.error(`vendor-clipfarm: ${faults.length} fault(s) in ${manifest.folder || DEFAULT_FOLDER}`);
      return 1;
    }
    console.log(
      `vendor-clipfarm: ${manifest.count || Object.keys(manifest.files || {}).length} files match clipfarm at ${String(manifest.commit).slice(0, 12)} (${manifest.licence})`,
    );
    return 0;
  }
  if (argv.includes("--clone")) {
    const scratch = cloneAt(manifest.repo, manifest.commit);
    try {
      const next = vendor({ source: scratch, manifest });
      console.log(
        `vendor-clipfarm: copied ${next.count} files (${next.bytes} bytes) from ${manifest.repo} at ${manifest.commit} into ${next.folder}`,
      );
      return 0;
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }
  const fromIndex = argv.indexOf("--from");
  if (fromIndex >= 0) {
    const source = argv[fromIndex + 1];
    if (!source) {
      console.error("vendor-clipfarm: --from needs a directory");
      return 2;
    }
    const next = vendor({ source, manifest });
    console.log(`vendor-clipfarm: copied ${next.count} files from ${source} into ${next.folder}`);
    return 0;
  }
  console.log(`clipfarm pin: ${manifest.repo} @ ${manifest.commit} -> ${manifest.folder} (${manifest.licence})`);
  console.log("usage: node scripts/vendor-clipfarm.mjs --clone | --from DIR | --check");
  return 0;
}

if (process.argv[1] && basename(process.argv[1]) === "vendor-clipfarm.mjs") {
  process.exit(main());
}
