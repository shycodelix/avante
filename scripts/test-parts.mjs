#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-parts — the whole suite, in pieces that each fit in one command.

   `npm test` used to be one long chain: cargo, then the node suites, then the
   smoke runs. On a slow machine it ran past the five-minute limit, so nobody
   could see a total. Each part below finishes on its own, prints its own
   result, and the last line is the sum.

     node scripts/test-parts.mjs            # every part, in order
     node scripts/test-parts.mjs cargo node # named parts only
   --------------------------------------------------------------------------- */

import { spawnSync } from "node:child_process";

const has = (binary) => spawnSync(binary, ["--version"], { stdio: "ignore" }).status === 0;

const node = (...suites) => ["node", ["--test", "--test-reporter=spec", ...suites.map((s) => `scripts/${s}`)]];

const PARTS = [
  { id: "cargo", command: "cargo", args: ["test", "--workspace", "--locked"], needs: "cargo" },
  // The guards chain, split one script per part: a chain that fails in 0.2s
  // with inherited output names nothing; a named part names its script.
  { id: "guards-avante", command: "node", args: ["scripts/check-avante.mjs"] },
  // A handoff is the first thing a fresh agent reads, so its format is a guard.
  { id: "guards-handoff", command: "node", args: ["scripts/ava-handoff.mjs", "--check"] },
  // A project the prompt names must be a real one, so the store is a guard.
  { id: "guards-projects", command: "node", args: ["scripts/ava-projects.mjs", "--check"] },
  // A sign-in record and a browser profile are secrets: the gate is a guard.
  { id: "guards-browse", command: "node", args: ["scripts/ava-browse.mjs", "--check"] },
  // Connected-app secrets stay outside the repo and the confirmation journal stays clean.
  { id: "guards-apps", command: "node", args: ["scripts/ava-apps.mjs", "check"] },
  // The FCC router: AGPL vendor intact, keys outside the repo, balanced preset present.
  { id: "guards-fcc", command: "node", args: ["scripts/ava-fcc.mjs", "check"] },
  // The router's properties: fallback order, no loop, no key leak, no blocking turn.
  { id: "fcc", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-fcc.mjs"] },
  // The APINEX free lane: free/-only guard, fallback once + cache, status, no key leak.
  { id: "apinex", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-apinex.mjs"] },
  // The artifact store: outside the repo, revisions intact, fixtures for every kind.
  { id: "guards-artifacts", command: "node", args: ["scripts/ava-artifacts.mjs", "check"] },
  // The artifact properties: read-back, revision history, share yes, size cap.
  { id: "artifacts", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-artifacts.mjs"] },
  // The image store: free lanes only, full size, revisions outside the repo.
  { id: "guards-image", command: "node", args: ["scripts/ava-image.mjs", "check"] },
  // The image properties: PNG round-trip, determinism, full-size edits, local lane.
  { id: "image", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-image.mjs"] },
  // Settings: the store's crash-safe file, schema and CLI check.
  { id: "guards-settings", command: "node", args: ["scripts/ava-settings.mjs", "check"] },
  // The settings properties: synchronous apply, atomic refusal, idempotence, round-trip.
  { id: "settings", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-settings.mjs"] },
  // Voice: one reply, never silent, no claim without a check, own language.
  { id: "guards-voice", command: "node", args: ["scripts/ava-voice.mjs", "--check"] },
  { id: "voice", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-voice.mjs"] },
  // Safe defaults: outward asks, secrets scrubbed, untrusted text fenced.
  { id: "guards-safety", command: "node", args: ["scripts/ava-safety.mjs", "--check"] },
  { id: "safety", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-safety.mjs"] },
  // Follow-ups for work left unfinished: one per cycle after the Manila-day threshold.
  { id: "followup", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-followup.mjs"] },
  // Watchers: app events and days of silence, plus the heartbeat's queued event read.
  { id: "watchers", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-watchers.mjs"] },
  // Chat store: stop, resume, rename, archive, restore; append-only.
  { id: "chats", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-chats.mjs"] },
  // A cart store must be append-only, one store per cart, and hold no card.
  { id: "guards-shop", command: "node", args: ["scripts/ava-shop.mjs", "--check"] },
  { id: "guards-wasm", command: "node", args: ["scripts/check-wasm-budget.mjs"] },
  { id: "guards-orders", command: "node", args: ["scripts/check-orders.mjs"] },
  { id: "guards-licences", command: "node", args: ["scripts/check-licences.mjs"] },
  { id: "guards-media", command: "node", args: ["scripts/check-media.mjs"] },
  // The generated licence files against licenses.json, in a temp dir: a stale
  // THIRD_PARTY_NOTICES.md or lib/licences.generated.js fails here.
  { id: "guards-notices", command: "node", args: ["--test", "scripts/test-notices.mjs"] },
  // A step that fails must print why: every script a workflow runs has to
  // speak, and the tauri proof has to name each way out.
  { id: "guards-ci", command: "node", args: ["--test", "scripts/test-ci-diagnostics.mjs"] },
  { id: "guards-skills", command: "node", args: ["scripts/sync-skills.mjs", "--check"] },
  { id: "guards-tests", command: "node", args: ["--test", "scripts/test-heartbeat.mjs", "scripts/test-ava-worker.mjs", "scripts/test-skills.mjs", "scripts/test-git-push.mjs", "scripts/test-git-token.mjs"] },
  { id: "guards-doc", command: "node", args: ["scripts/skills-doc.mjs", "--check"] },
  { id: "guards-motion", command: "node", args: ["--test", "scripts/test-motion-gate.mjs"] },
  { id: "guards-motion-gate", command: "node", args: ["scripts/check-motion.mjs", "packages/avante-motion", "packages/avante-editorial", "packages/avante-engine/src/design"] },
  // The ten node suites are one command in `npm run check`; split in two so a
  // slow machine still finishes each half inside one command.
  { id: "node-a", command: node("test-pin-guard.mjs", "test-sources.mjs", "test-room-physics.mjs", "test-media-compute.mjs", "test-media-golden.mjs", "test-media-packages.mjs")[0], args: node("test-pin-guard.mjs", "test-sources.mjs", "test-room-physics.mjs", "test-media-compute.mjs", "test-media-golden.mjs", "test-media-packages.mjs")[1] },
  { id: "node-b", command: node("test-engine-golden.mjs", "test-sim.mjs", "test-ai-cli.mjs", "test-model.mjs", "test-plugins.mjs", "test-design.mjs", "test-bot.mjs", "test-bot-task.mjs")[0], args: node("test-engine-golden.mjs", "test-sim.mjs", "test-ai-cli.mjs", "test-model.mjs", "test-plugins.mjs", "test-design.mjs", "test-bot.mjs", "test-bot-task.mjs")[1] },
  // The 46-link absorb pass: ledger, candidates, plugin manifests, shared skills router, panel, local whisper, game loop and OG cards.
  { id: "absorb", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-absorb.mjs"] },
  // The four-core proofs (npm run check runs them; they were absent here, so
  // `npm test` never exercised Core 1–4): Ava compaction/lanes/ads/stops/
  // absorb, the shared app shell, the data-only sandbox, and the site-min
  // starter build. CI runs npm test, so they belong in the parts.
  { id: "cores", command: node("test-ava.mjs", "test-ava-autonomy.mjs", "test-ava-browse.mjs", "test-ava-apps.mjs", "test-ava-shop.mjs", "test-app-shell.mjs", "test-tauri-page.mjs", "test-sandbox.mjs", "test-site-min.mjs")[0], args: node("test-ava.mjs", "test-ava-autonomy.mjs", "test-ava-browse.mjs", "test-ava-apps.mjs", "test-ava-shop.mjs", "test-app-shell.mjs", "test-tauri-page.mjs", "test-sandbox.mjs", "test-site-min.mjs")[1] },
  { id: "smoke", command: "npm", args: ["run", "smoke"] },
  { id: "sdk", command: "npm", args: ["run", "smoke:sdk"] },
  { id: "procgen", command: "npm", args: ["run", "procgen:check"] },
];

const wanted = process.argv.slice(2);
const parts = wanted.length ? PARTS.filter((part) => wanted.includes(part.id)) : PARTS;
if (parts.length === 0) {
  console.error(`test-parts: no part called ${wanted.join(", ")}; try ${PARTS.map((p) => p.id).join(", ")}`);
  process.exit(2);
}

const results = [];
for (const part of parts) {
  if (part.needs && !has(part.needs)) {
    console.log(`test-parts: ${part.id} skipped — ${part.needs} is not installed here`);
    results.push({ id: part.id, status: 0, seconds: "skipped" });
    continue;
  }
  const started = Date.now();
  const run = spawnSync(part.command, part.args, { stdio: "inherit", shell: process.platform === "win32" });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  results.push({ id: part.id, status: run.status ?? 1, seconds });
  console.log(`\ntest-parts: ${part.id} ${run.status === 0 ? "passed" : "FAILED"} in ${seconds}s\n`);
}

const failed = results.filter((result) => result.status !== 0);
console.log("test-parts: " + results.map((r) => `${r.id} ${r.status === 0 ? "ok" : "fail"} ${r.seconds}s`).join(" · "));
process.exit(failed.length ? 1 : 0);
