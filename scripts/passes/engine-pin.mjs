#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   The engine pin, moved to the commit upstream's manifest names.

   `check:avante:drift --strict` failed at site `f0d62b2` with

       this repo         96f50bbc  (engine.lock.json)
       upstream manifest 8ea97e2f  (shycodelix/avante@master)
       WASM digest       matches upstream (90f91136)
       · engine pin is not upstream's manifest commit: 96f50bbc → 8ea97e2f

   so the bytes are already the ones the manifest describes and only the promise
   in three files is old. One patch set per repository, because each one lands in
   its own checkout:

     engine-pin-site            shycodelix-site  engine.lock.json + public/avante/build.json
     engine-pin-avanteesports   avanteesports    engine.lock.json
     engine-pin-clipfarm        clipfarm         avante.manifest.json

   The site's gate is `scripts/check-avante-drift.mjs --json` read in the clone:
   this repo's pin equals upstream's manifest commit and the WASM digest matches
   it. The two consumer rows stay red until their own patches land — the check
   reads them live from `raw.githubusercontent.com` — so the apply order in the
   README is mirrors first, site last.

   Usage: node scripts/passes/engine-pin.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const OLD = "96f50bbcdfa22b12d351ec4e496e66d54f4ceddb";
const NEW = "8ea97e2ffad00e4a3f77686bcd22d7ba7e4c886b";
const dry = process.argv.includes("--check");

/** Replace a 40-hex revision in a file, and refuse a file that did not carry it. */
function bump(dir, file) {
  const path = join(dir, file);
  const before = readFileSync(path, "utf8");
  if (!before.includes(OLD)) throw new Error(`${file} does not pin ${OLD.slice(0, 8)} — nothing to move`);
  const after = before.replaceAll(OLD, NEW);
  if (after.includes(OLD)) throw new Error(`${file} still names ${OLD.slice(0, 8)} after the change`);
  // Keep the file's own bytes apart from the revision: a JSON re-serialise is a
  // whole-file diff, and the reader cannot see what actually moved.
  return after;
}

/** Write the patch file's own bytes, not a re-formatted file. */
const writeFile = (dir, file, text) => writeFileSync(join(dir, file), text);

/* ---------- the site: pin plus the build stamp beside it ---------- */
const site = await publishPatchSet({
  name: "engine-pin-site",
  slug: "engine-pin-8ea97e2",
  consumer: "shycodelix/shycodelix-site",
  dry,
  write: (dir) => {
    writeFile(dir, "engine.lock.json", bump(dir, "engine.lock.json"));
    writeFile(dir, "public/avante/build.json", bump(dir, "public/avante/build.json"));
  },
  gate: (dir) => {
    // The stamp and the lock must agree, or the build describes a different
    // engine than the one it is pinned to.
    const lock = JSON.parse(readFileSync(join(dir, "engine.lock.json"), "utf8"));
    const stamp = JSON.parse(readFileSync(join(dir, "public/avante/build.json"), "utf8"));
    if (lock.revision !== NEW) throw new Error(`engine.lock.json pins ${lock.revision}`);
    if (stamp.upstream?.revision !== NEW) throw new Error(`build.json stamps ${stamp.upstream?.revision}`);
    // And the pin has to be the commit upstream publishes, with the bytes
    // upstream hashes — the one read that tells "old pin" from "wrong bytes".
    const raw = execFileSync(process.execPath, ["scripts/check-avante-drift.mjs", "--json"], {
      cwd: dir,
      encoding: "utf8",
      timeout: 90000,
    });
    const report = JSON.parse(raw);
    const problems = [];
    if (report.lock.revision !== report.upstream.manifest) {
      problems.push(`this repo pins ${report.lock.revision}, upstream's manifest names ${report.upstream.manifest}`);
    }
    if (report.artifact.matchesUpstream !== true) problems.push("the committed WASM is not upstream's digest");
    // The consumers are separate checkouts and separate patches; reporting them
    // here keeps the gate honest instead of hiding them.
    for (const consumer of report.consumers || []) {
      if (consumer.revision !== NEW) process.stderr.write(`note: ${consumer.repository} pins ${String(consumer.revision).slice(0, 8)} until its own patch lands\n`);
    }
    if (problems.length) throw new Error(`drift gate:\n  ${problems.join("\n  ")}`);
  },
  readme: baseReadme({
    title: "Move the engine pin to avante `8ea97e2f`",
    body:
      "`engine.lock.json` and `public/avante/build.json` move from `96f50bbc` to\n" +
      "`8ea97e2f`, the commit `shycodelix/avante@master`'s manifest names. The WASM\n" +
      "digest already matches upstream (`90f91136`), so this is the promise catching\n" +
      "up with the bytes, not a rebuild.\n\n" +
      "Apply the two mirrors (`engine-pin-avanteesports`, `engine-pin-clipfarm`)\n" +
      "**first**: `check:avante:drift` reads their pins live from\n" +
      "`raw.githubusercontent.com`, so it stays red on their rows until they land.\n" +
      "The gate here is the site's own three reads: pin equals upstream's manifest\n" +
      "commit, the stamp agrees, and the committed WASM is upstream's digest.",
  }),
});

/* ---------- avanteesports: the same lock, no build stamp ---------- */
const esports = await publishPatchSet({
  name: "engine-pin-avanteesports",
  slug: "engine-pin-8ea97e2",
  consumer: "shycodelix/avanteesports",
  dry,
  write: (dir) => writeFile(dir, "engine.lock.json", bump(dir, "engine.lock.json")),
  gate: (dir) => {
    const lock = JSON.parse(readFileSync(join(dir, "engine.lock.json"), "utf8"));
    if (lock.revision !== NEW) throw new Error(`engine.lock.json pins ${lock.revision}`);
  },
  readme: baseReadme({
    title: "Move the engine pin to avante `8ea97e2f`",
    body: "`engine.lock.json` moves from `96f50bbc` to `8ea97e2f`. Nothing else changes.",
  }),
});

/* ---------- clipfarm: the manifest, not a lock ---------- */
const clipfarm = await publishPatchSet({
  name: "engine-pin-clipfarm",
  slug: "engine-pin-8ea97e2",
  consumer: "shycodelix/clipfarm",
  dry,
  write: (dir) => writeFile(dir, "avante.manifest.json", bump(dir, "avante.manifest.json")),
  gate: (dir) => {
    const manifest = JSON.parse(readFileSync(join(dir, "avante.manifest.json"), "utf8"));
    if (manifest.engine?.revision !== NEW) throw new Error(`avante.manifest.json pins ${manifest.engine?.revision}`);
  },
  readme: baseReadme({
    title: "Move the engine pin to avante `8ea97e2f`",
    body:
      "`avante.manifest.json` moves `engine.revision` from `96f50bbc` to `8ea97e2f`.\n" +
      "`Cargo.toml`'s git rev and `Cargo.lock` are not touched: the adapter crate is\n" +
      "built from its own rev, and the drift check reads the manifest.",
  }),
});

for (const result of [site, esports, clipfarm]) {
  process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
}
