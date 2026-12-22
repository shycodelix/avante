/* ---------------------------------------------------------------------------
   Bounded self-check for Ava.

   `lucaswangdev/agent-loop` stays whole in `vendor/agent-loop` (see its
   AVANTE-PROVENANCE.md). This adapter uses its `runChecks` verifier and
   `renderReport` writer with the agent-proof evidence module as the process
   runner, so every command goes through the manifest allowlist, timeout and
   redaction path before agent-loop can call it passed.

   A check that fails gets one fix callback and one retry. A disallowed command
   stops immediately, and a failed check never returns done or a done claim.
   --------------------------------------------------------------------------- */

import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { renderReport } from "../../../vendor/agent-loop/src/report.mjs";
import { runChecks } from "../../../vendor/agent-loop/src/verifier.mjs";
import { claimOf } from "./ai-cli.js";
import { evidenceVerdict, runEvidenceCheck } from "./evidence-report.js";

export const SELF_CHECK_MAX_ATTEMPTS = 2;

function validateManifest(manifest) {
  if (!manifest || manifest.version !== 1 || typeof manifest.task !== "string" || !manifest.task.trim()) {
    throw new Error("self-check: a version 1 manifest with a task is required");
  }
  if (!Array.isArray(manifest.allowedCommands) || !manifest.allowedCommands.every((command) => typeof command === "string" && command.trim())) {
    throw new Error("self-check: allowedCommands must list command names");
  }
  if (!Array.isArray(manifest.checks) || manifest.checks.length === 0) {
    throw new Error("self-check: at least one check is required");
  }
  for (const check of manifest.checks) {
    if (!check || typeof check.id !== "string" || !check.id.trim() || typeof check.command !== "string" || !check.command.trim()) {
      throw new Error("self-check: every check needs an id and a command");
    }
  }
}

/** Run one attempt with the evidence module behind agent-loop's verifier. */
async function runAttempt(manifest, cwd) {
  const checks = manifest.checks.map((check) => ({
    name: check.id,
    command: check.command,
    args: Array.isArray(check.args) ? check.args : [],
    timeoutMs: check.timeoutMs,
  }));
  let next = 0;
  const processRunner = async (command, args, opts) => {
    const source = manifest.checks[next++] || { id: `check-${next}`, command };
    const result = await runEvidenceCheck(
      { ...source, id: source.id, command, args, cwd: opts.cwd, timeoutMs: source.timeoutMs ?? opts.timeoutMs },
      manifest,
      cwd,
    );
    const disallowed = result.status === "disallowed";
    return {
      exitCode: result.exitCode,
      timedOut: result.status === "timed_out",
      error: disallowed ? result.stderr : result.exitCode === null && result.status !== "passed" ? result.stderr : null,
      stdout: result.stdout,
      stderr: result.stderr,
      durationMs: result.durationMs,
    };
  };
  return runChecks(cwd, checks, { maxLogBytes: manifest.maxOutputChars ?? 65536 }, processRunner, []);
}

/** Lines Ava can print after a bounded self-check. */
export function selfCheckLines(result = {}) {
  const lines = [
    result.ok
      ? `self-check: passed on attempt ${result.attempts}/${result.limit}`
      : `self-check: failed after ${result.attempts}/${result.limit} attempt${result.attempts === 1 ? "" : "s"}; not done`,
  ];
  for (const check of result.checks || []) lines.push(`${check.name}: ${check.passed ? "passed" : "failed"}`);
  if (result.disallowed) lines.push("cause: a disallowed command was refused and never ran");
  if (result.claim?.line) lines.push(result.claim.line);
  return lines;
}

/**
 * Run a manifest with at most two attempts. `fix({ attempt, report, cwd })`
 * runs once after a failed first attempt; it is never called for a disallowed
 * command. The returned promise resolves with `done: true` only when the last
 * check passed.
 */
export async function runSelfCheck(manifest, {
  cwd = process.cwd(),
  fix = null,
  maxAttempts = SELF_CHECK_MAX_ATTEMPTS,
  out = "",
} = {}) {
  validateManifest(manifest);
  const requested = Number.isInteger(maxAttempts) ? maxAttempts : SELF_CHECK_MAX_ATTEMPTS;
  const limit = Math.min(SELF_CHECK_MAX_ATTEMPTS, Math.max(1, requested));
  const startedAt = new Date().toISOString();
  const runId = `self-check-${Date.now()}`;
  const attempts = [];
  let initialEvidence = null;
  const iterations = [];
  let note = "";

  for (let attempt = 1; attempt <= limit; attempt += 1) {
    const evidence = await runAttempt(manifest, cwd);
    const disallowed = evidence.results.some((result) => /not in allowedCommands/.test(String(result.error || result.stderr || "")));
    attempts.push({ attempt, passed: evidence.passed, disallowed, evidence });
    if (attempt === 1) initialEvidence = evidence;
    else iterations.push({ iteration: attempt - 1, agent: "ava", message: { attempt, action: "fix", passed: evidence.passed }, evidence });

    if (evidence.passed || disallowed) break;
    if (attempt >= limit) break;
    if (typeof fix !== "function") {
      note = "No fix callback was given, so the failed check stopped without a retry.";
      break;
    }
    try {
      await fix({ attempt, report: evidence, cwd });
    } catch (error) {
      note = `The fix callback failed: ${error?.message || String(error)}`;
      break;
    }
  }

  const last = attempts[attempts.length - 1];
  const passed = Boolean(last?.passed);
  const disallowed = Boolean(last?.disallowed);
  const status = passed ? "passed" : disallowed ? "blocked" : "exhausted";
  const finishedAt = new Date().toISOString();
  const state = {
    runId,
    loop: manifest.task,
    level: "bounded-self-check",
    status,
    startedAt,
    finishedAt,
    agent: "ava",
    initialEvidence,
    iterations,
    note: note || (passed ? "" : disallowed ? "A disallowed command was refused before execution." : "The failed check reached the attempt limit."),
  };
  const markdown = renderReport(state);
  const checks = (last?.evidence.results || []).map((result) => ({ ...result }));
  const ran = checks.filter((check) => check.passed).map((check) => ({ name: check.name, ran: true }));
  const verdict = evidenceVerdict({
    checks: checks.map((check) => ({
      id: check.name,
      status: check.passed ? "passed" : disallowed ? "disallowed" : "failed",
    })),
  });
  const done = passed && verdict.done;
  const claim = claimOf({ says: done ? "done" : "", checks: ran });

  const files = [];
  if (out) {
    const dir = resolve(cwd, out);
    await mkdir(dir, { recursive: true });
    const jsonPath = resolve(dir, "self-check.json");
    const markdownPath = resolve(dir, "self-check.md");
    const saved = {
      schemaVersion: 1,
      task: manifest.task,
      done,
      status,
      verdict,
      attempts: attempts.length,
      limit,
      maxAttempts: limit,
      initialEvidence,
      attemptsDetail: attempts,
    };
    await Promise.all([
      writeFile(jsonPath, `${JSON.stringify(saved, null, 2)}\n`),
      writeFile(markdownPath, markdown),
    ]);
    files.push(jsonPath, markdownPath);
  }

  return {
    ok: done,
    done,
    verdict,
    status,
    disallowed,
    attempts: attempts.length,
    limit,
    maxAttempts: limit,
    checks,
    report: state,
    markdown,
    claim,
    files,
  };
}
