#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   fixture-consumers — three consumers on disk that agree with each other.

   `sync-avante --check` is the gate that says the family is coherent, and it
   only has something to say where all three checkouts exist. A clean checkout
   of this repository has none of them, so the gate had no coverage in CI. This
   writes the smallest tree each consumer's own pin language needs — a lock and
   its build stamp, a workspace rev and the manifest baked beside it — pinned to
   one revision, so the check runs over the real code paths.

     node scripts/fixture-consumers.mjs <dir> [revision] [--drift <id>]
                                                      [--drift-to <revision>]

   `--drift` leaves exactly one consumer on another revision, which is how the
   check's failure path is tested without hand-editing a lock: a family that is
   coherent everywhere except one pin has to name that one.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPOSITORY = "shycodelix/avante";

/** The consumers a fixture writes, in the order they are named in a report. */
export const FIXTURE_CONSUMERS = ["shycodelix-site", "clipfarm", "avanteesports"];

/**
 * Write the three consumers under `directory`, every file pinned to `revision`
 * except the one `drift` names. Deliberately minimal: each writer names the file
 * its consumer's CI reads, so the fixture proves `inspect()` rather than a
 * fixture-shaped near miss.
 */
export function writeFixtureConsumers(directory, revision, { drift = null } = {}) {
  const write = (relative, contents) => {
    const file = join(directory, relative);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, contents);
  };
  const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
  // A drifted fixture is one consumer on a revision of its own, not one file out
  // of step with the rest of that consumer: all three pin languages move.
  const pin = (id) => (drift && drift.id === id ? drift.revision : revision);
  const lock = (id) => json({ repository: REPOSITORY, revision: pin(id) });

  // shycodelix-site: a lock, plus the build stamp its own wasm build writes.
  write("shycodelix-site/package.json", json({ name: "shycodelix-site", private: true }));
  write("shycodelix-site/engine.lock.json", lock("shycodelix-site"));
  write(
    "shycodelix-site/public/avante/build.json",
    json({ upstream: { repository: REPOSITORY, revision: pin("shycodelix-site") } }),
  );

  // clipfarm: the workspace rev, the revision Cargo.lock resolved, and the
  // manifest the consumer's own bake script stamps.
  write("clipfarm/package.json", json({ name: "clipfarm", private: true }));
  write(
    "clipfarm/Cargo.toml",
    `[package]\nname = "clipfarm"\nversion = "0.1.0"\n\n[dependencies]\n` +
      `avante-engine = { git = "https://github.com/${REPOSITORY}", rev = "${pin("clipfarm")}" }\n`,
  );
  write(
    "clipfarm/Cargo.lock",
    `[[package]]\nname = "avante-engine"\nversion = "0.1.0"\n` +
      `source = "git+https://github.com/${REPOSITORY}#${pin("clipfarm")}"\n`,
  );
  write("clipfarm/avante.manifest.json", json({ engine: { repository: REPOSITORY, revision: pin("clipfarm") } }));

  // avanteesports: one lock, checked by its own check-engine-pin.
  write("avanteesports/package.json", json({ name: "avanteesports", private: true }));
  write("avanteesports/engine.lock.json", lock("avanteesports"));

  return directory;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const flag = (name) => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] : undefined;
  };
  const directory = args[0];
  if (!directory || directory.startsWith("--")) {
    console.error(
      "usage: node scripts/fixture-consumers.mjs <directory> [revision] [--drift <id>] [--drift-to <revision>]",
    );
    process.exit(1);
  }
  // A revision passed positionally must not swallow the next flag.
  const positional = args[1] && !args[1].startsWith("--") ? args[1] : undefined;
  const revision =
    flag("--revision") ??
    positional ??
    execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();

  const driftId = flag("--drift");
  if (driftId && !FIXTURE_CONSUMERS.includes(driftId)) {
    console.error(`--drift: ${driftId} is not one of ${FIXTURE_CONSUMERS.join(", ")}`);
    process.exit(1);
  }
  const driftTarget = driftId ? (flag("--drift-to") ?? `${revision}^`) : null;
  // Resolved to a full sha: a fixture that pins `HEAD^` literal would pass the
  // scan for a reason no consumer checkout can reproduce.
  const drift = driftId
    ? {
        id: driftId,
        revision: execFileSync("git", ["rev-parse", "--verify", `${driftTarget}^{commit}`], {
          cwd: ROOT,
          encoding: "utf8",
        }).trim(),
      }
    : null;

  const target = writeFixtureConsumers(resolve(directory), revision, { drift });
  console.log(
    `fixture consumers pinned to ${revision} in ${target}` +
      `${drift ? ` (${drift.id} drifted to ${drift.revision.slice(0, 12)})` : ""}`,
  );
}
