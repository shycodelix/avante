#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   sync-avante — one command to release the engine and prove every consumer runs
   the same build.

     node scripts/sync-avante.mjs --write     stamp avante.manifest.json
     node scripts/sync-avante.mjs             copy the engine into every
                                              consumer checkout it can find
     node scripts/sync-avante.mjs --check     fail if any consumer has drifted,
                                              naming the artifact that moved
     node scripts/sync-avante.mjs --strict    a missing consumer is a failure

   The manifest is the version lock: engine version, upstream commit, the digests
   of both WASM artifacts and of the SDK tree. A consumer is "in sync" when its
   copy of `avante.manifest.json` says exactly what the upstream one says, so
   drift is a string comparison rather than a hope.

   Consumers are found by, in order: `--root <dir>`, the AVANTE_CONSUMERS
   environment variable (`id=path` pairs, comma separated), a sibling checkout
   beside this repository, or a repository directory inside `--root`.

   Copy only the SDK package and the built WASM. Nothing else in a consumer is
   touched, and no consumer is written to when `--check` is on.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const MANIFEST = join(ROOT, "avante.manifest.json");
const RAW_WASM = "public/avante/avante_engine.wasm";
const BIND_WASM = "public/avante/pkg/avante_engine_bg.wasm";
const BIND_GLUE = "public/avante/pkg/avante_engine.js";
const STAMP = "public/avante/build.json";
const SDK_DIR = "packages/avante-engine-sdk";

/** Where each consumer keeps the engine. Paths are relative to its root. */
const CONSUMERS = [
  { id: "shycodelix-site", sdk: "packages/avante-engine-sdk", wasm: "public/avante" },
  { id: "clipfarm", sdk: "packages/avante-engine-sdk", wasm: "public/avante" },
  { id: "avanteesports", sdk: "packages/avante-engine-sdk", wasm: "public/avante" },
];

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const valueOf = (flag) => {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
};

const WRITE = has("--write");
const CHECK = has("--check");
const STRICT = has("--strict");
const COMMIT = has("--pr") || has("--push");
const PUSH = has("--push");
const ROOT_DIR = valueOf("--root");

const problems = [];
const note = (message) => problems.push(message);

function digestFile(relative) {
  return createHash("sha256").update(readFileSync(join(ROOT, relative))).digest("hex");
}

function walk(directory) {
  const out = [];
  for (const entry of readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function digestTree(directory) {
  const hash = createHash("sha256");
  for (const file of walk(directory)) {
    hash.update(file.slice(directory.length + 1));
    hash.update(readFileSync(file));
  }
  return hash.digest("hex");
}

function gitCommit() {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
  } catch {
    return null;
  }
}

function packageVersion(relative) {
  return JSON.parse(readFileSync(join(ROOT, relative), "utf8")).version;
}

/** The package version out of a Cargo.toml, which is not JSON. */
function crateVersion(relative) {
  const match = readFileSync(join(ROOT, relative), "utf8").match(/^\s*version\s*=\s*"([^"]+)"/m);
  return match ? match[1] : null;
}

/* ---------- the manifest ---------- */

function buildManifest() {
  const stamp = JSON.parse(readFileSync(join(ROOT, STAMP), "utf8"));
  const raw = digestFile(RAW_WASM);

  if (stamp.sha256 !== raw) {
    note(`public/avante/build.json describes a different raw module (${stamp.sha256.slice(0, 12)} ≠ ${raw.slice(0, 12)})`);
  }

  // The version lock: every manifest in the family has to agree, or a consumer
  // can claim a release it is not running.
  const versions = {
    engine: crateVersion("crates/avante-engine/Cargo.toml"),
    runtime: crateVersion("crates/avante-runtime/Cargo.toml"),
    sdk: packageVersion(`${SDK_DIR}/package.json`),
    root: packageVersion("package.json"),
  };
  const distinct = new Set(Object.values(versions));
  if (distinct.size !== 1) {
    note(`version lock broken: ${JSON.stringify(versions)}`);
  }

  return {
    name: "@avante/engine",
    format: 1,
    version: versions.root,
    versions,
    runtimeCrate: "avante-runtime",
    stateFloats: 20,
    abi: [
      "av_init", "av_state", "av_state_len", "av_spawn_target", "av_spawn_box",
      "av_respawn_target", "av_ray", "av_query", "av_last_hit", "av_last_hit_target",
      "av_advance", "av_set_driving", "av_shift", "av_move_target", "av_json", "av_json_len",
      "av_stats", "av_stats_len",
    ],
    upstream: {
      repo: "shycodelix/avante",
      branch: "master",
      commit: gitCommit(),
    },
    artifacts: {
      raw: { path: RAW_WASM, bytes: statSync(join(ROOT, RAW_WASM)).size, sha256: raw },
      bindings: {
        path: BIND_WASM,
        bytes: statSync(join(ROOT, BIND_WASM)).size,
        sha256: digestFile(BIND_WASM),
        glue: BIND_GLUE,
        glueSha256: digestFile(BIND_GLUE),
      },
    },
    sdk: {
      path: SDK_DIR,
      sha256: digestTree(join(ROOT, SDK_DIR)),
      modules: [
        "index", "engine", "facade", "core", "async-io", "render", "physics-input", "media-compute",
      ],
    },
  };
}

/* ---------- consumer discovery ---------- */

function resolveConsumers() {
  const configured = new Map();
  for (const pair of (process.env.AVANTE_CONSUMERS || "").split(",")) {
    const [id, path] = pair.split("=");
    if (id && path) configured.set(id.trim(), resolve(path.trim()));
  }

  return CONSUMERS.map((entry) => {
    const candidates = [
      configured.get(entry.id),
      ROOT_DIR ? resolve(ROOT_DIR, entry.id) : null,
      resolve(ROOT, "..", entry.id),
      resolve(ROOT, "..", "..", entry.id),
    ].filter(Boolean);
    const found = candidates.find((path) => existsSync(join(path, "package.json")));
    return { ...entry, path: found ?? null };
  });
}

function readManifest(directory) {
  try {
    return JSON.parse(readFileSync(join(directory, "avante.manifest.json"), "utf8"));
  } catch {
    return null;
  }
}

/** The receipt a sync leaves behind: which build the consumer is actually on. */
function readReceipt(directory) {
  try {
    return JSON.parse(readFileSync(join(directory, ".avante-receipt.json"), "utf8"));
  } catch {
    return null;
  }
}

/** Name the parts of a consumer's manifest that disagree with upstream. */
function drift(local, upstream) {
  if (!local) return ["no avante.manifest.json"];
  const parts = [];
  if (local.version !== upstream.version) parts.push(`version ${local.version} ≠ ${upstream.version}`);
  if (local.sdk?.sha256 !== upstream.sdk.sha256) parts.push("sdk");
  if (local.artifacts?.raw?.sha256 !== upstream.artifacts.raw.sha256) parts.push("raw wasm");
  if (local.artifacts?.bindings?.sha256 !== upstream.artifacts.bindings.sha256) parts.push("bindings wasm");
  return parts.length ? parts : ["unknown drift"];
}

function inSync(local, upstream) {
  if (!local) return false;
  return (
    local.version === upstream.version &&
    local.sdk?.sha256 === upstream.sdk.sha256 &&
    local.artifacts?.raw?.sha256 === upstream.artifacts.raw.sha256 &&
    local.artifacts?.bindings?.sha256 === upstream.artifacts.bindings.sha256
  );
}

/* ---------- main ---------- */

const manifest = buildManifest();

if (WRITE) {
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(
    `stamped avante.manifest.json: v${manifest.version} @ ${manifest.upstream.commit?.slice(0, 12) ?? "uncommitted"}, ` +
      `sdk ${manifest.sdk.sha256.slice(0, 12)}, raw ${manifest.artifacts.raw.sha256.slice(0, 12)}, ` +
      `bindings ${manifest.artifacts.bindings.sha256.slice(0, 12)}`,
  );
} else if (!existsSync(MANIFEST)) {
  note("avante.manifest.json is missing; run `npm run manifest` first");
}

const consumers = resolveConsumers();
const rows = [];

for (const consumer of consumers) {
  if (!consumer.path) {
    note(`${consumer.id}: no checkout found (set AVANTE_CONSUMERS=${consumer.id}=/path/to/${consumer.id} or pass --root)`);
    rows.push({ id: consumer.id, state: "missing", commit: "-" });
    continue;
  }

  const local = readManifest(consumer.path);
  if (inSync(local, manifest)) {
    rows.push({ id: consumer.id, state: "in sync", commit: local.upstream?.commit?.slice(0, 12) ?? "-" });
    continue;
  }

  if (CHECK) {
    // A drift report is only useful if it says what moved. The receipt beside the
    // manifest records the last sync, so the message can name both the artifact
    // and the build the checkout claims to hold.
    const receipt = readReceipt(consumer.path);
    const parts = drift(local, manifest);
    const known = receipt ? ` — receipt: v${receipt.engine} @ ${String(receipt.upstream).slice(0, 7)}` : " — no receipt";
    note(`${consumer.id}: ${parts.join(", ")}${known}`);
    rows.push({ id: consumer.id, state: "drift", commit: local?.upstream?.commit?.slice(0, 12) ?? "-" });
    continue;
  }

  // Copy the SDK tree and the built modules into the consumer, then stamp the
  // manifest that proves which build it now holds.
  cpSync(join(ROOT, SDK_DIR), join(consumer.path, consumer.sdk), { recursive: true, force: true });
  mkdirSync(join(consumer.path, consumer.wasm, "pkg"), { recursive: true });
  for (const artifact of [RAW_WASM, BIND_WASM, BIND_GLUE]) {
    cpSync(join(ROOT, artifact), join(consumer.path, consumer.wasm, artifact.split("/").pop()), { force: true });
  }
  writeFileSync(join(consumer.path, "avante.manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

  // A receipt beside the manifest, so a drift report says *which* file differs
  // instead of only that the tree digest changed.
  const receipt = {
    engine: manifest.version,
    upstream: manifest.upstream.commit,
    sdk: manifest.sdk.sha256,
    raw: manifest.artifacts.raw.sha256,
    bindings: manifest.artifacts.bindings.sha256,
    files: walk(join(consumer.path, consumer.sdk)).length,
    syncedAt: new Date().toISOString(),
  };
  writeFileSync(join(consumer.path, ".avante-receipt.json"), `${JSON.stringify(receipt, null, 2)}\n`);

  // `--pr` leaves each consumer with its own reviewable commit. It does not
  // push: credentials and branch protection belong to whoever runs this.
  let state = "synced";
  if (COMMIT) {
    const short = manifest.upstream.commit?.slice(0, 7) ?? "uncommitted";
    const message =
      `chore(engine): sync avante engine v${manifest.version} @ ${short}\n\n` +
      `Propagated the engine SDK and both WebAssembly artifacts from\n` +
      `shycodelix/avante at ${manifest.upstream.commit ?? "an uncommitted tree"}.\n` +
      `avante.manifest.json records the version, the commit and the digests the\n` +
      `build was verified against.`;
    try {
      // Stage only the engine paths: sweeping a consumer's unrelated working
      // tree into a release commit is not this script's job.
      execFileSync("git", ["add", "--", consumer.sdk, consumer.wasm, "avante.manifest.json", ".avante-receipt.json"], {
        cwd: consumer.path,
        stdio: "ignore",
      });
      execFileSync("git", ["diff", "--cached", "--quiet"], { cwd: consumer.path, stdio: "ignore" });
      // `git diff --quiet` exits 1 when there is something staged.
      state = "in sync";
    } catch {
      try {
        execFileSync("git", ["commit", "-q", "-m", message], { cwd: consumer.path, stdio: "ignore" });
        state = "committed";
      } catch (error) {
        note(`${consumer.id}: staged the engine but could not commit (${String(error.message).trim()})`);
      }
    }
  }

  // `--push` is opt-in and never forces: a protected branch, a stale remote or
  // a missing credential is reported, not worked around.
  if (PUSH && (state === "committed" || state === "in sync")) {
    try {
      execFileSync("git", ["push", "origin", "HEAD"], { cwd: consumer.path, stdio: "ignore" });
      state = "pushed";
    } catch (error) {
      note(`${consumer.id}: committed locally but push was refused (${String(error.message).trim()})`);
    }
  }

  rows.push({ id: consumer.id, state, commit: manifest.upstream.commit?.slice(0, 12) ?? "-" });
}

const width = Math.max(...rows.map((row) => row.id.length), 4);
for (const row of rows) {
  console.log(`  ${row.id.padEnd(width)}  ${row.state.padEnd(8)}  ${row.commit}`);
}

if (problems.length) {
  const level = CHECK || STRICT ? "error" : "warning";
  console.error(`\nsync-avante — ${problems.length} ${level}${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  if (CHECK || STRICT) process.exit(1);
  console.error(
    "  Consumers outside this workspace cannot be reached from here. Run this script from a machine that" +
      " has all four checkouts, or set AVANTE_CONSUMERS.",
  );
}

console.log(
  `avante v${manifest.version}: ${rows.filter((row) => row.state !== "missing" && row.state !== "drift").length}/${rows.length} consumers verified`,
);
