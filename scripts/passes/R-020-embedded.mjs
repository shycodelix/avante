#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   R-020/R-021.3: every consumer carries the engine, the memory and the ledger.

   Master brief sections 20 and 21.3. A consumer builds from
   `packages/avante-embedded/`, a full copy at a pinned commit, with
   `AVA_MEMORY.md`, `ENGINE_CONTRACT.md` and `ROADMAP_LEDGER.md` in `docs/`. It
   never fetches `shycodelix/avante` to build or to answer.

   The gate runs in the clone and reads no network: every digest in the
   manifest, then an import of the copy, then the copy's seven plugins. This is
   the offline half of section 20's proof. The other half is the consumer's own
   build with the engine repo unreachable, which runs where its toolchain is.

   Usage: node scripts/passes/R-020-embedded.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, git, publishPatchSet, ROOT } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");
const CHECK = "scripts/passes/data/check-embedded.mjs";
const revision = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();

const CONSUMERS = [
  { repo: "shycodelix/shycodelix-site", name: "embedded-site" },
  { repo: "shycodelix/avanteesports", name: "embedded-avanteesports" },
  { repo: "shycodelix/clipfarm", name: "embedded-clipfarm" },
];

for (const consumer of CONSUMERS) {
  const result = await publishPatchSet({
    name: consumer.name,
    slug: "packages-avante-embedded",
    consumer: consumer.repo,
    dry,
    // The copy is built here from the SDK and the three documents, so the
    // consumer receives exactly what this repository's `npm run embedded:check`
    // has just verified.
    write: (dir) => {
      const source = join(ROOT, "packages/avante-embedded");
      if (!existsSync(join(source, "embedded.manifest.json"))) {
        throw new Error("packages/avante-embedded is not built: run npm run embedded:build");
      }
      rmSync(join(dir, "packages/avante-embedded"), { recursive: true, force: true });
      cpSync(source, join(dir, "packages/avante-embedded"), { recursive: true });
      const manifestPath = join(dir, "packages/avante-embedded/embedded.manifest.json");
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
      manifest.revision = revision;
      writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

      // The memory and the ledger travel as documents; the check script is the
      // consumer's own gate and ships beside them, not inside the copy.
      const check = readFileSync(join(ROOT, CHECK), "utf8");
      mkdirSync(join(dir, "scripts"), { recursive: true });
      writeFileSync(join(dir, "scripts/check-embedded.mjs"), check);
    },
    gate: (dir) => {
      execFileSync(process.execPath, ["scripts/check-embedded.mjs"], { cwd: dir, stdio: "inherit" });
      // The copied JavaScript must at least parse everywhere it lands.
      for (const file of ["packages/avante-embedded/src/index.js", "packages/avante-embedded/src/plugins/index.js"]) {
        execFileSync(process.execPath, ["--check", file], { cwd: dir, stdio: "inherit" });
      }
    },
    readme: baseReadme({
      title: "Carry the engine, the memory and the ledger offline",
      body:
        "`packages/avante-embedded/` is a full copy of the engine SDK at a pinned commit,\n" +
        "with `AVA_MEMORY.md`, `ENGINE_CONTRACT.md` and `ROADMAP_LEDGER.md` in its\n" +
        "`docs/`. A build reads this copy and never fetches `shycodelix/avante`, so the\n" +
        "consumer still builds and still answers when the engine repo is unreachable.\n\n" +
        "`embedded.manifest.json` records a sha256 for every file, and\n" +
        "`scripts/check-embedded.mjs` fails on a digest that does not match or a copy\n" +
        "that cannot import. Run it in this consumer's CI beside its build.\n\n" +
        "The gate in this patch set ran in the clone with no network: every digest, an\n" +
        "import of `src/index.js`, and the seven plugins. The build-while-unreachable\n" +
        "half of the proof runs where this repo's toolchain is.",
    }),
  });
  process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
}
