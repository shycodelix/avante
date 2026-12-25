/* ---------------------------------------------------------------------------
   test-ava-evidence — Ava runs a reviewer-selected check manifest through the
   whole agent-proof part and writes a redacted JSON + Markdown evidence report.

   Invariants:
   1. Only commands named in allowedCommands run; a disallowed command is
      recorded as disallowed and never executes.
   2. A passing manifest writes evidence.json and evidence.md and claims done
      only because the check ran.
   3. Secrets named in redact never reach output or the report.
   4. A failing manifest fails the task and writes the evidence anyway.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { runEvidenceReport } from "../packages/avante-engine-sdk/src/evidence-report.js";
import { runEvidenceTask, evidenceTaskLines } from "./bot-task.mjs";

const sha = (text) => text.replace(/\s+/g, " ").trim();

test("Ava runs an allowlisted check manifest and writes a redacted evidence report", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-evidence-"));
  const manifest = {
    version: 1,
    task: "check the evidence report",
    allowedCommands: ["node"],
    redact: ["top-secret-value"],
    checks: [
      {
        id: "prints",
        command: "node",
        args: ["-e", "console.log('check ok top-secret-value'); console.error('warn top-secret-value')"],
      },
    ],
  };
  const result = await runEvidenceReport(manifest, { cwd: root, out: "evidence" });
  assert.equal(result.ok, true, "all allowlisted checks passed");
  assert.equal(result.report.passed, true);
  assert.equal(result.report.checks.length, 1);
  assert.equal(result.report.checks[0].status, "passed");
  assert.ok(existsSync(join(root, "evidence", "evidence.json")));
  assert.ok(existsSync(join(root, "evidence", "evidence.md")));
  const json = readFileSync(join(root, "evidence", "evidence.json"), "utf8");
  const markdown = readFileSync(join(root, "evidence", "evidence.md"), "utf8");
  assert.ok(!json.includes("top-secret-value"), "the JSON report redacts the secret");
  assert.ok(!markdown.includes("top-secret-value"), "the Markdown report redacts the secret");
  assert.match(json, /\[REDACTED\]/);
  assert.match(markdown, /prints: PASSED/);
  assert.match(markdown, /check ok/);

  const task = await runEvidenceTask(manifest, { cwd: root, out: "evidence-task" });
  const lines = evidenceTaskLines(task).join("\n");
  assert.equal(task.ok, true);
  assert.match(lines, /evidence report: passed/);
  assert.match(lines, /1 check ran: prints/);
  assert.match(lines, /evidence\.json \+ evidence\.md written/);
  assert.ok(existsSync(join(root, "evidence-task", "evidence.md")));
});

test("a disallowed command is recorded as disallowed and never runs", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-evidence-deny-"));
  const manifest = {
    version: 1,
    task: "refuse a shell command",
    allowedCommands: ["node"],
    checks: [
      {
        id: "would-write",
        command: "sh",
        args: ["-c", `touch ${JSON.stringify(join(root, "ran.txt"))}`],
      },
    ],
  };
  const result = await runEvidenceReport(manifest, { cwd: root, out: "evidence" });
  assert.equal(result.ok, false);
  assert.equal(result.report.checks[0].status, "disallowed");
  assert.match(result.report.checks[0].stderr, /not in allowedCommands/);
  assert.equal(existsSync(join(root, "ran.txt")), false, "the disallowed command did not run");
  assert.ok(!result.markdown.includes("PASSED"));
});

test("a failing check fails the task but still writes the evidence report", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-evidence-fail-"));
  const manifest = {
    version: 1,
    task: "a check that fails",
    allowedCommands: ["node"],
    checks: [
      { id: "fails", command: "node", args: ["-e", "console.error('assertion failed'); process.exit(3)"] },
    ],
  };
  const task = await runEvidenceTask(manifest, { cwd: root, out: "evidence" });
  assert.equal(task.ok, false);
  assert.equal(task.report.checks[0].status, "failed");
  assert.equal(task.report.checks[0].exitCode, 3);
  assert.match(task.markdown, /Overall result:\*\* FAILED/);
  assert.equal(task.claim.ok, true, "a failed task makes no done claim");
  assert.equal(task.claim.line, "");
  const lines = evidenceTaskLines(task).join("\n");
  assert.match(lines, /evidence report: failed/);
  assert.match(lines, /assertion failed/);
  assert.ok(existsSync(join(root, "evidence", "evidence.json")));
});

test("an invalid manifest is refused before any check runs", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-evidence-bad-"));
  const marker = join(root, "ran.txt");
  const bad = {
    version: 1,
    task: "bad manifest",
    allowedCommands: ["node"],
    checks: [
      { id: "a", command: "node", args: ["-e", `require("node:fs").writeFileSync(${JSON.stringify(marker)}, "x")`] },
      { id: "a", command: "node", args: ["-e", "process.exit(0)"] },
    ],
  };
  await assert.rejects(() => runEvidenceReport(bad, { cwd: root, out: "evidence" }), /duplicate check id/);
  assert.equal(existsSync(marker), false, "validation happened before the first check ran");
  writeFileSync(join(root, "note.txt"), "not a check");
  const lines = sha(evidenceTaskLines({ ok: false, report: { checks: [] }, claim: { ok: true, line: "" } }).join(" "));
  assert.match(lines, /evidence report: failed/);
});
