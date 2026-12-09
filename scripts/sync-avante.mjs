#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   sync-avante — propagate the engine to the consumers that actually pin it.

     node scripts/sync-avante.mjs --write     stamp avante.manifest.json
     node scripts/sync-avante.mjs --force     move a pin that ships the same
                                              engine, instead of calling it in sync
     node scripts/sync-avante.mjs             move every consumer pin to master
     node scripts/sync-avante.mjs --at SHA    move the pins to one commit
     node scripts/sync-avante.mjs --back      allow --at to name an older commit
     node scripts/sync-avante.mjs --remote R  ask remote R instead of origin
     node scripts/sync-avante.mjs --build     also rebuild a consumer artifact
     node scripts/sync-avante.mjs --check     fail if any consumer has drifted
     node scripts/sync-avante.mjs --strict    a missing consumer is a failure
     node scripts/sync-avante.mjs --pr        leave a reviewable commit per repo
     node scripts/sync-avante.mjs --push      commit and push each repo
     node scripts/sync-avante.mjs --emit DIR  write per-repo JSON payloads for
                                              an API writer instead of git
     node scripts/sync-avante.mjs --apply DIR write those payloads into the
                                              checkouts under --root

   The consumers do not vendor an SDK tree. Each one pins this repository its
   own way, so a sync has to speak all three languages rather than copy files
   into paths that are not there:

     shycodelix-site  engine.lock.json, plus public/avante/build.json which is
                      stamped by that repository's own wasm build (`--build`)
     clipfarm         a workspace `avante-engine` git rev, the revision
                      Cargo.lock resolved, and the manifest its script bakes
     avanteesports    engine.lock.json, checked by its own check-engine-pin

   Every write is verified by re-reading the consumer: a sync that leaves a
   consumer internally inconsistent is reported as a failure, not a success.

   Consumers are found by, in order: `--root <dir>`, the AVANTE_CONSUMERS
   environment variable (`id=path` pairs, comma separated), a sibling checkout
   beside this repository, or a repository directory inside `--root`.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import {
  assertRevision,
  backwardsPin,
  describePin,
  describePinLine,
  onRef,
  resolveCommit,
  resolveRemoteTarget,
} from "./pin-guard.mjs";
import { SOURCES } from "./sources.mjs";
import { dirname, isAbsolute, join, relative as relativePath, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const MANIFEST = join(ROOT, "avante.manifest.json");
const RAW_WASM = "public/avante/avante_engine.wasm";
const BIND_WASM = "public/avante/pkg/avante_engine_bg.wasm";
const BIND_GLUE = "public/avante/pkg/avante_engine.js";
const STAMP = "public/avante/build.json";
const SDK_DIR = "packages/avante-engine-sdk";
const FAMILY_REPO = "shycodelix/avante";

/**
 * How each consumer pins this repository. `kind` is the pin mechanism, not a
 * preference: the file named here is the one that consumer's CI reads.
 */
const CONSUMERS = [
  {
    id: "shycodelix-site",
    repo: "shycodelix/shycodelix-site",
    branch: "main",
    kind: "artifact",
    lock: "engine.lock.json",
    stamp: "public/avante/build.json",
    rebuild: "bash scripts/build-avante.sh",
    // A rebuild can change the served module as well as the stamp.
    staging: ["engine.lock.json", "public/avante"],
  },
  {
    id: "clipfarm",
    repo: "shycodelix/clipfarm",
    branch: "main",
    kind: "cargo",
    pinFile: "Cargo.toml",
    lockFile: "Cargo.lock",
    stamp: "avante.manifest.json",
    bake: "node scripts/sync-avante.mjs",
    staging: ["Cargo.toml", "Cargo.lock", "avante.manifest.json"],
  },
  {
    id: "avanteesports",
    repo: "shycodelix/avanteesports",
    branch: "main",
    kind: "lock",
    lock: "engine.lock.json",
    check: "node scripts/check-engine-pin.mjs",
    staging: ["engine.lock.json"],
  },
];

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const valueOf = (flag) => {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
};

const WRITE = has("--write");
// A pin records a commit, not an engine version. Two commits can ship the same
// engine, and moving to the newer one is still a real change a consumer should
// take — so `--force` writes it instead of reporting "in sync" and stopping.
const FORCE = has("--force") || has("--rewrite");
const CHECK = has("--check");
const STRICT = has("--strict");
const BUILD = has("--build");
const COMMIT = has("--pr") || has("--push");
const PUSH = has("--push");
const EMIT = valueOf("--emit");
// The other half of the emit path: a payload is a file on disk, so it is read
// back into the checkouts rather than trusted.
const APPLY = valueOf("--apply");
const ROOT_DIR = valueOf("--root");
const PINS = has("--pins");
// The commit a pin is written against. `HEAD` is the wrong default: a release
// cut on a feature branch would pin consumers to a commit master does not have.
// `--at` names it, and the default is the published branch.
const AT = valueOf("--at");
// A pin that goes backwards is a release of an engine the default branch has
// already left. `--back` is the only way to do it, so it has to be typed out.
const BACK = has("--back");
const REMOTE = valueOf("--remote") ?? "origin";
/** The commit this run writes into every consumer pin, asked of the remote. */
function resolveTarget() {
  if (AT) {
    const fresh = resolveRemoteTarget(AT, { cwd: ROOT, remote: REMOTE });
    if (!fresh.ok) {
      console.error(`sync-avante — --at ${AT}: ${fresh.reason}`);
      process.exit(1);
    }
    return fresh.commit;
  }
  const fresh = resolveRemoteTarget("master", { cwd: ROOT, remote: REMOTE });
  if (fresh.ok) return fresh.commit;
  // A workspace that cannot reach the remote has one answer left: the ref its
  // last fetch wrote. It is a cache, so the backwards check below is what keeps
  // a stale default from moving a pin back in time.
  for (const ref of [`refs/remotes/${REMOTE}/master`, "refs/heads/master", "HEAD"]) {
    try {
      const sha = execFileSync("git", ["rev-parse", "--verify", `${ref}^{commit}`], {
        cwd: ROOT,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
      console.warn(
        `sync-avante — ${REMOTE}/master was not fetched (${fresh.reason}); using the cached ${sha.slice(0, 12)}`,
      );
      return sha;
    } catch {
      // Try the next ref; `HEAD` is the last answer and only when there is no remote.
    }
  }
  return gitCommit();
}
const TARGET_COMMIT = resolveTarget();
// "Same engine" stops a docs push from reading as drift, but it also lets a pin
// sit one release behind forever. Past this distance `--check` fails: the bytes
// may match, and the pin is still not the release.
const MAX_BEHIND = Number(valueOf("--max-behind") ?? 25);

const problems = [];
const note = (message) => problems.push(message);
const short = (sha) => (sha ? String(sha).slice(0, 12) : "unpinned");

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

function readJson(relative) {
  const text = readOrNull(relative);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * True when `pin` ships the same engine as HEAD: nothing under the crate or the
 * served modules changed since, only docs, scripts or a rebuilt stamp. A push to
 * master is followed by a rebuild commit that reproduces both modules byte for
 * byte, so pin identity alone would report drift for the same engine.
 */
function sameEngine(pin) {
  if (!pin) return false;
  try {
    execFileSync("git", ["rev-parse", "--verify", "--quiet", `${pin}^{commit}`], { cwd: ROOT, stdio: "ignore" });
    // Compared over the Rust the module is built from and the modules that
    // ship, not the whole crate tree: `crates/avante-engine/benches` and the
    // `#[cfg(test)]` items are not in the artifact, and calling a benchmark
    // edit a new engine made every consumer look six hours out of date for a
    // byte nothing runs. This is the same list `stamp-avante` hashes.
    execFileSync("git", ["diff", "--quiet", pin, "HEAD", "--", ...SOURCES, "public/avante"], {
      cwd: ROOT,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

function readOrNull(relative) {
  try {
    return readFileSync(relative, "utf8");
  } catch {
    return null;
  }
}

/* ---------- the manifest ---------- */

function buildManifest() {
  const stamp = readJson(join(ROOT, STAMP));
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
    // The cartridge is the scene format a studio reads: `World::to_json` writes
    // it and the SDK's mirror answers the same object. Publishing its shape
    // here lets a consumer validate a scene without importing the engine, and
    // smoke-sdk holds this list against the mirror's own cartridge keys.
    cartridge: {
      format: "avante.cartridge",
      version: 1,
      roots: ["Workspace", "Players", "Lighting", "ReplicatedStorage", "ServerScriptService", "StarterGui"],
      car: ["speed", "gear", "boost", "heading", "reverse"],
      counters: ["fired", "hits", "headshots", "distance"],
    },
    abi: [
      "av_init", "av_state", "av_state_len", "av_spawn_target", "av_spawn_box",
      "av_respawn_target", "av_ray", "av_query", "av_last_hit", "av_last_hit_target",
      "av_advance", "av_set_driving", "av_shift", "av_move_target", "av_json", "av_json_len",
      "av_stats", "av_stats_len", "av_height", "av_biome", "av_sector", "av_sector_len",
      "av_sector_digest",
    ],
    // The typed surface, additive: every name below is a `wasm-bindgen` export
    // that did not exist before the open-world pass. Nothing above changed, so a
    // consumer on the raw ABI never has to move.
    bindings: [
      "Streamer", "Streamer.new", "Streamer.move_to", "Streamer.instantiate",
      "Streamer.recycled_ids", "Streamer.recycled", "Streamer.live",
      "Streamer.sector_size", "Streamer.placement_at",
      "Rig", "Rig.update", "Rig.samples", "Rig.blend", "Rig.state", "Rig.jump",
      "Nav", "Nav.grid", "Nav.path", "Nav.path_cost", "Nav.nodes", "Nav.add_agent",
      "Nav.step_crowd", "Nav.agents", "Nav.closest",
      "WheeledCar", "WheeledCar.controls", "WheeledCar.advance", "WheeledCar.state",
      "WheeledCar.contacts", "WheeledCar.steering_lock", "WheeledCar.torque_at",
      "ground_query",
    ],
    upstream: {
      repo: FAMILY_REPO,
      branch: "master",
      commit: TARGET_COMMIT,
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
      // Derived, not listed: a new `src/*.js` is a module the moment it exists,
      // so a release can never ship a module the manifest does not name.
      modules: readdirSync(join(ROOT, SDK_DIR, "src"))
        .filter((file) => file.endsWith(".js"))
        .map((file) => file.slice(0, -3))
        .sort((a, b) => (a === "index" ? -1 : b === "index" ? 1 : a.localeCompare(b))),
    },
  };
}

/* ---------- consumer discovery ---------- */

/**
 * Every revision the consumers pin, checked against this checkout's history.
 * Read-only on purpose: a scan must never move a pin, so it never enters the
 * write path.
 */
function scanPins(consumers) {
  const entries = [];
  const head = gitCommit();
  const add = (consumer, file, revision) => {
    if (!revision) return;
    // `refresh` because the fetched ref is a cache: a pin written in this
    // workspace is newer than the last fetch by definition, and calling that
    // unreachable would teach everyone to ignore the scan.
    const described = describePin(revision, { cwd: ROOT, refresh: true });
    // Reachable and current are different questions. A pin the remote serves
    // and nobody moved for three weeks scans perfectly clean, so the scan says
    // how far back it sits: that number is the whole reason to look at it.
    entries.push({
      consumer: consumer.id,
      file,
      ...described,
      behind: commitsBehind(described.revision, head),
      // A distance cannot say which pin to move first. "Forty behind, same
      // engine" is a pin to carry until the next release; "forty behind, new
      // engine" is drift. The scan answers both, from the same rule `--check`
      // uses, so the two commands cannot disagree.
      sameEngine: described.ok ? sameEngine(described.revision) : false,
    });
  };
  for (const consumer of consumers) {
    if (!consumer.path) continue;
    if (consumer.kind === "cargo") {
      add(consumer, consumer.pinFile, cargoPin(readOrNull(join(consumer.path, consumer.pinFile)) ?? ""));
      add(consumer, consumer.lockFile, cargoLockedRev(readOrNull(join(consumer.path, consumer.lockFile)) ?? ""));
      add(consumer, consumer.stamp, readJson(join(consumer.path, consumer.stamp))?.engine?.revision);
    } else {
      add(consumer, consumer.lock, readJson(join(consumer.path, consumer.lock))?.revision);
      if (consumer.stamp) {
        add(consumer, consumer.stamp, readJson(join(consumer.path, consumer.stamp))?.upstream?.revision);
      }
    }
  }
  return entries;
}

function resolveConsumers() {
  const configured = new Map();
  for (const pair of (process.env.AVANTE_CONSUMERS || "").split(",")) {
    const [id, path] = pair.split("=");
    if (id && path) configured.set(id.trim(), resolve(path.trim()));
  }

  return CONSUMERS.map((entry) => {
    // `--root` is a promise that the scan stays inside it. Sibling checkouts
    // beside this repository are the right default, but a fixture scan that
    // also picked them up would report pins the fixture never wrote — and pass
    // for the wrong reason wherever this repository is checked out next to a
    // consumer, which is everywhere.
    const candidates = ROOT_DIR
      ? [configured.get(entry.id), resolve(ROOT_DIR, entry.id)]
      : [
          configured.get(entry.id),
          resolve(ROOT, "..", entry.id),
          resolve(ROOT, "..", "..", entry.id),
          resolve(ROOT, ".consumers", entry.id),
        ];
    const found = candidates.filter(Boolean).find((path) => existsSync(join(path, "package.json")));
    return { ...entry, path: found ?? null };
  });
}

/* ---------- reading each pin ---------- */

/** The `rev` out of the workspace `avante-engine` dependency. */
function cargoPin(text) {
  const dependency = /^\s*avante-engine\s*=\s*\{([^}]*)\}/m.exec(text);
  if (!dependency) return null;
  const rev = /rev\s*=\s*"([0-9a-f]{7,40})"/.exec(dependency[1]);
  return rev ? rev[1] : null;
}

/** How old a pinned commit is, in whole days; `null` when it cannot be read. */
function commitsBehind(pin, targetSha) {
  if (!pin || !targetSha || pin === targetSha) return null;
  try {
    // Only an ancestor has a distance. A pin on a side branch, or one this
    // checkout never fetched, has none, and an invented number is worse than
    // an absent one: it would read as "almost current".
    execFileSync("git", ["merge-base", "--is-ancestor", pin, targetSha], { cwd: ROOT, stdio: "ignore" });
  } catch {
    return null;
  }
  try {
    const count = Number(
      execFileSync("git", ["rev-list", "--count", `${pin}..${targetSha}`], { cwd: ROOT, encoding: "utf8" }).trim(),
    );
    return Number.isFinite(count) ? count : null;
  } catch {
    return null;
  }
}

function commitAge(sha) {
  if (!sha) return null;
  try {
    const seconds = Number(
      execFileSync("git", ["log", "-1", "--format=%ct", sha], { cwd: ROOT, encoding: "utf8" }).trim(),
    );
    if (!Number.isFinite(seconds) || seconds <= 0) return null;
    return Math.max(0, Math.round((Date.now() / 1000 - seconds) / 86_400));
  } catch {
    return null;
  }
}

/** The revision Cargo.lock resolved for `avante-engine`. */
function cargoLockedRev(text) {
  for (const block of text.split("[[package]]")) {
    if (!/^\s*name\s*=\s*"avante-engine"\s*$/m.test(block)) continue;
    const source = /^\s*source\s*=\s*"([^"]+)"/m.exec(block);
    const rev = source && /#([0-9a-f]{40})$/.exec(source[1]);
    if (rev) return rev[1];
  }
  return null;
}

/**
 * What a consumer currently says about this repository. `parts` is empty when
 * every file it pins agrees with the build being released.
 */
function inspect(consumer, target, commit) {
  const parts = [];

  if (consumer.kind === "cargo") {
    const pinText = readOrNull(join(target, consumer.pinFile));
    const lockText = readOrNull(join(target, consumer.lockFile));
    if (pinText === null || lockText === null) {
      parts.push(`no ${pinText === null ? consumer.pinFile : consumer.lockFile}`);
      return { pin: null, stamp: null, parts };
    }
    const pin = cargoPin(pinText);
    const locked = cargoLockedRev(lockText);
    const stamp = readJson(join(target, consumer.stamp));
    const current = (value) => value === commit || sameEngine(value);

    if (!current(pin)) parts.push(`Cargo.toml rev ${short(pin)}`);
    if (!current(locked)) parts.push(`Cargo.lock rev ${short(locked)}`);
    if (!current(stamp?.engine?.revision)) parts.push("avante.manifest.json");
    // A pin that names no commit is drift of the worst kind: it compares clean in
    // every diff and fails on the machine that tries to fetch it.
    for (const [file, value] of [
      [consumer.pinFile, pin],
      [consumer.lockFile, locked],
      [consumer.stamp, stamp?.engine?.revision],
    ]) {
      if (!value) continue;
      const check = resolveCommit(value, ROOT);
      if (!check.ok) parts.push(`${file}: ${check.reason}`);
    }
    return { pin: locked ?? pin, stamp, parts };
  }

  const lock = readJson(join(target, consumer.lock));
  if (!lock) {
    parts.push(`no ${consumer.lock}`);
    return { pin: null, stamp: null, parts };
  }
  if (lock.repository !== FAMILY_REPO) parts.push(`repository ${lock.repository}`);
  if (lock.revision !== commit && !sameEngine(lock.revision)) {
    parts.push(`revision ${short(lock.revision)}`);
  }

  const stamp = consumer.stamp ? readJson(join(target, consumer.stamp)) : null;
  if (consumer.stamp && stamp && stamp.upstream?.revision !== lock.revision) {
    parts.push(`${consumer.stamp} stamp`);
  }
  for (const [file, value] of [
    [consumer.lock, lock.revision],
    [consumer.stamp, stamp?.upstream?.revision],
  ]) {
    if (!value) continue;
    const check = resolveCommit(value, ROOT);
    if (!check.ok) parts.push(`${file}: ${check.reason}`);
  }
  return { pin: lock.revision, stamp, parts };
}

/* ---------- writing each pin ---------- */

function writeLock(consumer, target, commit) {
  const file = join(target, consumer.lock);
  const lock = readJson(file) ?? { repository: FAMILY_REPO };
  lock.repository = FAMILY_REPO;
  lock.revision = commit;
  writeFileSync(file, `${JSON.stringify(lock, null, 2)}\n`);
}

/**
 * Move a git rev pin. Each file is rewritten from the revision it holds now: a
 * tree whose Cargo.toml and Cargo.lock already disagree must not be half moved.
 */
function writeCargoPin(consumer, target, commit) {
  const edits = [
    [consumer.pinFile, cargoPin],
    [consumer.lockFile, cargoLockedRev],
  ];
  for (const [relative, read] of edits) {
    const file = join(target, relative);
    const text = readFileSync(file, "utf8");
    const current = read(text);
    if (!current) throw new Error(`${relative} pins no revision to move`);
    writeFileSync(file, text.split(current).join(commit));
  }
}

function run(target, command) {
  execFileSync("bash", ["-c", command], { cwd: target, stdio: "inherit" });
}

/** A write that fails half way must not leave a consumer claiming a version
 *  it does not hold, so every touched file is restored on error. */
const touched = new Map();
function remember(target, ...relatives) {
  for (const relative of relatives) {
    const file = join(target, relative);
    if (existsSync(file) && !touched.has(file)) touched.set(file, readFileSync(file));
  }
}
function restore() {
  for (const [file, bytes] of touched) writeFileSync(file, bytes);
  touched.clear();
}

/* ---------- git ---------- */

/**
 * Files this consumer holds against the tree: modified, staged and untracked.
 * NUL-separated so a path with a space or a rename is not mangled.
 */
function changed(target) {
  const list = (args) =>
    execFileSync("git", args, { cwd: target, encoding: "utf8" }).split("\0").filter(Boolean);
  const paths = new Set([
    ...list(["diff", "--name-only", "-z", "HEAD"]),
    ...list(["ls-files", "--others", "--exclude-standard", "-z"]),
  ]);
  return [...paths];
}

/** A release commit touches the engine paths only, never an unrelated edit. */
function staged(consumer, path) {
  return (consumer.staging ?? []).some((root) => path === root || path.startsWith(`${root}/`));
}

function commitMessage(manifest, consumer, sha) {
  return (
    `chore(engine): sync avante engine v${manifest.version} @ ${short(sha).slice(0, 7)}\n\n` +
    `Moved the ${consumer.id} pin to shycodelix/avante ${sha}.\n`
  );
}

/* ---------- emit ---------- */

/**
 * Write what a sync would commit as one JSON payload per repository. This is
 * the path for a writer that holds a GitHub credential instead of a git remote:
 * the payload names the branch, the message and the exact file bytes.
 */
function emitPayload(directory, consumer, target, paths, message) {
  const files = paths.map((relative) => {
    const bytes = readFileSync(join(target, relative));
    const text = bytes.toString("utf8");
    // Binary artifacts have to survive the trip, so they travel as base64.
    const binary = Buffer.from(text, "utf8").compare(bytes) !== 0;
    return {
      path: relative,
      encoding: binary ? "base64" : "utf-8",
      content: binary ? bytes.toString("base64") : text,
    };
  });
  if (!files.length) return null;

  mkdirSync(directory, { recursive: true });
  const payload = {
    id: consumer.id,
    repo: consumer.repo,
    branch: consumer.branch,
    message,
    files,
  };
  const file = join(directory, `${consumer.id}.json`);
  writeFileSync(file, `${JSON.stringify(payload, null, 2)}\n`);
  return file;
}

/* ---------- apply ---------- */

/**
 * Write the payloads `--emit` produced into the checkouts under `--root`.
 *
 * This is the return half of the API path: a writer holding a GitHub credential
 * commits the payload, and this reads the same file the writer did. Every path is
 * resolved against its consumer and refused when it leaves the checkout, and every
 * consumer is re-read afterwards — a payload that names a foreign file or leaves
 * a lock and its stamp disagreeing is reported, never quietly written.
 */
function applyPayloads(directory, consumers) {
  let applied = 0;
  for (const consumer of consumers) {
    const file = join(directory, `${consumer.id}.json`);
    if (!existsSync(file)) {
      note(`${consumer.id}: no payload in ${directory}`);
      continue;
    }
    if (!consumer.path) {
      note(`${consumer.id}: no checkout to apply to (pass --root or set AVANTE_CONSUMERS)`);
      continue;
    }
    let payload;
    try {
      payload = JSON.parse(readFileSync(file, "utf8"));
    } catch (error) {
      note(`${consumer.id}: ${file} is not a payload (${String(error.message).trim()})`);
      continue;
    }

    const outside = [];
    let files = 0;
    for (const entry of payload.files ?? []) {
      const destination = resolve(consumer.path, String(entry.path ?? ""));
      const inside = relativePath(consumer.path, destination);
      if (!inside || isAbsolute(inside) || inside === ".." || inside.startsWith(`..${sep}`)) {
        outside.push(String(entry.path));
        continue;
      }
      const bytes =
        entry.encoding === "base64"
          ? Buffer.from(String(entry.content ?? ""), "base64")
          : Buffer.from(String(entry.content ?? ""), "utf8");
      mkdirSync(dirname(destination), { recursive: true });
      writeFileSync(destination, bytes);
      files += 1;
    }
    if (outside.length) {
      note(
        `${consumer.id}: refused ${outside.length} path${outside.length === 1 ? "" : "s"} outside the checkout ` +
          `(${outside.join(", ")})`,
      );
    }
    if (!files) {
      note(`${consumer.id}: ${file} names no file to write`);
      continue;
    }

    applied += 1;
    const after = inspect(consumer, consumer.path, target.commit);
    if (after.parts.length) {
      note(`${consumer.id}: still inconsistent after applying (${after.parts.join(", ")})`);
    }
    console.log(
      `  ${consumer.id.padEnd(16)}  applied  ${files} file${files === 1 ? "" : "s"}  ${short(target.commit)}`,
    );
  }
  console.log(`apply: ${applied}/${consumers.length} payloads applied from ${directory}`);
  return applied;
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

// Stamping is its own job: `npm run manifest` must not move consumer pins just
// because their checkouts happen to be discoverable.
if (WRITE && !(CHECK || STRICT || BUILD || COMMIT || EMIT || APPLY)) process.exit(problems.length ? 1 : 0);

// A committed manifest that disagrees with the tree is drift of its own: an
// SDK-only change leaves every consumer pin current (the engine bytes did not
// move) but still makes `avante.manifest.json` a lie about what shipped.
if (!WRITE) {
  const committed = readJson(MANIFEST);
  if (committed) {
    const drift = [];
    if (committed.version !== manifest.version) drift.push(`version ${committed.version} -> ${manifest.version}`);
    if (committed.artifacts?.raw?.sha256 !== manifest.artifacts.raw.sha256) drift.push("raw module");
    if (committed.artifacts?.bindings?.sha256 !== manifest.artifacts.bindings.sha256) drift.push("bindings module");
    if (committed.sdk?.sha256 !== manifest.sdk.sha256) drift.push("SDK tree");
    if (drift.length) note(`avante.manifest.json is stale (${drift.join(", ")}) — run \`npm run manifest\``);
  }
}

const target = { commit: TARGET_COMMIT, version: manifest.version };
const consumers = resolveConsumers();

if (PINS) {
  const entries = scanPins(consumers);
  const bad = entries.filter((entry) => !entry.ok || entry.reachable === false);
  // The table is for a person; `--json` is for the machine that fails a build.
  // Both read the same entries, so they can never disagree about a pin.
  if (has("--json")) {
    const pins = entries.map(({ consumer, file, revision, ok, reason, reachable, stale, behind, sameEngine: same }) => ({
      consumer,
      file,
      revision,
      ok,
      reason,
      reachable,
      stale,
      behind,
      sameEngine: same,
    }));
    console.log(
      JSON.stringify({ pins, checked: entries.length, reachable: pins.length - bad.length, unreachable: bad.length }, null, 2),
    );
    process.exit(bad.length ? 1 : 0);
  }
  const width = Math.max(4, ...entries.map((entry) => entry.consumer.length));
  for (const entry of entries) {
    const distance = typeof entry.behind === "number" ? `  ${entry.behind} behind` : "";
    // Only a pin that is neither HEAD nor a different engine earns the marker:
    // on a current pin it says nothing, and on a moved engine it would be false.
    const engine = entry.sameEngine && entry.behind !== null ? "  same engine" : "";
    console.log(
      `  ${entry.consumer.padEnd(width)}  ${short(entry.revision)}  ${entry.file.padEnd(24)}  ${describePinLine(entry)}${distance}${engine}`,
    );
  }
  console.log(
    `pins: ${entries.length} checked, ${entries.length - bad.length} reachable` +
      `${bad.length ? `, ${bad.length} unreachable` : ""}`,
  );
  process.exit(bad.length ? 1 : 0);
}

// Applying a payload and moving a pin are alternatives: a writer that is applying
// a commit it did not make here is not also declaring what this tree pins.
if (APPLY) {
  const before = problems.length;
  const applied = applyPayloads(resolve(APPLY), consumers);
  const found = problems.slice(before);
  if (found.length) {
    console.error(`\napply — ${found.length} problem${found.length === 1 ? "" : "s"}:`);
    for (const problem of found) console.error(`  ✖ ${problem}`);
  }
  process.exit(found.length || applied === 0 ? 1 : 0);
}

// The revision about to be written into one consumer's lock or build stamp has to
// be a commit this checkout has. A lock written from an invented sha reads as
// pinned forever and fails on the machine that tries to fetch it, so the run stops
// before any file is touched.
try {
  assertRevision(target.commit, "manifest upstream revision", { cwd: ROOT });
} catch (error) {
  console.error(`sync-avante — ${error.message}`);
  process.exit(1);
}
// A move backwards is refused before any file is touched: the family once took
// an engine sixty commits behind the default branch because `--at` was read
// from a stale ref, and every lock and stamp looked right while it happened.
if (!CHECK && !BACK) {
  const refusals = [];
  for (const consumer of consumers) {
    if (!consumer.path) continue;
    const pin = inspect(consumer, consumer.path, target.commit).pin;
    const verdict = backwardsPin(target.commit, pin, ROOT);
    if (!verdict) continue;
    refusals.push(
      `${consumer.id}: ${verdict.target} (${verdict.targetDate ?? "date unknown"}) comes before ` +
        `${verdict.pin} (${verdict.pinDate ?? "date unknown"})` +
        `${verdict.commits === null ? "" : `, ${verdict.commits} commit${verdict.commits === 1 ? "" : "s"} older`}`,
    );
  }
  if (refusals.length) {
    console.error(
      `sync-avante — refusing to move ${refusals.length} consumer pin${refusals.length === 1 ? "" : "s"} backwards ` +
        `(pass --back to do it on purpose):`,
    );
    for (const refusal of refusals) console.error(`  ✖ ${refusal}`);
    process.exit(1);
  }
}

const rows = [];
const emitted = [];

for (const consumer of consumers) {
  if (!consumer.path) {
    note(`${consumer.id}: no checkout found (set AVANTE_CONSUMERS=${consumer.id}=/path/to/${consumer.id} or pass --root)`);
    rows.push({ id: consumer.id, state: "missing", commit: "-" });
    continue;
  }

  const before = inspect(consumer, consumer.path, target.commit);
  const forced = FORCE && !CHECK && before.pin !== target.commit;
  if (!before.parts.length && !forced) {
    // Two different commits can ship the same engine: a docs or script push in
    // between changes nothing a consumer runs. Saying so beside the sha is what
    // stops "in sync at an older commit" from reading as drift.
    const same = before.pin !== target.commit && sameEngine(before.pin);
    const behind = same ? commitsBehind(before.pin, target.commit) : null;
    rows.push({
      id: consumer.id,
      state: "in sync",
      commit: short(before.pin),
      detail: same ? "same engine" : "",
      behind,
    });
    if (behind !== null && behind > MAX_BEHIND) {
      note(
        `${consumer.id}: pinned ${short(before.pin)} ships the same engine but is ${behind} ` +
          `commit${behind === 1 ? "" : "s"} behind ${short(target.commit)} (limit ${MAX_BEHIND}) — ` +
          `move the pin with \`npm run sync\``,
      );
    }
    continue;
  }

  if (CHECK) {
    // A pin that is months old and one that is minutes old look the same in a
    // short SHA; the age is what says whether this is drift or just the last
    // release.
    const age = commitAge(before.pin);
    const behind = commitsBehind(before.pin, target.commit);
    note(
      `${consumer.id}: ${before.parts.join(", ")} — pinned ${short(before.pin)}` +
        `${age === null ? "" : ` (${age}d old)`}` +
        `${behind === null ? "" : `, ${behind} commit${behind === 1 ? "" : "s"} behind`}` +
        `, upstream ${short(target.commit)}`,
    );
    rows.push({ id: consumer.id, state: "drift", commit: short(before.pin), behind });
    continue;
  }

  let state = "pinned";
  try {
    if (consumer.kind === "artifact") {
      // A lock bump on its own breaks this consumer: its stamp has to be
      // regenerated by its own wasm build, which is expensive and opt-in.
      if (!BUILD) {
        note(
          `${consumer.id}: pinned ${short(before.pin)} — run \`${consumer.rebuild}\` to restamp ` +
            `${consumer.stamp} for ${short(target.commit)}, or pass --build`,
        );
        rows.push({ id: consumer.id, state: "rebuild", commit: short(before.pin) });
        continue;
      }
      remember(consumer.path, consumer.lock, consumer.stamp);
      writeLock(consumer, consumer.path, target.commit);
      run(consumer.path, consumer.rebuild);
      state = "rebuilt";
    } else if (consumer.kind === "cargo") {
      remember(consumer.path, consumer.pinFile, consumer.lockFile, consumer.stamp);
      writeCargoPin(consumer, consumer.path, target.commit);
      if (consumer.bake) run(consumer.path, consumer.bake);
      state = "pinned";
    } else {
      remember(consumer.path, consumer.lock);
      writeLock(consumer, consumer.path, target.commit);
    }
  } catch (error) {
    restore();
    note(`${consumer.id}: ${String(error.message).trim().split("\n").pop()}`);
    rows.push({ id: consumer.id, state: "failed", commit: short(before.pin) });
    continue;
  }

  // A sync is only real if the consumer now agrees with itself.
  const after = inspect(consumer, consumer.path, target.commit);
  touched.clear();
  if (after.parts.length) {
    note(`${consumer.id}: still inconsistent after writing (${after.parts.join(", ")})`);
    rows.push({ id: consumer.id, state: "failed", commit: short(after.pin) });
    continue;
  }

  const files = changed(consumer.path).filter((path) => staged(consumer, path));

  // The payload has to be written before the commit: afterwards the working
  // tree is clean and there is nothing left to emit.
  if (EMIT && files.length) {
    const message = commitMessage(manifest, consumer, target.commit);
    const file = emitPayload(resolve(EMIT), consumer, consumer.path, files, message);
    if (file) emitted.push(`${consumer.id} -> ${file} (${files.length} file${files.length === 1 ? "" : "s"})`);
  }

  if (COMMIT && files.length) {
    try {
      execFileSync("git", ["add", "--", ...files], { cwd: consumer.path, stdio: "ignore" });
      execFileSync("git", ["commit", "-q", "-m", commitMessage(manifest, consumer, target.commit)], {
        cwd: consumer.path,
        stdio: "ignore",
      });
      state = "committed";
    } catch (error) {
      note(`${consumer.id}: could not commit the pin (${String(error.message).trim().split("\n")[0]})`);
    }
  }

  // `--push` is opt-in and never forces: a protected branch, a stale remote or
  // a missing credential is reported, not worked around.
  if (PUSH && (state === "committed" || state === "in sync")) {
    try {
      execFileSync("git", ["push", "origin", "HEAD"], { cwd: consumer.path, stdio: "ignore" });
      state = "pushed";
    } catch (error) {
      note(
        `${consumer.id}: committed locally but push was refused (${String(error.message).trim()})` +
          ` — commit ${execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: consumer.path, encoding: "utf8" }).trim()} is ready`,
      );
    }
  }

  rows.push({ id: consumer.id, state, commit: short(target.commit) });
}

const width = Math.max(...rows.map((row) => row.id.length), 4);
// `--check --json` writes the rows a workflow reads instead of the table a
// person reads; both come from `rows`, so they cannot disagree.
if (CHECK && has("--json")) {
  console.log(
    JSON.stringify(
      {
        upstream: target.commit,
        consumers: rows.map(({ id, state, commit, detail, behind }) => ({
          id,
          state,
          commit,
          detail: detail ?? null,
          behind: behind ?? null,
        })),
      },
      null,
      2,
    ),
  );
} else {
  for (const row of rows) {
    const line = [`${row.id.padEnd(width)}  ${row.state.padEnd(8)}  ${row.commit}`];
    if (row.detail) line.push(row.detail);
    if (typeof row.behind === "number") line.push(`${row.behind} behind`);
    console.log(`  ${line.join("  ")}`);
  }
}
for (const line of emitted) console.log(`  emit ${line}`);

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

const verified = rows.filter((row) => !["missing", "drift", "rebuild", "failed"].includes(row.state)).length;
// Every pin is in the rows already; the oldest one is what a CI log has to show,
// because a family that is "in sync" for three months is not the same as one
// that moved last night.
const pinnedShas = [...new Set(rows.map((row) => row.commit))].filter((sha) => /^[0-9a-f]{7,40}$/.test(sha));
const pinAges = pinnedShas.map((sha) => commitAge(sha)).filter((age) => age !== null);
const oldest = pinAges.length ? Math.max(...pinAges) : null;
console.log(
  `avante v${manifest.version}: ${verified}/${rows.length} consumers verified ` +
    `(engine ${manifest.artifacts.raw.sha256.slice(0, 12)}, sdk ${manifest.sdk.sha256.slice(0, 12)}` +
    `${oldest === null ? "" : `, oldest pin ${oldest}d`})`,
);
