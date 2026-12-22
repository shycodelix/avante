import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { toMarkdown } from "../src/report.js";
import { runCheck, runManifest } from "../src/runner.js";
import type { Manifest } from "../src/types.js";

const base: Manifest = { version: 1, task: "test", allowedCommands: ["node"], checks: [] };

test("records a passing command", async () => {
  const result = await runCheck({ id: "pass", command: "node", args: ["-e", "console.log('ok')"] }, base, process.cwd());
  assert.equal(result.status, "passed");
  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /ok/);
});

test("records a failing command and its exit code", async () => {
  const result = await runCheck({ id: "fail", command: "node", args: ["-e", "console.error('broken'); process.exit(7)"] }, base, process.cwd());
  assert.equal(result.status, "failed");
  assert.equal(result.exitCode, 7);
  assert.match(result.stderr, /broken/);
});

test("times out a command", async () => {
  const result = await runCheck({ id: "timeout", command: "node", args: ["-e", "setTimeout(() => {}, 1000)"], timeoutMs: 20 }, base, process.cwd());
  assert.equal(result.status, "timed_out");
  assert.equal(result.exitCode, null);
});

test("does not run commands outside the allowlist", async () => {
  const result = await runCheck({ id: "blocked", command: "echo", args: ["should-not-run"] }, base, process.cwd());
  assert.equal(result.status, "disallowed");
  assert.match(result.stderr, /not in allowedCommands/);
});

test("allows an empty allowlist as a deny-all manifest", async () => {
  const report = await runManifest({ version: 1, task: "deny all", allowedCommands: [], checks: [{ id: "blocked", command: "node" }] }, process.cwd());
  assert.equal(report.checks[0].status, "disallowed");
});

test("redacts configured secrets and truncates output", async () => {
  const manifest: Manifest = { ...base, redact: ["private-value"], maxOutputChars: 20 };
  const result = await runCheck({ id: "redact", command: "node", args: ["-e", "console.log('private-value api_key=also-secret sk-proj-example123456 12345678901234567890')"] }, manifest, process.cwd());
  assert.equal(result.status, "passed");
  assert.doesNotMatch(result.stdout, /private-value|also-secret|sk-proj-example123456/);
  assert.match(result.stdout, /REDACTED|TRUNCATED/);
});

test("rejects invalid manifests before executing any check", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "agent-proof-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const marker = join(directory, "executed");
  await assert.rejects(
    runManifest({
      version: 1,
      task: "valid until later",
      allowedCommands: ["node"],
      checks: [
        { id: "would-run", command: "node", args: ["-e", `require('node:fs').writeFileSync(${JSON.stringify(marker)}, 'ran')`] },
        { id: "would-run", command: "node" },
      ],
    }, process.cwd()),
    /duplicate check id/,
  );
  await assert.rejects(readFile(marker, "utf8"));
});

test("rejects empty checks and invalid manifest values", async () => {
  const invalidManifests: unknown[] = [
    null,
    [],
    { version: 1, task: "test", allowedCommands: ["node"], checks: [] },
    { version: 1, task: "", allowedCommands: ["node"], checks: [{ id: "check", command: "node" }] },
    { version: 1, task: "test", allowedCommands: ["node", 1], checks: [{ id: "check", command: "node" }] },
    { version: 1, task: "test", allowedCommands: ["node"], maxOutputChars: -1, checks: [{ id: "check", command: "node" }] },
    { version: 1, task: "test", allowedCommands: ["node"], checks: [{ id: "check", command: "node", timeoutMs: Infinity }] },
  ];
  for (const manifest of invalidManifests) await assert.rejects(runManifest(manifest, process.cwd()), /Invalid/);
});

test("redacts custom values from JSON and Markdown metadata and output", async (t) => {
  const secret = "synthetic-private-marker-123";
  const directory = await mkdtemp(join(tmpdir(), "agent-proof-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const cwd = join(directory, secret);
  await mkdir(cwd);
  const report = await runManifest({
    version: 1,
    task: `task-${secret}`,
    allowedCommands: ["node"],
    redact: [secret],
    checks: [
      { id: `pass-${secret}`, command: "node", args: ["-e", `console.log('${secret}')`], cwd },
      { id: `fail-${secret}`, command: "node", args: ["-e", `console.error('${secret}'); process.exit(1)`] },
      { id: `blocked-${secret}`, command: `echo-${secret}`, args: [secret] },
    ],
  }, process.cwd());
  const json = JSON.stringify(report);
  const markdown = toMarkdown(report);
  assert.deepEqual(report.checks.map((check) => check.status), ["passed", "failed", "disallowed"]);
  assert.deepEqual(report.checks.map((check) => check.exitCode), [0, 1, null]);
  assert.doesNotMatch(json, new RegExp(secret));
  assert.doesNotMatch(markdown, new RegExp(secret));
  assert.match(markdown, /\[REDACTED\]/);
});

test("redacts built-in credential patterns from metadata", async () => {
  const report = await runManifest({
    version: 1,
    task: "task token=metadata-secret",
    allowedCommands: [],
    checks: [{ id: "api_key=metadata-secret", command: "node", args: ["secret=metadata-secret"], cwd: "token=metadata-secret" }],
  }, process.cwd());
  const json = JSON.stringify(report);
  assert.doesNotMatch(json, /metadata-secret/);
  assert.match(json, /\[REDACTED\]/);
});

test("CLI exits 2 for an invalid manifest", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "agent-proof-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const manifestPath = join(directory, "invalid.json");
  await writeFile(manifestPath, JSON.stringify({ version: 1, task: "invalid", allowedCommands: ["node"], checks: [] }));
  const result = (() => {
    try {
      execFileSync(process.execPath, ["dist/src/cli.js", "run", manifestPath], { cwd: process.cwd(), encoding: "utf8", stdio: "pipe" });
      return { status: 0, stderr: "" };
    } catch (error: unknown) {
      const failure = error as { status: number | null; stderr: string };
      return { status: failure.status, stderr: failure.stderr };
    }
  })();
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Invalid manifest/);
});
