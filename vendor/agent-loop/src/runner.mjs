import { createHash, randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { invokeAgent } from "./agents/index.mjs";
import { inspectRepository, createIsolatedWorktree } from "./git.mjs";
import { buildPrompt } from "./prompt.mjs";
import { renderReport } from "./report.mjs";
import { acquireLock, createRunDirectory, ensureControl, writeRunArtifacts } from "./storage.mjs";
import { runChecks } from "./verifier.mjs";

function hash(value) {
  return createHash("sha256").update(value).digest("hex");
}

function runId(now) {
  return `${now.toISOString().replaceAll(":", "-").replaceAll(".", "-")}-${randomUUID().slice(0, 8)}`;
}

export async function runLoop(options) {
  const now = options.now ?? new Date();
  const clock = options.clock ?? (() => Date.now());
  const startedClock = clock();
  const loopName = options.loopName ?? "default";
  const control = await ensureControl(options.root, loopName, options.config, now);
  const releaseLock = await acquireLock(options.root, loopName, options.config.limits.staleLockMs);
  const id = runId(now);
  const artifactDirectory = await createRunDirectory(options.root, loopName, id);
  const repository = await inspectRepository(options.root, options.config.limits, options.processRunner);
  let worktree = null;
  let patch = null;
  const state = {
    runId: id,
    loop: loopName,
    level: control.level,
    status: "blocked",
    startedAt: now.toISOString(),
    finishedAt: null,
    agent: null,
    initialEvidence: null,
    iterations: [],
    note: null
  };

  try {
    if (control.level === "L2" && (!repository.isGitRepository || !repository.clean)) {
      state.status = "blocked";
      state.note = !repository.isGitRepository
        ? "L2 requires a Git repository."
        : `L2 requires a clean checkout. Current status:\n\n${repository.status}`;
      return await finish();
    }

    const executionRoot = control.level === "L2"
      ? (worktree = await createIsolatedWorktree(options.root, options.config.limits, options.processRunner)).path
      : options.root;
    state.initialEvidence = await runChecks(executionRoot, options.config.checks, options.config.limits, options.processRunner, options.config.checkEnvAllowlist);
    if (state.initialEvidence.passed) {
      state.status = "healthy";
      return await finish();
    }

    const history = [];
    let unchangedRounds = 0;
    let lastDiffHash = null;
    const preferred = options.agentOverride ?? options.config.agents.primary;

    for (let iteration = 1; iteration <= options.config.limits.maxIterations; iteration++) {
      const elapsed = clock() - startedClock;
      if (elapsed >= options.config.limits.maxRunMs) {
        state.status = "budget_exceeded";
        state.note = "The run reached its wall-clock budget before another agent turn.";
        break;
      }

      const currentEvidence = iteration === 1 ? state.initialEvidence : state.iterations.at(-1).evidence;
      const prompt = buildPrompt({
        level: control.level,
        iteration,
        evidence: currentEvidence,
        history,
        allowedPaths: options.config.allowedPaths,
        task: options.config.task
      });
      await writeFile(path.join(artifactDirectory, `prompt-${iteration}.md`), prompt, "utf8");
      const invocation = await invokeAgent({
        preferred,
        request: {
          prompt,
          cwd: executionRoot,
          mode: control.level === "L1" ? "read-only" : "workspace-write",
          timeoutMs: Math.max(1, options.config.limits.maxRunMs - elapsed),
          maxLogBytes: options.config.limits.maxLogBytes,
          artifactDirectory,
          isGitRepository: repository.isGitRepository
        },
        config: options.config,
        processRunner: options.processRunner,
        adapterOverrides: options.adapterOverrides
      });
      await persistInvocationLogs(artifactDirectory, iteration, invocation.attempts);
      state.agent = invocation.agent;

      if (!invocation.result?.ok) {
        state.status = "infra_failed";
        state.note = `Agent infrastructure failed: ${invocation.result?.failureKind ?? "unknown"}.`;
        state.iterations.push({ iteration, agent: invocation.agent, message: state.note, evidence: null, attempts: summarizeAttempts(invocation.attempts) });
        break;
      }

      if (control.level === "L1") {
        state.iterations.push({ iteration, agent: invocation.agent, message: invocation.result.message, evidence: null, attempts: summarizeAttempts(invocation.attempts) });
        state.status = "reported";
        break;
      }

      patch = await worktree.diff();
      const changedFiles = await worktree.changedFiles();
      const disallowed = changedFiles.filter((file) => !isAllowed(file, options.config.allowedPaths));
      if (disallowed.length > 0) {
        state.status = "blocked";
        state.note = `Agent changed paths outside the allowlist: ${disallowed.join(", ")}`;
        state.iterations.push({
          iteration,
          agent: invocation.agent,
          message: invocation.result.message,
          evidence: null,
          changedFiles,
          attempts: summarizeAttempts(invocation.attempts)
        });
        break;
      }
      const evidence = await runChecks(executionRoot, options.config.checks, options.config.limits, options.processRunner, options.config.checkEnvAllowlist);
      const diffHash = hash(patch);
      unchangedRounds = diffHash === lastDiffHash ? unchangedRounds + 1 : 0;
      lastDiffHash = diffHash;
      const iterationState = {
        iteration,
        agent: invocation.agent,
        message: invocation.result.message,
        evidence,
        changedFiles,
        diffHash,
        attempts: summarizeAttempts(invocation.attempts)
      };
      state.iterations.push(iterationState);
      history.push({ iteration, passed: evidence.passed, diffHash });

      if (evidence.passed) {
        state.status = "fixed";
        break;
      }
      if (unchangedRounds >= 1) {
        state.status = "exhausted";
        state.note = "Two consecutive agent turns produced the same diff.";
        break;
      }
      if (iteration === options.config.limits.maxIterations) {
        state.status = "exhausted";
        state.note = "The run reached its maximum iteration count.";
      }
    }
    return await finish();
  } catch (error) {
    state.status = "blocked";
    state.note = error instanceof Error ? error.message : String(error);
    return await finish();
  } finally {
    if (worktree) await worktree.cleanup();
    await releaseLock();
  }

  async function finish() {
    state.finishedAt = new Date().toISOString();
    const report = renderReport(state);
    await writeRunArtifacts(artifactDirectory, state, report, patch);
    return { state, artifactDirectory };
  }
}

function isAllowed(file, allowedPaths = ["."]) {
  const normalized = file.replaceAll("\\", "/").replace(/^\.\//, "");
  if (normalized.startsWith("../") || normalized.includes("/../")) return false;
  return allowedPaths.some((allowed) => {
    const prefix = allowed.replaceAll("\\", "/").replace(/^\.\//, "").replace(/\/$/, "");
    return prefix === "." || prefix === "" || normalized === prefix || normalized.startsWith(`${prefix}/`);
  });
}

function summarizeAttempts(attempts) {
  return attempts.map(({ agent, result }) => ({
    agent,
    ok: result.ok,
    failureKind: result.failureKind ?? null,
    sessionId: result.sessionId ?? null,
    usage: result.usage ?? null
  }));
}

async function persistInvocationLogs(directory, iteration, attempts) {
  for (const { agent, result } of attempts) {
    const prefix = path.join(directory, `agent-${iteration}-${agent}`);
    if (result.raw?.stdout) await writeFile(`${prefix}.stdout.log`, result.raw.stdout, "utf8");
    if (result.raw?.stderr) await writeFile(`${prefix}.stderr.log`, result.raw.stderr, "utf8");
    if (result.events) await writeFile(`${prefix}.events.json`, `${JSON.stringify(result.events, null, 2)}\n`, "utf8");
  }
}
