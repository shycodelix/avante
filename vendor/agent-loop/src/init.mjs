import { access, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export async function initializeProject(root, { force = false } = {}) {
  const configFile = path.join(root, "agent-loop.config.mjs");
  if (!force && await exists(configFile)) throw new Error("agent-loop.config.mjs already exists; use --force to replace it");
  const checks = await detectChecks(root);
  const allowedPaths = await detectAllowedPaths(root);
  await writeFile(configFile, renderConfig(checks, allowedPaths), "utf8");
  await ensureIgnored(root, ".agent-loop/");
  return { configFile, checks, allowedPaths };
}

async function detectChecks(root) {
  const packageFile = path.join(root, "package.json");
  if (await exists(packageFile)) {
    const manifest = JSON.parse(await readFile(packageFile, "utf8"));
    const manager = await detectPackageManager(root);
    const checks = [];
    for (const script of ["test", "lint", "build"]) {
      if (manifest.scripts?.[script]) {
        checks.push({ name: script, command: manager, args: manager === "npm" ? ["run", script] : [script], timeoutMs: 600000 });
      }
    }
    if (checks.length > 0) return checks;
  }
  if (await exists(path.join(root, "pyproject.toml"))) {
    return [{ name: "test", command: "python", args: ["-m", "pytest"], timeoutMs: 600000 }];
  }
  if (await exists(path.join(root, "go.mod"))) {
    return [{ name: "test", command: "go", args: ["test", "./..."], timeoutMs: 600000 }];
  }
  if (await exists(path.join(root, "Cargo.toml"))) {
    return [{ name: "test", command: "cargo", args: ["test"], timeoutMs: 600000 }];
  }
  return [{ name: "diff-check", command: "git", args: ["diff", "--check"], timeoutMs: 120000 }];
}

async function detectPackageManager(root) {
  if (await exists(path.join(root, "pnpm-lock.yaml"))) return "pnpm";
  if (await exists(path.join(root, "yarn.lock"))) return "yarn";
  return "npm";
}

async function detectAllowedPaths(root) {
  const candidates = ["src", "test", "tests", "lib", "app", "packages", "cmd", "internal"];
  const found = [];
  for (const candidate of candidates) {
    if (await exists(path.join(root, candidate))) found.push(candidate);
  }
  return found.length > 0 ? found : ["."];
}

function renderConfig(checks, allowedPaths) {
  return `export default {
  schemaVersion: 1,
  defaultLoop: "ci-repair",
  providers: {
    primary: "claude",
    fallback: "codex",
    claude: { command: "claude", maxBudgetUsd: 5 },
    codex: { command: "codex" }
  },
  loops: {
    "ci-repair": {
      task: "Diagnose failing checks and make the smallest relevant repair.",
      checks: ${JSON.stringify(checks, null, 8).replace(/^/gm, "      ").trimStart()},
      allowedPaths: ${JSON.stringify(allowedPaths)},
      checkEnvAllowlist: [],
      policy: {
        initialLevel: "report",
        reportOnlyDays: 7,
        maxIterations: 3,
        maxRunMs: 1800000,
        maxLogBytes: 65536,
        staleLockMs: 3600000,
        output: "patch"
      }
    }
  }
};
`;
}

async function ensureIgnored(root, entry) {
  const file = path.join(root, ".gitignore");
  let current = "";
  try { current = await readFile(file, "utf8"); } catch (error) { if (error.code !== "ENOENT") throw error; }
  if (current.split(/\r?\n/).includes(entry)) return;
  const prefix = current && !current.endsWith("\n") ? "\n" : "";
  await writeFile(file, `${current}${prefix}${entry}\n`, "utf8");
}

async function exists(file) {
  try { await access(file); return true; } catch { return false; }
}
