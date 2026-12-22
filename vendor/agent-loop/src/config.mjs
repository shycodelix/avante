import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const CONFIG_FILES = ["agent-loop.config.mjs", "agent-loop.config.js", "agent-loop.config.json"];
const PROVIDERS = new Set(["claude", "codex"]);

export function defineConfig(config) {
  return config;
}

export async function loadConfig(root, explicitFile = null) {
  const file = explicitFile ? path.resolve(root, explicitFile) : await findConfig(root);
  if (!file) throw new Error("No agent-loop.config.mjs found. Run `agent-loop init` first.");
  const value = file.endsWith(".json")
    ? JSON.parse(await readFile(file, "utf8"))
    : (await import(`${pathToFileURL(file).href}?t=${Date.now()}`)).default;
  validateConfig(value);
  return { file, config: value };
}

export async function findConfig(root) {
  for (const name of CONFIG_FILES) {
    const file = path.join(root, name);
    try {
      await access(file);
      return file;
    } catch {}
  }
  return null;
}

export function resolveLoop(config, requestedName = null) {
  const name = requestedName ?? config.defaultLoop ?? Object.keys(config.loops)[0];
  const loop = config.loops[name];
  if (!loop) throw new Error(`Unknown loop '${name}'. Available loops: ${Object.keys(config.loops).join(", ")}`);
  return { name, loop, engineConfig: normalizeEngineConfig(config, loop) };
}

function normalizeEngineConfig(config, loop) {
  const policy = loop.policy;
  return {
    agents: config.providers,
    checks: loop.checks,
    task: loop.task,
    allowedPaths: loop.allowedPaths,
    checkEnvAllowlist: loop.checkEnvAllowlist ?? [],
    reportOnlyDays: policy.reportOnlyDays,
    initialLevel: policy.initialLevel === "fix" ? "L2" : "L1",
    output: policy.output,
    limits: {
      maxIterations: policy.maxIterations,
      maxRunMs: policy.maxRunMs,
      maxLogBytes: policy.maxLogBytes,
      staleLockMs: policy.staleLockMs
    }
  };
}

function validateConfig(config) {
  if (!config || config.schemaVersion !== 1) throw new Error("schemaVersion must be 1");
  if (!config.providers || !PROVIDERS.has(config.providers.primary)) {
    throw new Error("providers.primary must be claude or codex");
  }
  if (config.providers.fallback && !PROVIDERS.has(config.providers.fallback)) {
    throw new Error("providers.fallback must be claude or codex");
  }
  if (!config.loops || Object.keys(config.loops).length === 0) throw new Error("loops must define at least one named loop");
  for (const [name, loop] of Object.entries(config.loops)) validateLoop(name, loop);
  if (config.defaultLoop && !config.loops[config.defaultLoop]) throw new Error("defaultLoop must name a configured loop");
}

function validateLoop(name, loop) {
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(name)) throw new Error(`Invalid loop name '${name}'`);
  if (typeof loop.task !== "string" || !loop.task.trim()) throw new Error(`Loop '${name}' requires a task`);
  if (!Array.isArray(loop.checks) || loop.checks.length === 0) throw new Error(`Loop '${name}' requires checks`);
  for (const check of loop.checks) {
    if (!check.name || !check.command || !Array.isArray(check.args)) throw new Error(`Loop '${name}' has an invalid check`);
  }
  if (!Array.isArray(loop.allowedPaths) || loop.allowedPaths.length === 0) throw new Error(`Loop '${name}' requires allowedPaths`);
  if (loop.checkEnvAllowlist && !Array.isArray(loop.checkEnvAllowlist)) throw new Error(`Loop '${name}' checkEnvAllowlist must be an array`);
  const policy = loop.policy;
  if (!policy || !["report", "fix"].includes(policy.initialLevel)) throw new Error(`Loop '${name}' policy.initialLevel must be report or fix`);
  if (!Number.isFinite(policy.reportOnlyDays) || policy.reportOnlyDays < 0) throw new Error(`Loop '${name}' policy.reportOnlyDays must be non-negative`);
  for (const key of ["maxIterations", "maxRunMs", "maxLogBytes", "staleLockMs"]) {
    if (!Number.isFinite(policy[key]) || policy[key] <= 0) throw new Error(`Loop '${name}' policy.${key} must be positive`);
  }
  if (policy.output !== "patch") throw new Error(`Loop '${name}' MVP only supports policy.output 'patch'`);
}
