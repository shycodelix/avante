import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { chmod, mkdtemp, readdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { loadConfig } from "../src/config.mjs";
import { setControl } from "./helpers.mjs";

const exec = promisify(execFile);
const cli = fileURLToPath(new URL("../bin/agent-loop.mjs", import.meta.url));
const sourceRoot = path.dirname(path.dirname(cli));

test("packed npm artifact installs into a separate consumer project", async () => {
  const packageDirectory = await mkdtemp(path.join(os.tmpdir(), "agent-loop-package-"));
  const consumer = await mkdtemp(path.join(os.tmpdir(), "agent-loop-consumer-"));
  const cache = path.join(packageDirectory, "npm-cache");
  await exec("npm", ["pack", sourceRoot, "--pack-destination", packageDirectory, "--cache", cache, "--silent"], {
    cwd: sourceRoot,
    maxBuffer: 2 * 1024 * 1024
  });
  const tarball = (await readdir(packageDirectory)).find((name) => name.endsWith(".tgz"));
  assert.ok(tarball, "npm pack should produce a tarball");
  await writeFile(path.join(consumer, "package.json"), JSON.stringify({ private: true }), "utf8");
  await exec("npm", ["install", "--ignore-scripts", path.join(packageDirectory, tarball), "--cache", cache], {
    cwd: consumer,
    maxBuffer: 2 * 1024 * 1024
  });
  await exec(process.execPath, [path.join(consumer, "node_modules", "@lucaswangdev", "agent-loop", "bin", "agent-loop.mjs"), "init"], {
    cwd: consumer
  });
  const loaded = await loadConfig(consumer);
  assert.equal(loaded.config.schemaVersion, 1);
  assert.ok(loaded.config.loops["ci-repair"]);
});

test("CLI init detects project checks and creates a reusable config", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "agent-loop-init-"));
  await writeFile(path.join(root, "package.json"), JSON.stringify({
    scripts: { test: "node --test", lint: "node --check index.mjs" }
  }), "utf8");
  await writeFile(path.join(root, "index.mjs"), "export const value = 1;\n", "utf8");

  await runCli(root, ["init"]);
  const loaded = await loadConfig(root);
  assert.equal(loaded.config.defaultLoop, "ci-repair");
  assert.deepEqual(loaded.config.loops["ci-repair"].checks.map((check) => check.name), ["test", "lint"]);
  assert.match(await readFile(path.join(root, ".gitignore"), "utf8"), /^\.agent-loop\/$/m);
});

test("CLI doctor and L1 run work end-to-end with a configured provider process", async () => {
  const root = await createCliProject({ agentMode: "report" });
  await runCli(root, ["doctor", "ci-repair"]);

  await runCli(root, ["run", "ci-repair"]);
  const artifactDirectory = await onlyRunDirectory(root, "ci-repair");
  const state = JSON.parse(await readFile(path.join(artifactDirectory, "run.json"), "utf8"));
  assert.equal(state.loop, "ci-repair");
  assert.equal(state.level, "L1");
  assert.equal(state.status, "reported");
  assert.equal(await readFile(path.join(root, "marker.txt"), "utf8"), "broken\n");
});

test("CLI L2 run repairs a detached worktree, verifies it, and returns only a patch", async () => {
  const root = await createCliProject({ agentMode: "fix", git: true });
  await setControl(root, {
    level: "L2",
    reportOnlySince: "2026-01-01T00:00:00.000Z",
    promotedAt: "2026-01-08T00:00:00.000Z",
    approvedBy: "Integration Test"
  });

  await runCli(root, ["run", "ci-repair"]);
  const artifactDirectory = await onlyRunDirectory(root, "ci-repair");
  const patch = await readFile(path.join(artifactDirectory, "change.patch"), "utf8");
  assert.match(patch, /-broken/);
  assert.match(patch, /\+fixed/);
  assert.equal(await readFile(path.join(root, "marker.txt"), "utf8"), "broken\n");
  const status = await exec("git", ["status", "--porcelain"], { cwd: root });
  assert.equal(status.stdout, "");
});

async function createCliProject({ agentMode, git = false }) {
  const root = await mkdtemp(path.join(os.tmpdir(), "agent-loop-cli-"));
  const fakeAgent = path.join(root, "fake-agent.mjs");
  await writeFile(path.join(root, ".gitignore"), ".agent-loop/\n", "utf8");
  await writeFile(path.join(root, "marker.txt"), "broken\n", "utf8");
  await writeFile(path.join(root, "check.mjs"), `
import { readFile } from "node:fs/promises";
const marker = await readFile(new URL("./marker.txt", import.meta.url), "utf8");
process.exit(marker.trim() === "fixed" ? 0 : 1);
`, "utf8");
  await writeFile(fakeAgent, `#!/usr/bin/env node
import { writeFile } from "node:fs/promises";
import path from "node:path";
if (process.argv.includes("--fixture-fix")) {
  await writeFile(path.join(process.cwd(), "marker.txt"), "fixed\\n", "utf8");
}
console.log(JSON.stringify({
  session_id: "fixture-session",
  structured_output: {
    status: process.argv.includes("--fixture-fix") ? "completed" : "needs_action",
    summary: "fixture agent completed",
    evidence: ["marker check"],
    nextStep: "verify"
  }
}));
`, "utf8");
  await chmod(fakeAgent, 0o755);
  const config = {
    schemaVersion: 1,
    defaultLoop: "ci-repair",
    providers: {
      primary: "claude",
      fallback: null,
      claude: {
        command: process.execPath,
        args: [fakeAgent, agentMode === "fix" ? "--fixture-fix" : "--fixture-report"],
        maxBudgetUsd: 1
      }
    },
    loops: {
      "ci-repair": {
        task: "Repair marker.txt.",
        checks: [{ name: "marker", command: process.execPath, args: ["check.mjs"], timeoutMs: 5000 }],
        allowedPaths: ["marker.txt"],
        checkEnvAllowlist: [],
        policy: {
          initialLevel: "report",
          reportOnlyDays: 7,
          maxIterations: 3,
          maxRunMs: 30000,
          maxLogBytes: 16384,
          staleLockMs: 60000,
          output: "patch"
        }
      }
    }
  };
  await writeFile(path.join(root, "agent-loop.config.mjs"), `export default ${JSON.stringify(config, null, 2)};\n`, "utf8");

  if (git) {
    await exec("git", ["init", "-q"], { cwd: root });
    await exec("git", ["config", "user.name", "Loop Test"], { cwd: root });
    await exec("git", ["config", "user.email", "loop@example.test"], { cwd: root });
    await exec("git", ["add", "."], { cwd: root });
    await exec("git", ["commit", "-qm", "fixture"], { cwd: root });
  }
  return root;
}

async function runCli(root, args) {
  return exec(process.execPath, [cli, ...args], {
    cwd: root,
    env: process.env,
    maxBuffer: 2 * 1024 * 1024
  });
}

async function onlyRunDirectory(root, loopName) {
  const runs = path.join(root, ".agent-loop", "runs", loopName);
  const entries = await readdir(runs, { withFileTypes: true });
  const directories = entries.filter((entry) => entry.isDirectory());
  assert.equal(directories.length, 1);
  return path.join(runs, directories[0].name);
}
