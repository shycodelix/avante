#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   clipfarm: the tree agrees with its own manifest.

   `Cargo.toml` pinned `96f50bbc` while `avante.manifest.json` recorded
   `8ea97e2f`, so the dependency and the record the drift gate reads named two
   commits. This pass moves the pin (and the one `Cargo.lock` source line) to
   the manifest's revision. Nothing else changes.

   Usage: node scripts/passes/clipfarm-pin.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");
const OLD = "96f50bbcdfa22b12d351ec4e496e66d54f4ceddb";

const result = await publishPatchSet({
  name: "clipfarm-pin-agrees",
  slug: "cargo-pin-matches-manifest",
  consumer: "shycodelix/clipfarm",
  dry,
  write: (dir) => {
    const manifest = JSON.parse(readFileSync(join(dir, "avante.manifest.json"), "utf8"));
    const revision = manifest.engine?.revision || manifest.revision;
    if (!/^[a-f0-9]{40}$/.test(revision || "")) throw new Error("the manifest has no 40-character revision");
    for (const file of ["Cargo.toml", "Cargo.lock"]) {
      const path = join(dir, file);
      const before = readFileSync(path, "utf8");
      if (!before.includes(OLD)) throw new Error(`${file} does not pin ${OLD}`);
      writeFileSync(path, before.split(OLD).join(revision));
    }
  },
  gate: (dir) => {
    const manifest = JSON.parse(readFileSync(join(dir, "avante.manifest.json"), "utf8"));
    const revision = manifest.engine?.revision || manifest.revision;
    const toml = readFileSync(join(dir, "Cargo.toml"), "utf8");
    const lock = readFileSync(join(dir, "Cargo.lock"), "utf8");
    const pinned = toml.match(/avante-engine\s*=\s*\{[^}]*rev\s*=\s*"([a-f0-9]+)"/);
    if (!pinned) throw new Error("Cargo.toml pins no avante-engine revision");
    if (pinned[1] !== revision) throw new Error(`Cargo.toml pins ${pinned[1]}, the manifest says ${revision}`);
    if (!lock.includes(`rev=${revision}`)) throw new Error("Cargo.lock does not name the manifest revision");
    if (toml.includes(OLD)) throw new Error("Cargo.toml still names the old revision");
    execFileSync(process.execPath, ["--check", "scripts/sync-avante.mjs"], { cwd: dir, stdio: "inherit" });
    console.log(`pin: Cargo.toml and Cargo.lock both name ${revision}`);
  },
  readme: baseReadme({
    title: "The Cargo pin and the manifest name the same commit",
    body:
      "`Cargo.toml` pinned `96f50bbc` while `avante.manifest.json` recorded\n" +
      "`8ea97e2f`. Two records of one dependency disagreed, and the drift gate reads\n" +
      "the manifest, so the tree could look pinned and build from another commit.\n\n" +
      "This set moves the pin in `Cargo.toml` and the one `Cargo.lock` source line to\n" +
      "the manifest's revision. The gate compares the two files and fails on any\n" +
      "difference; it also checks the lock. `cargo` is not on this machine, so the\n" +
      "lock is checked as text and the build is this repo's own CI step.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
