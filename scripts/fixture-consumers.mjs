#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   fixture-consumers — three consumers on disk that agree with each other.

   `sync-avante --check` is the gate that says the family is coherent, and it
   only has something to say where all three checkouts exist. A clean checkout
   of this repository has none of them, so the gate had no coverage in CI. This
   writes the smallest tree each consumer's own pin language needs — a lock and
   its build stamp, a workspace rev and the manifest baked beside it — pinned to
   one revision, so the check runs over the real code paths.

     node scripts/fixture-consumers.mjs <dir> [revision]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPOSITORY = "shycodelix/avante";

/**
 * Write the three consumers under `directory`, every file pinned to `revision`.
 * Deliberately minimal: each writer names the file its consumer's CI reads, so
 * the fixture proves `inspect()` rather than a fixture-shaped near miss.
 */
export function writeFixtureConsumers(directory, revision) {
  const write = (relative, contents) => {
    const file = join(directory, relative);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, contents);
  };
  const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
  const lock = json({ repository: REPOSITORY, revision });

  // shycodelix-site: a lock, plus the build stamp its own wasm build writes.
  write("shycodelix-site/package.json", json({ name: "shycodelix-site", private: true }));
  write("shycodelix-site/engine.lock.json", lock);
  write("shycodelix-site/public/avante/build.json", json({ upstream: { repository: REPOSITORY, revision } }));

  // clipfarm: the workspace rev, the revision Cargo.lock resolved, and the
  // manifest the consumer's own bake script stamps.
  write("clipfarm/package.json", json({ name: "clipfarm", private: true }));
  write(
    "clipfarm/Cargo.toml",
    `[package]\nname = "clipfarm"\nversion = "0.1.0"\n\n[dependencies]\n` +
      `avante-engine = { git = "https://github.com/${REPOSITORY}", rev = "${revision}" }\n`,
  );
  write(
    "clipfarm/Cargo.lock",
    `[[package]]\nname = "avante-engine"\nversion = "0.1.0"\n` +
      `source = "git+https://github.com/${REPOSITORY}#${revision}"\n`,
  );
  write("clipfarm/avante.manifest.json", json({ engine: { repository: REPOSITORY, revision } }));

  // avanteesports: one lock, checked by its own check-engine-pin.
  write("avanteesports/package.json", json({ name: "avanteesports", private: true }));
  write("avanteesports/engine.lock.json", lock);

  return directory;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const directory = process.argv[2];
  if (!directory) {
    console.error("usage: node scripts/fixture-consumers.mjs <directory> [revision]");
    process.exit(1);
  }
  const revision =
    process.argv[3] ?? execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
  const target = writeFixtureConsumers(resolve(directory), revision);
  console.log(`fixture consumers pinned to ${revision} in ${target}`);
}
