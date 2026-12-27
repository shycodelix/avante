#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   dispatch-consumers — ask each consumer to move its own pin.

   This repository does not write a sha into other repositories. Each one
   moves its pin with the toolchain it already uses, and this starts that
   repository's own workflow once the build on master has passed:

     shycodelix-site  build-engine.yml   pin, rebuild the artifact, verify
     avanteesports    engine-pin.yml     pin, verify, commit


   Every dispatch is skipped where the consumer already pins the revision, and
   all of them are skipped when the push changed no engine path — a docs push
   cannot spend three Rust builds. The paths are the ones the artifact and the
   SDK are built from, so "the engine changed" is a question about bytes that
   ship rather than about any commit.

   Needs a token with `actions: write` on both consumer repositories,
   registered as AVANTE_SYNC_TOKEN: GITHUB_TOKEN belongs to this repository
   and cannot start a workflow anywhere else. Without it nothing is dispatched
   and the run says so.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { appendFileSync } from "node:fs";

const API = "https://api.github.com";
const FAMILY = "shycodelix/avante";
const BRANCH = "main";
const ENGINE_BRANCH = "master";
const TOKEN = (process.env.AVANTE_SYNC_TOKEN || "").trim();
const BEFORE = (process.env.BEFORE || "").trim();
const AFTER = (process.env.AFTER || "").trim();
const TARGET = (process.env.TARGET || "").trim();
const FULL_SHA = /^[0-9a-f]{40}$/;
const AUTOMATIC = FULL_SHA.test(BEFORE) && FULL_SHA.test(AFTER) && TARGET === AFTER;
const ONLY = (process.env.CONSUMERS || "")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

/** Everything the WASM module and the SDK are built from, and the stamps. */
const ENGINE_PATHS = [
  "crates",
  "packages/avante-engine-sdk",
  "public/avante",
  "avante.manifest.json",
  "Cargo.toml",
  "Cargo.lock",
];

/** Where each consumer keeps its pin, and the workflow that moves it. */
const CONSUMERS = [
  {
    id: "shycodelix-site",
    repo: "shycodelix/shycodelix-site",
    workflow: "build-engine.yml",
    pin: "engine.lock.json",
    read: (text) => JSON.parse(text).revision,
  },
  {
    id: "avanteesports",
    repo: "shycodelix/avanteesports",
    workflow: "engine-pin.yml",
    pin: "engine.lock.json",
    read: (text) => JSON.parse(text).revision,
  },
];

const rows = [];
const failures = [];
const short = (sha) => (sha ? String(sha).slice(0, 12) : "unpinned");

async function request(path, init = {}) {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${TOKEN}`,
      "x-github-api-version": "2022-11-28",
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${init.method ?? "GET"} ${path} answered ${response.status}: ${text.trim().slice(0, 200)}`);
  }
  return text;
}

/**
 * True when this push moved something the module or the SDK is built from. A
 * range that cannot be read — a manual run, a force push, a first push — asks
 * for the dispatch: being asked once too often is cheaper than missing a pin.
 */
function engineChanged() {
  const sha = /^[0-9a-f]{40}$/i;
  if (!sha.test(BEFORE) || /^0+$/.test(BEFORE) || !sha.test(AFTER)) return true;
  try {
    const out = execFileSync("git", ["diff", "--name-only", BEFORE, AFTER, "--", ...ENGINE_PATHS], {
      encoding: "utf8",
    });
    return out.trim().length > 0;
  } catch {
    return true;
  }
}

/** The revision a consumer should pin: master's head, after the rebuild. */
async function targetRevision() {
  if (/^[0-9a-f]{40}$/.test(TARGET)) return TARGET;
  const commits = JSON.parse(await request(`/repos/${FAMILY}/commits/${ENGINE_BRANCH}`));
  return commits.sha;
}

/** The revision a consumer pins now, read from the file its own CI reads. */
async function pinnedRevision(consumer) {
  const response = await fetch(`https://raw.githubusercontent.com/${consumer.repo}/${BRANCH}/${consumer.pin}`, {
    headers: { "cache-control": "no-cache" },
  });
  if (!response.ok) throw new Error(`${consumer.repo}/${consumer.pin} could not be read (HTTP ${response.status})`);
  const revision = consumer.read(await response.text());
  if (!/^[0-9a-f]{40}$/.test(String(revision))) {
    throw new Error(`${consumer.repo}/${consumer.pin} pins no full revision (${JSON.stringify(revision)})`);
  }
  return revision;
}


/** Shy copies raw WASM, not SDK source. Read both stamps at the same revision. */
async function shySnapshot(consumer) {
  const head = JSON.parse(await request(`/repos/${consumer.repo}/commits/${BRANCH}`, { signal: AbortSignal.timeout(15000) })).sha;
  if (!FULL_SHA.test(head || "")) throw new Error("Shy current head is not a full revision");
  async function read(path) {
    const response = await fetch(`https://raw.githubusercontent.com/${consumer.repo}/${head}/${path}`, {
      signal: AbortSignal.timeout(15000),
      headers: { "cache-control": "no-cache" },
    });
    if (!response.ok) throw new Error(`Shy exact ${path} could not be read (HTTP ${response.status})`);
    return JSON.parse(await response.text());
  }
  const lock = await read(consumer.pin);
  if (!FULL_SHA.test(lock.revision || "")) throw new Error("Shy pins no full revision");
  const stamp = await read(BUILD);
  const response = await fetch(`https://raw.githubusercontent.com/${consumer.repo}/${head}/${RAW}`, {
    signal: AbortSignal.timeout(15000),
    headers: { "cache-control": "no-cache" },
  });
  if (!response.ok || !response.body) throw new Error("Shy exact raw artifact could not be read");
  const reader = response.body.getReader();
  const hash = createHash("sha256");
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > 256 * 1024) throw new Error("Shy exact raw artifact exceeds comparison budget");
      hash.update(value);
    }
  } finally {
    await reader.cancel();
  }
  return { pin: lock.revision, lock, stamp, consumerRaw: { bytes, sha256: hash.digest("hex") } };
}

const RAW = "public/avante/avante_engine.wasm";
const BUILD = "public/avante/build.json";
function git(args, encoding = "utf8") {
  return execFileSync("git", args, { encoding, stdio: ["ignore", "pipe", "pipe"] });
}
function ancestor(before, after) {
  try {
    git(["merge-base", "--is-ancestor", before, after]);
    return true;
  } catch (error) {
    if (error.status === 1) return false;
    throw error;
  }
}
function jsonAt(revision, path) {
  return JSON.parse(git(["show", `${revision}:${path}`]));
}
function rawAt(revision) {
  const bytes = git(["show", `${revision}:${RAW}`], null);
  return { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
}
function validRaw(stamp, raw) {
  return stamp?.bytes === raw.bytes && stamp?.sha256 === raw.sha256
    && typeof stamp.sources === "string" && /^[0-9a-f]{16}$/.test(stamp.sources);
}
function sameManifest(pin, target) {
  function stable(value) {
    const { upstream, sdk, ...rest } = value;
    if (!upstream || !sdk) throw new Error("manifest lacks SDK/upstream fields");
    const { commit, ...upstreamStable } = upstream;
    const { sha256, modules, ...sdkStable } = sdk;
    return { rest, upstreamStable, sdkStable };
  }
  return isDeepStrictEqual(stable(jsonAt(pin, "avante.manifest.json")), stable(jsonAt(target, "avante.manifest.json")));
}
// Roadmap history grows independently of executable inputs. Bound only these
// exact blob reads; keep the default Git output limits for all other proofs.
const LEDGER_READ_LIMIT = 8 * 1024 * 1024;
function ledgerAt(revision, path) {
  return execFileSync("git", ["show", `${revision}:${path}`], {
    encoding: null, stdio: ["ignore", "pipe", "pipe"], maxBuffer: LEDGER_READ_LIMIT,
  });
}
function ledgerMirrorEligible(pin, target) {
  const mirror = "packages/avante-embedded/docs/ROADMAP_LEDGER.md";
  let eligible = true;
  for (const rev of [pin, target]) {
    const expected = jsonAt(rev, "packages/avante-embedded/embedded.manifest.json").files?.["docs/ROADMAP_LEDGER.md"];
    if (typeof expected !== "string" || !/^[0-9a-f]{64}$/.test(expected)) {
      throw new Error("embedded manifest lacks a valid roadmap ledger digest");
    }
    const exact = ledgerAt(rev, mirror);
    const canonical = ledgerAt(rev, "ROADMAP_LEDGER.md");
    // A readable mismatch is not metadata-only. Still examine the other
    // revision: missing, malformed or oversized proof must remain review-only.
    if (!exact.equals(canonical) || expected !== createHash("sha256").update(exact).digest("hex")) eligible = false;
  }
  return eligible;
}
function sameEmbeddedManifest(pin, target, ledgerMirror) {
  const read = rev => jsonAt(rev, "packages/avante-embedded/embedded.manifest.json");
  const { revision: oldRev, files: oldFiles, ...oldRest } = read(pin);
  const { revision: newRev, files: newFiles, ...newRest } = read(target);
  if (!isDeepStrictEqual(oldRest, newRest) || !oldFiles || !newFiles) return false;
  return [...new Set([...Object.keys(oldFiles), ...Object.keys(newFiles)])]
    .every(path => oldFiles[path] === newFiles[path] || /^src\/[A-Za-z0-9_/.-]+\.js$/.test(path)
      || (path === "docs/ROADMAP_LEDGER.md" && ledgerMirror));
}
const sdkPath = /^packages\/(?:avante-engine-sdk|avante-embedded)\/src\/[A-Za-z0-9_/.-]+\.js$/;
const knownMetadata = new Set([
  "CHANGELOG.md", "ROADMAP_LEDGER.md", "docs/roadmap.md", "docs/WORK-TRACKER.md",
  "knowledge/LESSONS.md", "scripts/ava-video.mjs", "scripts/test-parts.mjs",
  "scripts/dispatch-consumers.mjs", // release orchestration, not a Shy browser input
]);
function shyDecision({ pin, lock, stamp, consumerRaw }, target) {
  const pinTarget = `${pin} -> ${target}`;
  try {
    if (!FULL_SHA.test(target)) throw new Error("target is not a full revision");
    if (!ancestor(pin, target)) {
      return { state: ancestor(target, pin) ? "newer pin; no rollback" : "review ancestry", pin: pinTarget };
    }
    const paths = git(["diff", "--name-only", "--no-renames", "-z", pin, target]).split("\0").filter(Boolean);
    const ledgerMirror = paths.includes("packages/avante-embedded/docs/ROADMAP_LEDGER.md") && ledgerMirrorEligible(pin, target);
    const sdk = paths.some(path => sdkPath.test(path))
      || (paths.includes("avante.manifest.json") && !isDeepStrictEqual(jsonAt(pin, "avante.manifest.json").sdk, jsonAt(target, "avante.manifest.json").sdk));
    for (const path of paths) {
      if (sdkPath.test(path) || knownMetadata.has(path) || /^scripts\/test-[A-Za-z0-9_-]+\.mjs$/.test(path)
        || /^apps\/ava-desktop\/crates\/[A-Za-z0-9_/.-]+\.rs$/.test(path)) continue;
      if (path === "avante.manifest.json" && sameManifest(pin, target)) continue;
      if (path === "packages/avante-embedded/docs/ROADMAP_LEDGER.md" && ledgerMirror) continue;
      if (path === "packages/avante-embedded/embedded.manifest.json" && sameEmbeddedManifest(pin, target, ledgerMirror)) continue;
      return null; // raw, config, provenance, or unrecognized path: normal release
    }
    const before = jsonAt(pin, BUILD), after = jsonAt(target, BUILD);
    const oldRaw = rawAt(pin), newRaw = rawAt(target);
    const artifact = lock.artifact;
    // Shy's source fingerprint uses a different generator from the upstream
    // stamp; compare each producer to itself, not across producers.
    if (lock.repository !== FAMILY || artifact?.path !== RAW || artifact.origin !== "upstream"
      || stamp?.origin !== "upstream" || stamp?.upstream?.repository !== FAMILY || stamp?.upstream?.revision !== pin
      || artifact.sources !== stamp.sources || !validRaw(stamp, oldRaw) || !validRaw(artifact, oldRaw)
      || !validRaw(before, oldRaw) || !validRaw(after, newRaw) || !isDeepStrictEqual(oldRaw, newRaw)
      || !isDeepStrictEqual(consumerRaw, oldRaw)
      || before.sources !== after.sources || before.files !== after.files
      || !isDeepStrictEqual(before.exports, after.exports) || !isDeepStrictEqual(stamp.exports, before.exports)) {
      return { state: "review stamp mismatch", pin: pinTarget };
    }
    return { state: sdk ? "deferred; SDK source-sync review" : "deferred metadata", pin: pinTarget };
  } catch (error) {
    console.log(`  shycodelix-site: comparison unavailable (${error.message}); review before dispatch`);
    return { state: "review comparison", pin: pinTarget };
  }
}

async function dispatch(consumer, revision) {
  // A workflow dispatch names a branch, never a sha: the consumer's own workflow
  // reads the revision from the input and checks it against the remote itself.
  const post = () =>
    request(`/repos/${consumer.repo}/actions/workflows/${consumer.workflow}/dispatches`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ref: BRANCH, inputs: { revision } }),
    });
  // One retry. A dispatch that never landed leaves that consumer on its old pin
  // until the nightly drift job notices, so a transient 5xx is worth a second
  // request; the second failure is the one that is reported, so a real refusal
  // (a token without `actions: write`) still fails loudly rather than quietly.
  try {
    await post();
  } catch (first) {
    console.log(`  ${consumer.id}: dispatch failed (${first.message}); retrying once`);
    await post();
  }
}

function summarize() {
  const width = Math.max(4, ...rows.map((row) => row.id.length));
  for (const row of rows) {
    console.log(
      `  ${row.id.padEnd(width)}  ${row.state.padEnd(18)}  ${row.pin}${row.where ? `  ${row.where}` : ""}`,
    );
  }
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (!summary) return;
  const table = [
    "## Consumer pins",
    "",
    "| consumer | state | pinned | workflow |",
    "| --- | --- | --- | --- |",
    ...rows.map(
      (row) =>
        `| \`${row.id}\` | ${row.state} | \`${row.pin}\` | ${row.where ? `[\`${row.where}\`](https://github.com/${row.where})` : "-"} |`,
    ),
    "",
  ];
  // The why, next to the what: a "failed" row in the table says nothing a
  // reader of the summary can act on, so every refusal is repeated below it.
  if (failures.length) {
    table.push("**Problems**", "", ...failures.map((failure) => `- ${failure}`), "");
  }
  try {
    appendFileSync(summary, `${table.join("\n")}\n`);
  } catch {
    // A missing summary is a missing table, not a failed sync.
  }
}

if (!TOKEN) {
  console.log("::warning::AVANTE_SYNC_TOKEN is not set; no consumer was asked to move its pin.");
  console.log("  Store a token with `actions: write` on both consumer repositories as that secret,");
  console.log("  then run this workflow by hand to catch up. GITHUB_TOKEN cannot start a workflow elsewhere.");
  process.exit(0);
}

const changed = engineChanged();
let target = "";

try {
  target = await targetRevision();
} catch (error) {
  console.error(`::error::${error.message}`);
  process.exit(1);
}

for (const consumer of CONSUMERS) {
  if (ONLY.length && !ONLY.includes(consumer.id)) continue;
  if (!changed && !(AUTOMATIC && consumer.id === "shycodelix-site")) {
    rows.push({ id: consumer.id, state: "no engine change", pin: "-" });
    continue;
  }
  try {
    const snapshot = AUTOMATIC && consumer.id === "shycodelix-site" ? await shySnapshot(consumer) : null;
    const pin = snapshot ? snapshot.pin : await pinnedRevision(consumer);
    if (pin === target) {
      rows.push({ id: consumer.id, state: "already pinned", pin: short(pin) });
      continue;
    }
    const decision = snapshot && shyDecision(snapshot, target);
    if (decision) {
      rows.push({ id: consumer.id, ...decision });
      continue;
    }
    await dispatch(consumer, target);
    // A workflow dispatch answers 204 with no body, so the run it started is not
    // named here; the summary links the consumer's workflow instead, which is
    // where the run appears.
    rows.push({
      id: consumer.id,
      state: "dispatched",
      pin: `${short(pin)} -> ${short(target)}`,
      where: `${consumer.repo}/actions/workflows/${consumer.workflow}`,
    });
  } catch (error) {
    rows.push({ id: consumer.id, state: "failed", pin: "-" });
    failures.push(`${consumer.id}: ${error.message}`);
  }
}

console.log(
  `dispatch-consumers — ${short(target)}${changed ? "" : " (no engine path changed in this push)"}`,
);
summarize();

if (failures.length) {
  console.error(`\ndispatch-consumers — ${failures.length} problem${failures.length === 1 ? "" : "s"}:`);
  for (const failure of failures) console.error(`  ✖ ${failure}`);
  process.exit(1);
}
