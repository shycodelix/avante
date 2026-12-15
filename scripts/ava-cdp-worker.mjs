#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-cdp-worker — the browser tool's worker: model-written Python over CDP.

   A separate process, like the browse worker. It owns one Chromium over the
   Chrome DevTools Protocol and runs model-written Python in a child process
   with the helpers from `packages/avante-engine-sdk/src/ava-python-browser.js`
   pre-imported. `state` persists across calls in this process, so a helper
   set up in one call is still there in the next.

   Control socket (newline-delimited JSON on 127.0.0.1, port in
   `~/.avante/cdp-worker.json`):
     {"op":"run","code":"..."} -> {"ok":true,"stdout":"...","stderr":"...","state":{...}}
     {"op":"state"}            -> {"ok":true,"state":{...}}
     {"op":"status"}
     {"op":"close"}
   A second socket serves the Python helper RPCs while the child runs.
   --------------------------------------------------------------------------- */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  BROWSER_PYTHON_TIMEOUT_MS,
  PYTHON_BROWSER_HELPERS,
  buildPythonRun,
  createCdpBridge,
} from "../packages/avante-engine-sdk/src/ava-python-browser.js";

const HOME = process.env.HOME || homedir();
const PROFILE = process.env.AVA_CDP_PROFILE || join(HOME, ".avante", "cdp-profile");
const PORT_FILE = join(HOME, ".avante", "cdp-worker.json");
const CHROME = process.env.AVA_CHROME || "";

/** Find a Chromium/Chrome binary on PATH. */
export function findChrome(env = process.env) {
  if (CHROME && existsSync(CHROME)) return CHROME;
  const names = ["chromium", "chromium-browser", "google-chrome", "google-chrome-stable", "chrome"];
  for (const dir of String(env.PATH || "").split(":").filter(Boolean)) {
    for (const name of names) {
      const full = join(dir, name);
      if (existsSync(full)) return full;
    }
  }
  return null;
}

class CdpClient {
  constructor(url) {
    this.url = url;
    this.next = 1;
    this.pending = new Map();
    this.ws = new WebSocket(url);
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", () => resolve());
      this.ws.addEventListener("error", () => reject(new Error("cdp websocket failed to open")));
    });
    this.ws.addEventListener("message", (event) => {
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (message.id && this.pending.has(message.id)) {
        const entry = this.pending.get(message.id);
        this.pending.delete(message.id);
        clearTimeout(entry.timer);
        if (message.error) entry.reject(new Error(message.error.message || JSON.stringify(message.error)));
        else entry.resolve(message.result || {});
      }
    });
  }
  async send(method, params = {}, sessionId = null, timeoutMs = 15000) {
    await this.ready;
    const id = this.next++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`cdp ${method} timed out after ${timeoutMs}ms`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.ws.send(JSON.stringify(payload));
    });
  }
  close() {
    try { this.ws.close(); } catch { /* already closed */ }
  }
}

let chrome = null;
let cdp = null;
let sessionId = null;
let starting = null;
const state = {};
let bridge = null;

function launchChrome(profile) {
  return new Promise((resolve, reject) => {
    const binary = findChrome();
    if (!binary) {
      reject(new Error("no Chrome or Chromium found (set AVA_CHROME to the browser binary)"));
      return;
    }
    mkdirSync(profile, { recursive: true });
    const child = spawn(binary, [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "about:blank",
    ], { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { child.kill("SIGKILL"); } catch { /* gone */ }
      reject(new Error("Chrome did not report a DevTools endpoint in 20 s"));
    }, 20000);
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
      const match = /DevTools listening on (ws:\/\/\S+)/.exec(stderr);
      if (match && !settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ child, wsUrl: match[1] });
      }
    });
    child.on("exit", (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`Chrome exited with code ${code}: ${stderr.trim().split("\n").pop() || "no output"}`));
      }
    });
  });
}

async function ensureBrowser() {
  if (cdp && sessionId) return;
  if (starting) return starting;
  starting = (async () => {
    const launched = await launchChrome(PROFILE);
    chrome = launched.child;
    cdp = new CdpClient(launched.wsUrl);
    const created = await cdp.send("Target.createTarget", { url: "about:blank" });
    const attached = await cdp.send("Target.attachToTarget", { targetId: created.targetId, flatten: true });
    sessionId = attached.sessionId;
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Runtime.enable", {}, sessionId);
    bridge = createCdpBridge({
      call: (method, params) => cdp.send(method, params, sessionId, 20000),
      state,
      savePng: (path, base64) => {
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, Buffer.from(base64, "base64"));
      },
    });
  })();
  try {
    await starting;
  } finally {
    starting = null;
  }
}

/** Start the helper RPC server for one Python run. */
function startHelperServer() {
  return new Promise((resolve, reject) => {
    const server = createServer((socket) => {
      let buffer = "";
      socket.setEncoding("utf8");
      socket.on("data", async (chunk) => {
        buffer += chunk;
        let at;
        while ((at = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, at);
          buffer = buffer.slice(at + 1);
          if (!line.trim()) continue;
          try {
            const request = JSON.parse(line);
            await ensureBrowser();
            const result = await bridge.handle(request);
            socket.write(`${JSON.stringify({ ok: true, result })}\n`);
          } catch (error) {
            socket.write(`${JSON.stringify({ ok: false, error: String(error?.message || error) })}\n`);
          }
        }
      });
      socket.on("error", () => {});
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

function runChild(binary, args, { env = {}, cwd = undefined, timeoutMs = BROWSER_PYTHON_TIMEOUT_MS } = {}) {
  return new Promise((resolve) => {
    const child = spawn(binary, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try { child.kill("SIGKILL"); } catch { /* gone */ }
    }, timeoutMs);
    child.on("error", (error) => {
      clearTimeout(timer);
      resolve({ code: 1, stdout, stderr: String(error.message || error), timedOut: false });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, stdout, stderr: timedOut ? `${stderr}\nrun timed out after ${timeoutMs}ms`.trim() : stderr, timedOut });
    });
  });
}

export async function runPython(code) {
  await ensureBrowser();
  const dir = mkdtempSync(join(tmpdir(), "ava-browser-"));
  const helper = await startHelperServer();
  try {
    const port = helper.address().port;
    writeFileSync(join(dir, "ava_cdp.py"), PYTHON_BROWSER_HELPERS);
    writeFileSync(join(dir, "run.py"), buildPythonRun(code));
    const python = process.env.AVA_PYTHON || "python3";
    const run = await runChild(python, [join(dir, "run.py")], {
      cwd: dir,
      env: { AVA_BROWSER_PORT: String(port), AVA_BROWSER_HELPER_TIMEOUT: "60" },
      timeoutMs: BROWSER_PYTHON_TIMEOUT_MS,
    });
    return {
      ok: run.code === 0 && !run.timedOut,
      code: run.code,
      stdout: run.stdout.slice(0, 60000),
      stderr: run.stderr.slice(0, 60000),
      ...(run.timedOut ? { error: "browser python timed out" } : {}),
      state: { ...state },
    };
  } finally {
    helper.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

export async function startWorker() {
  mkdirSync(join(HOME, ".avante"), { recursive: true });
  let closing = false;
  const server = createServer((socket) => {
    let buffer = "";
    socket.setEncoding("utf8");
    socket.on("data", async (chunk) => {
      buffer += chunk;
      let at;
      while ((at = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, at);
        buffer = buffer.slice(at + 1);
        if (!line.trim()) continue;
        let request;
        try { request = JSON.parse(line); } catch {
          socket.write(`${JSON.stringify({ ok: false, error: "a request is not JSON" })}\n`);
          continue;
        }
        try {
          if (request.op === "run") {
            const result = await runPython(String(request.code ?? ""));
            socket.write(`${JSON.stringify({ ok: true, ...result })}\n`);
          } else if (request.op === "state") {
            socket.write(`${JSON.stringify({ ok: true, state: { ...state } })}\n`);
          } else if (request.op === "status") {
            socket.write(`${JSON.stringify({ ok: true, browser: Boolean(cdp), profile: PROFILE, state: { ...state } })}\n`);
          } else if (request.op === "close") {
            closing = true;
            socket.write(`${JSON.stringify({ ok: true, closed: true })}\n`);
            try { if (cdp) cdp.close(); } catch { /* closed */ }
            try { if (chrome) chrome.kill("SIGTERM"); } catch { /* gone */ }
            try { server.close(); } catch { /* closed */ }
            try { if (existsSync(PORT_FILE)) unlinkSync(PORT_FILE); } catch { /* gone */ }
            setTimeout(() => process.exit(0), 50);
          } else {
            socket.write(`${JSON.stringify({ ok: false, error: `no op ${request.op}` })}\n`);
          }
        } catch (error) {
          socket.write(`${JSON.stringify({ ok: false, error: String(error?.message || error) })}\n`);
        }
      }
    });
    socket.on("error", () => {});
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  writeFileSync(PORT_FILE, `${JSON.stringify({ pid: process.pid, port, profile: PROFILE, started: new Date().toISOString() })}\n`);
  console.log(`ava-cdp-worker: listening on 127.0.0.1:${port}, profile ${PROFILE}`);
  process.on("SIGTERM", () => {
    closing = true;
    try { if (cdp) cdp.close(); } catch { /* closed */ }
    try { if (chrome) chrome.kill("SIGTERM"); } catch { /* gone */ }
    process.exit(0);
  });
  process.on("exit", () => {
    try { if (!closing && existsSync(PORT_FILE)) unlinkSync(PORT_FILE); } catch { /* gone */ }
  });
  return { server, port };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  startWorker().catch((error) => {
    console.log(`ava-cdp-worker: ${String(error?.message || error).split("\n")[0].slice(0, 200)}`);
    process.exit(3);
  });
}
