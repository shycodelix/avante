#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-python-browser — send model-written Python to the CDP worker.

     node scripts/ava-python-browser.mjs --code "print(state())"
     node scripts/ava-python-browser.mjs --file script.py
     node scripts/ava-python-browser.mjs --status
     node scripts/ava-python-browser.mjs --close

   Starts `scripts/ava-cdp-worker.mjs` on demand, detached, so the browser and
   its `state` survive the CLI that started it. The worker owns Chromium over
   CDP and runs the Python in a separate child process.
   --------------------------------------------------------------------------- */

import { spawn } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { BROWSER_PYTHON_TIMEOUT_MS } from "../packages/avante-engine-sdk/src/ava-python-browser.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HOME = process.env.HOME || homedir();
const PORT_FILE = join(HOME, ".avante", "cdp-worker.json");
const WORKER = process.env.AVA_CDP_WORKER || join(ROOT, "scripts", "ava-cdp-worker.mjs");
const WORKER_LOG = join(HOME, ".avante", "cdp-worker.log");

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

async function startWorker() {
  mkdirSync(dirname(WORKER_LOG), { recursive: true });
  const log = openSync(WORKER_LOG, "a");
  const child = spawn(process.execPath, [WORKER], { detached: true, stdio: ["ignore", log, log], env: { ...process.env } });
  closeSync(log);
  child.unref();
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const info = workerAddress();
    if (info) return info;
    if (child.exitCode !== null) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const tail = existsSync(WORKER_LOG) ? readFileSync(WORKER_LOG, "utf8").trim().split("\n").filter(Boolean).pop() || "" : "";
  throw new Error(`the cdp worker ${child.exitCode !== null ? `stopped with code ${child.exitCode}` : "did not start in 30 s"}${tail ? `; its last line: ${tail.slice(0, 200)}` : `; log ${WORKER_LOG}`}`);
}

export function ask(info, request, { timeoutMs = BROWSER_PYTHON_TIMEOUT_MS + 15000 } = {}) {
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
    const timer = setTimeout(() => done(reject, new Error(`the cdp worker did not answer in ${Math.round(timeoutMs / 1000)} s`)), timeoutMs);
    socket.setEncoding("utf8");
    socket.on("connect", () => socket.write(`${JSON.stringify(request)}\n`));
    socket.on("data", (chunk) => {
      buffer += chunk;
      const at = buffer.indexOf("\n");
      if (at < 0) return;
      try { done(resolve, JSON.parse(buffer.slice(0, at).trim())); }
      catch { done(reject, new Error("the cdp worker sent a line that is not JSON")); }
    });
    socket.on("error", (error) => done(reject, new Error(`the cdp worker is not reachable: ${error.code || error.message}`)));
    socket.on("close", () => done(reject, new Error("the cdp worker closed before answering")));
  });
}

export async function runBrowserCode({ code, env = process.env } = {}) {
  const info = workerAddress() || (await startWorker());
  const reply = await ask(info, { op: "run", code: String(code ?? "") });
  if (!reply.ok) return { ok: false, error: reply.error || "the cdp worker failed", stdout: "", stderr: "", state: {} };
  return reply;
}

async function main(argv) {
  const has = (name) => argv.includes(`--${name}`);
  const valueOf = (name) => {
    const at = argv.indexOf(`--${name}`);
    return at >= 0 ? argv[at + 1] : undefined;
  };
  if (has("status")) {
    const info = workerAddress();
    if (!info) { console.log("ava-cdp-worker: not running"); return 0; }
    console.log(JSON.stringify(await ask(info, { op: "status" })));
    return 0;
  }
  if (has("close")) {
    const info = workerAddress();
    if (!info) { console.log("ava-cdp-worker: not running"); return 0; }
    await ask(info, { op: "close" }).catch(() => null);
    console.log("ava-cdp-worker: closed");
    return 0;
  }
  let code = valueOf("code");
  const file = valueOf("file");
  if (file) code = readFileSync(file, "utf8");
  if (code === undefined) {
    code = readFileSync(0, "utf8");
  }
  if (!String(code || "").trim()) {
    console.error("usage: ava-python-browser --code <python> | --file <path> | --status | --close");
    return 2;
  }
  const result = await runBrowserCode({ code });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (!result.ok) {
    console.error(`ava-python-browser: ${result.error || "the run failed"}`);
    return 1;
  }
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main(process.argv.slice(2)).then((code) => process.exit(code)).catch((error) => {
    console.error(`ava-python-browser: ${error?.message || error}`);
    process.exit(1);
  });
}
