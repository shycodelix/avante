"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runCheck = runCheck;
exports.runManifest = runManifest;
const node_child_process_1 = require("node:child_process");
const node_util_1 = require("node:util");
const execFileAsync = (0, node_util_1.promisify)(node_child_process_1.execFile);
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_OUTPUT_CHARS = 12_000;
const BUILT_IN_REDACTIONS = [
    /(?:api[_-]?key|token|password|secret)\s*[=:]\s*[^\s"']+/gi,
    /(?:sk(?:-proj)?|gh[pousr])[-_][A-Za-z0-9_-]{8,}/g,
];
function redact(value, custom) {
    let result = value;
    for (const pattern of BUILT_IN_REDACTIONS)
        result = result.replace(pattern, "[REDACTED]");
    for (const secret of custom.filter(Boolean))
        result = result.replaceAll(secret, "[REDACTED]");
    return result;
}
function truncate(value, maxChars) {
    return value.length <= maxChars ? value : `${value.slice(0, maxChars)}\n[TRUNCATED ${value.length - maxChars} characters]`;
}
function safeOutput(value, manifest) {
    const output = typeof value === "string" ? value : "";
    return truncate(redact(output, manifest.redact ?? []), manifest.maxOutputChars ?? DEFAULT_MAX_OUTPUT_CHARS);
}
function redactedText(value, manifest) {
    return redact(value, manifest.redact ?? []);
}
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}
function isStringArray(value) {
    return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}
function validate(manifest) {
    if (!isRecord(manifest) || manifest.version !== 1 || !isNonEmptyString(manifest.task) || !isStringArray(manifest.allowedCommands) || manifest.allowedCommands.some((command) => !isNonEmptyString(command)) || !Array.isArray(manifest.checks) || manifest.checks.length === 0) {
        throw new Error("Invalid manifest: version 1, a nonempty task, allowedCommands strings, and at least one check are required.");
    }
    if (manifest.redact !== undefined && !isStringArray(manifest.redact)) {
        throw new Error("Invalid manifest: redact must be an array of strings.");
    }
    if (manifest.maxOutputChars !== undefined && (typeof manifest.maxOutputChars !== "number" || !Number.isInteger(manifest.maxOutputChars) || !Number.isFinite(manifest.maxOutputChars) || manifest.maxOutputChars < 0)) {
        throw new Error("Invalid manifest: maxOutputChars must be a nonnegative integer.");
    }
    const ids = new Set();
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
async function runCheck(check, manifest, baseCwd) {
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
    }
    catch (error) {
        const failure = error;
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
async function runManifest(manifest, baseCwd) {
    validate(manifest);
    const checks = [];
    for (const check of manifest.checks)
        checks.push(await runCheck(check, manifest, baseCwd));
    return { schemaVersion: 1, task: redactedText(manifest.task, manifest), generatedAt: new Date().toISOString(), passed: checks.every((check) => check.status === "passed"), checks };
}
