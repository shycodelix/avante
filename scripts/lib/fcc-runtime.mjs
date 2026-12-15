/* ---------------------------------------------------------------------------
   Start, stop and inspect the Free Claude Code router.

   FCC is AGPL-3.0-only and runs as its own process. This module never imports
   FCC Python code: it builds the environment, starts `fcc-server` through `uv`,
   writes a pid file and a log outside the repo, and polls `/health`.

   The router is optional. A missing `uv`, a missing Python 3.12 or a port
   already in use gives one plain line; no engine turn waits on it.
   --------------------------------------------------------------------------- */

import { spawn, spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

import { fccBaseUrl } from "../../packages/avante-engine-sdk/src/fcc.js";

export function fccHome(env = process.env) {
  return resolve(env.AVANTE_FCC_HOME || join(env.HOME || homedir(), ".avante", "fcc"));
}

export function fccPaths(env = process.env) {
  const home = fccHome(env);
  return { home, pid: join(home, "fcc.pid"), log: join(home, "fcc.log") };
}

function keyList(keys) {
  return JSON.stringify(keys);
}

/** The environment FCC reads. Keys ride in the environment, never in argv. */
export function fccEnv(config, secrets = {}, env = process.env) {
  const routes = config.routes;
  const apinexId = config.apinex?.id || "apinex";
  const coding = config.fallbackOrder.coding
    .map((id) => routes.find((route) => route.id === id))
    .filter((route) => route && route.providerId !== apinexId);
  const lead = coding[0];
  const rest = coding.slice(1);
  const out = {
    ...env,
    HOST: config.service.host,
    PORT: String(config.service.port),
    FCC_OPEN_BROWSER: "false",
    PROXY_AUTH_ENABLED: "false",
    MESSAGING_PLATFORM: "none",
    VOICE_NOTE_ENABLED: env.VOICE_NOTE_ENABLED === "true" ? "true" : "false",
    UV_PYTHON: env.UV_PYTHON || "3.12",
    WHISPER_DEVICE: "cpu",
    WHISPER_MODEL: env.WHISPER_MODEL || "base",
    LOG_LEVEL: env.LOG_LEVEL || "INFO",
    LOG_RAW_API_PAYLOADS: "false",
    LOG_RAW_SSE_EVENTS: "false",
    LOG_RAW_MESSAGING_CONTENT: "false",
    LOG_RAW_CLI_DIAGNOSTICS: "false",
    LOG_MESSAGING_ERROR_DETAILS: "false",
    PROVIDER_RATE_LIMIT: String(config.limits.rateLimit),
    PROVIDER_RATE_WINDOW: String(Math.max(1, Math.round(config.limits.rateWindowMs / 1000))),
    PROVIDER_MAX_CONCURRENCY: String(config.limits.maxConcurrency),
    PROVIDER_MAX_ATTEMPTS: String(config.limits.maxAttemptsPerModel),
    MODEL: lead.fccModel,
    MODEL_FALLBACKS: JSON.stringify(rest.map((route) => ({ model: route.fccModel }))),
  };
  for (const provider of config.secrets.providers) {
    const keys = secrets[provider.id];
    if (Array.isArray(keys) && keys.length) out[provider.env] = keyList(keys);
  }
  for (const local of config.localProviders) {
    if (local.fccEnv && local.fccEnvValue) out[local.fccEnv] = local.fccEnvValue;
  }
  // The APINEX key belongs to the engine's APINEX lane, never to the FCC child process.
  if (config.apinex?.keyEnv) delete out[config.apinex.keyEnv];
  return out;
}

function hasUv(env) {
  return spawnSync("uv", ["--version"], { stdio: "ignore", env }).status === 0;
}

function pidAlive(pid) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function readPid(paths) {
  try {
    const pid = Number(readFileSync(paths.pid, "utf8").trim());
    return Number.isInteger(pid) && pid > 0 ? pid : null;
  } catch {
    return null;
  }
}

async function healthOnce(config, timeoutMs = 1200) {
  try {
    const signal = AbortSignal.timeout(timeoutMs);
    const response = await fetch(`${fccBaseUrl(config)}${config.service.healthPath}`, { signal });
    return { ok: response.ok, status: response.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

export async function fccStatus(config, env = process.env) {
  const paths = fccPaths(env);
  const pid = readPid(paths);
  const health = await healthOnce(config);
  const running = pidAlive(pid);
  return {
    ok: health.ok,
    running,
    pid: running ? pid : null,
    status: health.status,
    home: paths.home,
    log: paths.log,
    line: health.ok
      ? `fcc: up at ${fccBaseUrl(config)}${running ? ` (pid ${pid})` : ""}`
      : running
        ? `fcc: process ${pid} is running but ${config.service.healthPath} does not answer yet; log: ${paths.log}`
        : `fcc: down at ${fccBaseUrl(config)}; start it with: ${config.service.startCommand}`,
  };
}

export async function startFcc(config, { secrets = {}, env = process.env, waitMs = 20000 } = {}) {
  const paths = fccPaths(env);
  const before = await fccStatus(config, env);
  if (before.ok) return { ...before, started: false, line: `fcc: already up at ${fccBaseUrl(config)}` };
  if (before.running) return { ...before, started: false };

  if (!hasUv(env)) {
    return {
      ok: false,
      running: false,
      started: false,
      code: "no_uv",
      line: `fcc: uv is not installed; install it, then run: ${config.service.installCommand}; the router stays down and engine turns continue`,
    };
  }

  mkdirSync(paths.home, { recursive: true, mode: 0o700 });
  const log = openSync(paths.log, "a", 0o600);
  const child = spawn("uv", ["run", "--project", resolve("vendor/free-claude-code"), "--no-dev", "fcc-server"], {
    cwd: paths.home,
    env: fccEnv(config, secrets, env),
    detached: true,
    stdio: ["ignore", log, log],
  });
  closeSync(log);
  child.unref();
  if (child.pid) writeFileSync(paths.pid, `${child.pid}\n`, { encoding: "utf8", mode: 0o600 });

  const deadline = Date.now() + waitMs;
  while (Date.now() < deadline) {
    const health = await healthOnce(config);
    if (health.ok) {
      return {
        ok: true,
        running: true,
        started: true,
        pid: child.pid || null,
        home: paths.home,
        log: paths.log,
        line: `fcc: up at ${fccBaseUrl(config)}${child.pid ? ` (pid ${child.pid})` : ""}`,
      };
    }
    if (child.exitCode !== null) break;
    await new Promise((done) => setTimeout(done, 400));
  }
  return {
    ok: false,
    running: pidAlive(child.pid),
    started: true,
    pid: child.pid || null,
    home: paths.home,
    log: paths.log,
    code: "not_ready",
    line: `fcc: started but ${config.service.healthPath} did not answer within ${Math.round(waitMs / 1000)}s; read ${paths.log}; engine turns continue`,
  };
}

export function stopFcc(config, env = process.env) {
  const paths = fccPaths(env);
  const pid = readPid(paths);
  if (!pid || !pidAlive(pid)) {
    try { rmSync(paths.pid, { force: true }); } catch { /* best effort */ }
    return { ok: true, stopped: false, line: "fcc: not running" };
  }
  try {
    process.kill(pid, "SIGTERM");
  } catch {
    return { ok: false, stopped: false, line: `fcc: could not stop pid ${pid}` };
  }
  try { rmSync(paths.pid, { force: true }); } catch { /* best effort */ }
  return { ok: true, stopped: true, pid, line: `fcc: stopped pid ${pid}` };
}

/** True when the router answers. Never throws, never waits long. */
/**
 * One doctor report for a plain Linux box: uv, Python pin, resolved text
 * dependencies (torch is not one of them) and the router's health probe.
 */
export async function fccDoctor(config, {
  env = process.env,
  root = resolve("."),
  spawnImpl = spawnSync,
  statusImpl = fccStatus,
} = {}) {
  const lines = [];
  const run = (cmd, args) => {
    try {
      const out = spawnImpl(cmd, args, { encoding: "utf8", env, timeout: 15000 });
      return {
        code: typeof out.status === "number" ? out.status : 1,
        stdout: String(out.stdout || "").trim(),
        stderr: String(out.stderr || "").trim(),
      };
    } catch (error) {
      return { code: 1, stdout: "", stderr: String(error?.message || error) };
    }
  };
  const firstLine = (text) => String(text || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean)[0] || "";
  const vendor = join(root, "vendor", "free-claude-code");
  const pin = "3.12";

  const uv = run("uv", ["--version"]);
  const uvOk = uv.code === 0;
  lines.push(uvOk
    ? `uv: present (${firstLine(uv.stdout) || "version unknown"})`
    : `uv: missing; install uv, then run: ${config.service.installCommand}`);

  const venvPython = join(vendor, ".venv", "bin", "python");
  const uvPython = run("uv", ["python", "find", pin, "--project", vendor]);
  const pythonBin = existsSync(venvPython) ? venvPython : uvPython.code === 0 && firstLine(uvPython.stdout) ? firstLine(uvPython.stdout) : "python3";
  const py = run(pythonBin, ["--version"]);
  const pyText = firstLine(py.stdout) || firstLine(py.stderr);
  const pyVersion = (/(\d+\.\d+(?:\.\d+)?)/.exec(pyText) || [])[1] || "";
  const pythonOk = py.code === 0 && pyVersion.startsWith(`${pin}.`);
  lines.push(py.code === 0
    ? `python: ${pyText.replace(/^Python\s+/i, "")}${pythonOk ? "" : ` (expected ${pin}; pinned in vendor/free-claude-code/.python-version)`}`
    : `python: missing (expected ${pin}; pinned in vendor/free-claude-code/.python-version)`);

  let depsOk = false;
  if (existsSync(venvPython)) {
    const deps = run(venvPython, ["-c", "import fastapi, uvicorn, httpx; import importlib.util; print('torch=' + str(bool(importlib.util.find_spec('torch'))))" ]);
    if (deps.code === 0) {
      depsOk = true;
      const torch = /torch=True/.test(deps.stdout);
      lines.push(`deps: resolved (fastapi, uvicorn, httpx importable; ${torch ? "torch present" : "torch not installed"}; voice_local optional)`);
    } else {
      lines.push(`deps: not resolved (run: ${config.service.installCommand})`);
    }
  } else {
    lines.push(`deps: not resolved (no project venv; run: ${config.service.installCommand})`);
  }

  const status = await statusImpl(config, env);
  const base = fccBaseUrl(config);
  const healthPath = `${base}${config.service.healthPath}`;
  lines.push(status.ok
    ? `router: up at ${base}${status.pid ? ` (pid ${status.pid})` : ""}`
    : `router: down at ${base}${status.running && status.pid ? ` (process ${status.pid} not answering)` : ""}`);
  lines.push(status.status ? `health: HTTP ${status.status} from ${healthPath}` : `health: no response from ${healthPath}`);
  return {
    ok: uvOk && pythonOk && depsOk && status.ok,
    lines,
    uv: uvOk,
    python: pythonOk,
    pythonVersion: pyVersion,
    deps: depsOk,
    router: status.ok,
    healthStatus: status.status || 0,
  };
}

export async function fccReachable(config, timeoutMs = 1200) {
  return (await healthOnce(config, timeoutMs)).ok;
}

export function fccLogTail(env = process.env, lines = 20) {
  const paths = fccPaths(env);
  if (!existsSync(paths.log)) return "";
  const text = readFileSync(paths.log, "utf8").trimEnd().split(/\r?\n/);
  return text.slice(-lines).join("\n");
}
