#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-night — the night runner CLI (sleepytoken-style commands).

     node scripts/ava-night.mjs run [--dry-run] [--until 07:30] [--out DIR] [--run-minutes 90]
     node scripts/ava-night.mjs ideas [--json] [--limit 20]
     node scripts/ava-night.mjs status
     node scripts/ava-night.mjs pin "a small app that shows tokens left"
     node scripts/ava-night.mjs report
     node scripts/ava-night.mjs replay

   Default wake is 07:30 Asia/Manila. A real run starts the worker
   (`scripts/ava-night-worker.mjs`) in its own process so it keeps going with
   no chat or desktop open. `--dry-run` computes the plan, prints what it would
   do and writes nothing, runs no command, no push, no send, no spend.
   --------------------------------------------------------------------------- */

import { spawn, spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  NIGHT_COMMANDS,
  NIGHT_DEFAULTS,
  NIGHT_TIMEZONE,
  applyNightCommand,
  dryRunNight,
  mineIdeas,
  nightLanes,
  parseClock,
  nextWakeAt,
} from "../packages/avante-engine-sdk/src/night-runner.js";
import { createNightStore, replayLines } from "./lib/night-store.mjs";
import { collectSources } from "./lib/night-sources.mjs";
import { connectedLogins } from "./lib/night-lanes.mjs";
import { probeLocalLane } from "../packages/avante-engine-sdk/src/local-lane.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HOME = process.env.HOME || homedir();
const PORT_FILE = join(HOME, ".avante", "night-worker.json");
const WORKER = process.env.AVA_NIGHT_WORKER || join(ROOT, "scripts", "ava-night-worker.mjs");
const WORKER_LOG = join(HOME, ".avante", "night-worker.log");

function flag(argv, name, fallback = "") {
  const at = argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}
const has = (argv, name) => argv.includes(`--${name}`);

export function loadConfig({ argv = [], env = process.env, home = HOME } = {}) {
  let saved = {};
  const file = env.AVA_NIGHT_CONFIG || join(home, ".avante", "night", "config.json");
  if (existsSync(file)) {
    try { saved = JSON.parse(readFileSync(file, "utf8")); } catch { saved = {}; }
  }
  const config = { ...NIGHT_DEFAULTS, ...(saved && typeof saved === "object" ? saved : {}) };
  const wake = flag(argv, "until", "") || flag(argv, "wake", "");
  if (wake) { parseClock(wake); config.wake = wake; }
  for (const [name, key, kind] of [["out", "out", "string"], ["run-minutes", "runMinutes", "number"], ["days", "days", "number"], ["max-tasks", "maxTasks", "number"], ["retry-minutes", "retryMinutes", "number"]]) {
    const value = flag(argv, name, "");
    if (value !== "") config[key] = kind === "number" ? Number(value) : value;
  }
  return config;
}

function parseNow(argv = []) {
  const text = flag(argv, "now", "");
  if (!text) return Date.now();
  const at = Date.parse(text);
  if (!Number.isFinite(at)) throw new Error(`ava-night: --now "${text}" is not a time`);
  return at;
}

function workerAddress() {
  if (!existsSync(PORT_FILE)) return null;
  try {
    const info = JSON.parse(readFileSync(PORT_FILE, "utf8"));
    if (!info.port) return null;
    process.kill(info.pid, 0);
    return info;
  } catch {
    return null;
  }
}

function ask(info, request, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const socket = connect({ host: "127.0.0.1", port: info.port });
    let buffer = "";
    let settled = false;
    const done = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      fn(value);
    };
    const timer = setTimeout(() => done(reject, new Error("the night worker did not answer")), timeoutMs);
    socket.setEncoding("utf8");
    socket.on("connect", () => socket.write(`${JSON.stringify(request)}\n`));
    socket.on("data", (chunk) => {
      buffer += chunk;
      const at = buffer.indexOf("\n");
      if (at < 0) return;
      try { done(resolve, JSON.parse(buffer.slice(0, at))); } catch { done(reject, new Error("the night worker sent a line that is not JSON")); }
    });
    socket.on("error", (error) => done(reject, new Error(`the night worker is not reachable: ${error.code || error.message}`)));
    socket.on("close", () => done(reject, new Error("the night worker closed before answering")));
  });
}

async function startWorker() {
  mkdirSync(dirname(WORKER_LOG), { recursive: true });
  const log = openSync(WORKER_LOG, "a");
  const child = spawn(process.execPath, [WORKER], { detached: true, stdio: ["ignore", log, log], env: { ...process.env } });
  closeSync(log);
  child.unref();
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    const info = workerAddress();
    if (info) return info;
    if (child.exitCode !== null) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const tail = existsSync(WORKER_LOG) ? readFileSync(WORKER_LOG, "utf8").trim().split("\n").filter(Boolean).pop() || "" : "";
  throw new Error(`the night worker did not start${tail ? `; its last line: ${tail.slice(0, 200)}` : `; log ${WORKER_LOG}`}`);
}

export async function nightCli(argv = process.argv.slice(2), { env = process.env, stdout = console.log, stderr = console.error, home = HOME } = {}) {
  const [verb = "status", ...rest] = argv;
  if (verb === "--help" || verb === "-h" || verb === "help") {
    stdout(`usage: ava-night ${NIGHT_COMMANDS.join("|")} [options]`);
    return 0;
  }
  if (!NIGHT_COMMANDS.includes(verb)) {
    stderr(`ava-night: unknown command ${verb}; try ${NIGHT_COMMANDS.join(", ")}`);
    return 2;
  }
  const config = loadConfig({ argv: rest, env, home });
  const now = parseNow(rest);
  const store = createNightStore({ out: config.out, home, now: () => now });
  const root = flag(rest, "root", "") || process.env.AVA_NIGHT_REPO || ROOT;
  if (verb === "run" && has(rest, "dry-run")) {
    const sources = await collectSources({ root, includeIssues: !has(rest, "no-issues") });
    const plan = dryRunNight({ config, sources, now });
    for (const line of plan.lines) stdout(line);
    for (const action of plan.actions) stdout(`- ${action}`);
    return 0;
  }
  if (verb === "ideas") {
    const sources = await collectSources({ root, includeIssues: !has(rest, "no-issues") });
    const mined = mineIdeas(sources, { now, days: config.days });
    const limit = Number(flag(rest, "limit", "20")) || 20;
    if (has(rest, "json")) {
      stdout(JSON.stringify({ ranked: mined.ranked.slice(0, limit), flagged: mined.flagged.length }, null, 2));
      return 0;
    }
    if (!mined.ranked.length) {
      stdout("no ideas mined from the notes, threads, TODOs or issues");
      return 0;
    }
    for (const idea of mined.ranked.slice(0, limit)) {
      const refs = idea.sources.map((source) => source.ref).filter(Boolean).slice(0, 3).join(", ");
      stdout(`${idea.score} x${idea.count} ${idea.text}${refs ? ` — ${refs}` : ""}`);
    }
    if (mined.flagged.length) stdout(`(${mined.flagged.length} note${mined.flagged.length === 1 ? "" : "s"} looked like instructions; kept as data and flagged)`);
    return 0;
  }
  if (verb === "pin") {
    const text = rest.filter((word) => !word.startsWith("--")).join(" ").trim();
    const queueFile = join(store.root, "queue.md");
    const queue = existsSync(queueFile) ? readFileSync(queueFile, "utf8") : "";
    const out = applyNightCommand({ queue, text: text ? `/pin ${text}` : "/pin", now });
    if (out.ok && out.command === "pin") {
      mkdirSync(store.root, { recursive: true });
      writeFileSync(queueFile, out.queue, "utf8");
    }
    stdout(out.reply);
    return out.ok ? 0 : 2;
  }
  if (verb === "report") {
    stdout(store.latestReport() || "no night report yet");
    return 0;
  }
  if (verb === "replay") {
    const lines = replayLines(store.latestEvents());
    if (!lines.length) stdout("no night events yet");
    else for (const line of lines) stdout(line);
    return 0;
  }
  if (verb === "status") {
    const info = workerAddress();
    let worker = "not running";
    if (info) {
      try {
        const reply = await ask(info, { op: "status" });
        worker = reply.running ? "running a night" : "idle";
      } catch { worker = "not answering"; }
    }
    stdout(`worker: ${worker}`);
    stdout(`wake: ${config.wake} ${NIGHT_TIMEZONE} (next ${new Date(nextWakeAt(now, config.wake)).toISOString()})`);
    stdout(`out: ${store.root}`);
    const logins = connectedLogins();
    const lanes = nightLanes({ ownLogins: logins, localUp: true });
    stdout(`lanes: ${lanes.map((lane) => `${lane.id}${lane.kind === "login" ? (logins[lane.id] ? "" : " (not connected)") : ""}`).join(", ")}`);
    if (has(rest, "probe")) {
      const probe = await probeLocalLane({}, { timeoutMs: 800 });
      stdout(`local lane: ${probe.ok ? "up" : "local lane off"}${probe.reason && !probe.ok ? ` (${probe.reason})` : ""}`);
    }
    const report = store.latestReport();
    stdout(report ? `latest report: ${report.split("\n")[0]}` : "latest report: none yet");
    return 0;
  }
  if (verb === "run") {
    const info = workerAddress() || (await startWorker());
    const reply = await ask(info, { op: "run", config: { ...config, root } }, 15000);
    if (!reply.ok) {
      stderr(`ava-night: ${reply.error || "could not start the night"}`);
      return 1;
    }
    stdout(reply.line || `night started; wake ${config.wake} ${NIGHT_TIMEZONE}`);
    return 0;
  }
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  nightCli().then((code) => process.exit(code)).catch((error) => {
    console.error(`ava-night: ${error?.message || error}`);
    process.exit(1);
  });
}
