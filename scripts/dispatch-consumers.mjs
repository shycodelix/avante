#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   dispatch-consumers — ask each consumer to move its own pin.

   This repository does not write a sha into three other repositories. Each one
   moves its pin with the toolchain it already uses, and this starts that
   repository's own workflow once the build on master has passed:

     shycodelix-site  build-engine.yml   pin, rebuild the artifact, verify
     clipfarm         avante-relock.yml  pin, relock, stamp, verify
     avanteesports    engine-pin.yml     pin, verify, commit

   Every dispatch is skipped where the consumer already pins the revision, and
   all of them are skipped when the push changed no engine path — a docs push
   cannot spend three Rust builds. The paths are the ones the artifact and the
   SDK are built from, so "the engine changed" is a question about bytes that
   ship rather than about any commit.

   Needs a token with `actions: write` on all three consumer repositories,
   registered as AVANTE_SYNC_TOKEN: GITHUB_TOKEN belongs to this repository
   and cannot start a workflow anywhere else. Without it nothing is dispatched
   and the run says so.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

const API = "https://api.github.com";
const FAMILY = "shycodelix/avante";
const BRANCH = "main";
const TOKEN = (process.env.AVANTE_SYNC_TOKEN || "").trim();
const BEFORE = (process.env.BEFORE || "").trim();
const AFTER = (process.env.AFTER || "").trim();
const TARGET = (process.env.TARGET || "").trim();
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
    id: "clipfarm",
    repo: "shycodelix/clipfarm",
    workflow: "avante-relock.yml",
    pin: "avante.manifest.json",
    read: (text) => JSON.parse(text).engine?.revision,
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
  const commits = JSON.parse(await request(`/repos/${FAMILY}/commits/${BRANCH}`));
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
  console.log("  Store a token with `actions: write` on the three consumer repositories as that secret,");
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
  if (!changed) {
    rows.push({ id: consumer.id, state: "no engine change", pin: "-" });
    continue;
  }
  try {
    const pin = await pinnedRevision(consumer);
    if (pin === target) {
      rows.push({ id: consumer.id, state: "already pinned", pin: short(pin) });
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
