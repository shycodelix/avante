import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const exec = promisify(execFile);

export async function makeProject({ git = false, passing = false } = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), "loop-test-"));
  await writeFile(path.join(root, ".gitignore"), ".agent-loop/\n", "utf8");
  await writeFile(path.join(root, "marker.txt"), passing ? "fixed\n" : "broken\n", "utf8");
  await writeFile(path.join(root, "check.mjs"), `
import { readFile } from "node:fs/promises";
const value = await readFile(new URL("./marker.txt", import.meta.url), "utf8");
process.exit(value.trim() === "fixed" ? 0 : 1);
`, "utf8");
  await writeFile(path.join(root, "AGENTS.md"), "Run the configured check.\n", "utf8");
  await writeFile(path.join(root, "LOOP.md"), "L1 reports; L2 uses a worktree.\n", "utf8");

  if (git) {
    await exec("git", ["init", "-q"], { cwd: root });
    await exec("git", ["config", "user.name", "Loop Test"], { cwd: root });
    await exec("git", ["config", "user.email", "loop@example.test"], { cwd: root });
    await exec("git", ["add", "."], { cwd: root });
    await exec("git", ["commit", "-qm", "fixture"], { cwd: root });
  }
  return root;
}

export function testConfig(overrides = {}) {
  return {
    agents: {
      primary: "claude",
      fallback: "codex",
      claude: { command: "claude", maxBudgetUsd: 1 },
      codex: { command: "codex" }
    },
    checks: [{ name: "fixture", command: process.execPath, args: ["check.mjs"], timeoutMs: 5_000 }],
    task: "Repair the marker.",
    limits: { maxIterations: 3, maxRunMs: 30_000, maxLogBytes: 16_384, staleLockMs: 60_000 },
    allowedPaths: ["."],
    checkEnvAllowlist: [],
    reportOnlyDays: 7,
    initialLevel: "L1",
    output: "patch",
    ...overrides
  };
}

export async function setControl(root, control, loopName = "ci-repair") {
  const directory = path.join(root, ".agent-loop", "control");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, `${loopName}.json`), `${JSON.stringify({ loop: loopName, reportOnlyDays: 7, ...control })}\n`, "utf8");
}

export async function readJson(file) {
  return JSON.parse(await readFile(file, "utf8"));
}
