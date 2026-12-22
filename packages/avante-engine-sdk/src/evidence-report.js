/* ---------------------------------------------------------------------------
   Evidence report for Ava.

   YusefSyed/agent-proof kept whole in `vendor/agent-proof` (see its
   AVANTE-PROVENANCE.md). A reviewer selects the check commands in a manifest;
   Ava runs only allowlisted commands with execFile and no shell, redacts
   secrets, and writes evidence.json plus evidence.md. The part is imported
   through the vendor folder only; no file from it is copied into MIT source.
   --------------------------------------------------------------------------- */

import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { toMarkdown } from "../../../vendor/agent-proof/dist/src/report.js";
import { runCheck, runManifest } from "../../../vendor/agent-proof/dist/src/runner.js";

/**
 * Run one check from a manifest through agent-proof's allowlist, timeout and
 * redaction path. Used by the agent-loop bounded self-check so a disallowed
 * command is refused before it can execute.
 */
export async function runEvidenceCheck(check, manifest, cwd = process.cwd()) {
  return runCheck(check, manifest, cwd);
}

/**
 * Run a reviewer-selected manifest and return the report and Markdown. When
 * `out` is set, also write `evidence.json` and `evidence.md` there under `cwd`.
 */
export async function runEvidenceReport(manifest, { cwd = process.cwd(), out = "" } = {}) {
  const report = await runManifest(manifest, cwd);
  const markdown = toMarkdown(report);
  const files = [];
  if (out) {
    const dir = resolve(cwd, out);
    await mkdir(dir, { recursive: true });
    const jsonPath = resolve(dir, "evidence.json");
    const markdownPath = resolve(dir, "evidence.md");
    await Promise.all([
      writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`),
      writeFile(markdownPath, markdown),
    ]);
    files.push(jsonPath, markdownPath);
  }
  return { ok: report.passed, report, markdown, files };
}
