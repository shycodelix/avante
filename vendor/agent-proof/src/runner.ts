import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Check, CheckResult, EvidenceReport, Manifest } from "./types.js";

const execFileAsync = promisify(execFile);
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_OUTPUT_CHARS = 12_000;
const BUILT_IN_REDACTIONS = [
  /(?:api[_-]?key|token|password|secret)\s*[=:]\s*[^\s"']+/gi,
  /(?:sk(?:-proj)?|gh[pousr])[-_][A-Za-z0-9_-]{8,}/g,
];

function redact(value: string, custom: string[]): string {
  let result = value;
  for (const pattern of BUILT_IN_REDACTIONS) result = result.replace(pattern, "[REDACTED]");
  for (const secret of custom.filter(Boolean)) result = result.replaceAll(secret, "[REDACTED]");
  return result;
}

function truncate(value: string, maxChars: number): string {
  return value.length <= maxChars ? value : `${value.slice(0, maxChars)}\n[TRUNCATED ${value.length - maxChars} characters]`;
}

function safeOutput(value: unknown, manifest: Manifest): string {
  const output = typeof value === "string" ? value : "";
  return truncate(redact(output, manifest.redact ?? []), manifest.maxOutputChars ?? DEFAULT_MAX_OUTPUT_CHARS);
}

function redactedText(value: string, manifest: Manifest): string {
  return redact(value, manifest.redact ?? []);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}

function validate(manifest: unknown): asserts manifest is Manifest {
  if (!isRecord(manifest) || manifest.version !== 1 || !isNonEmptyString(manifest.task) || !isStringArray(manifest.allowedCommands) || manifest.allowedCommands.some((command) => !isNonEmptyString(command)) || !Array.isArray(manifest.checks) || manifest.checks.length === 0) {
    throw new Error("Invalid manifest: version 1, a nonempty task, allowedCommands strings, and at least one check are required.");
  }
  if (manifest.redact !== undefined && !isStringArray(manifest.redact)) {
    throw new Error("Invalid manifest: redact must be an array of strings.");
  }
  if (manifest.maxOutputChars !== undefined && (typeof manifest.maxOutputChars !== "number" || !Number.isInteger(manifest.maxOutputChars) || !Number.isFinite(manifest.maxOutputChars) || manifest.maxOutputChars < 0)) {
    throw new Error("Invalid manifest: maxOutputChars must be a nonnegative integer.");
  }

  const ids = new Set<string>();
  for (const check of manifest.checks) {
    if (!isRecord(check) || !isNonEmptyString(check.id) || !isNonEmptyString(check.command) || (check.args !== undefined && !isStringArray(check.args)) || (check.cwd !== undefined && typeof check.cwd !== "string") || (check.timeoutMs !== undefined && (typeof check.timeoutMs !== "number" || !Number.isInteger(check.timeoutMs) || !Number.isFinite(check.timeoutMs) || check.timeoutMs <= 0))) {
      throw new Error("Invalid check: id and command must be nonempty strings; args, cwd, and timeoutMs must have valid types.");
    }
    if (ids.has(check.id)) {
      throw new Error(`Invalid manifest: duplicate check id '${check.id}'.`);
    }
    ids.add(check.id);
  }
}

export async function runCheck(check: Check, manifest: Manifest, baseCwd: string): Promise<CheckResult> {
  const started = performance.now();
  const args = check.args ?? [];
  const cwd = check.cwd ?? baseCwd;
  const resultBase = {
    id: redactedText(check.id, manifest),
    command: redactedText(check.command, manifest),
    args: args.map((arg) => redactedText(arg, manifest)),
    cwd: redactedText(cwd, manifest),
  };
  if (!manifest.allowedCommands.includes(check.command)) {
    return { ...resultBase, status: "disallowed", exitCode: null, durationMs: Math.round(performance.now() - started), stdout: "", stderr: redactedText(`Command '${check.command}' is not in allowedCommands.`, manifest) };
  }
  try {
    const output = await execFileAsync(check.command, args, {
      cwd,
      timeout: check.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      maxBuffer: 1024 * 1024,
      windowsHide: true,
      shell: false,
    });
    return { ...resultBase, status: "passed", exitCode: 0, durationMs: Math.round(performance.now() - started), stdout: safeOutput(output.stdout, manifest), stderr: safeOutput(output.stderr, manifest) };
  } catch (error: unknown) {
    const failure = error as NodeJS.ErrnoException & { code?: number | string; killed?: boolean; stdout?: string; stderr?: string };
    const timedOut = failure.killed === true;
    return {
      ...resultBase,
      status: timedOut ? "timed_out" : "failed",
      exitCode: typeof failure.code === "number" ? failure.code : null,
      durationMs: Math.round(performance.now() - started),
      stdout: safeOutput(failure.stdout, manifest),
      stderr: safeOutput(failure.stderr || failure.message, manifest),
    };
  }
}

export async function runManifest(manifest: unknown, baseCwd: string): Promise<EvidenceReport> {
  validate(manifest);
  const checks = [];
  for (const check of manifest.checks) checks.push(await runCheck(check, manifest, baseCwd));
  return { schemaVersion: 1, task: redactedText(manifest.task, manifest), generatedAt: new Date().toISOString(), passed: checks.every((check) => check.status === "passed"), checks };
}
