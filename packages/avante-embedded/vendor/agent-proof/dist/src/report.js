"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toMarkdown = toMarkdown;
const fenceSafe = (text) => text.replaceAll("```", "`\u200b``");
function toMarkdown(report) {
    const lines = ["# Agent Proof evidence report", "", `**Task:** ${report.task}`, `**Generated:** ${report.generatedAt}`, `**Overall result:** ${report.passed ? "PASSED" : "FAILED"}`, ""];
    for (const check of report.checks) {
        lines.push(`## ${check.id}: ${check.status.toUpperCase()}`, "", `- Command: \`${[check.command, ...check.args].join(" ")}\``, `- Exit code: ${check.exitCode ?? "n/a"}`, `- Duration: ${check.durationMs} ms`, `- Working directory: \`${check.cwd}\``, "", "### stdout", "", "```text", fenceSafe(check.stdout || "(empty)"), "```", "", "### stderr", "", "```text", fenceSafe(check.stderr || "(empty)"), "```", "");
    }
    return lines.join("\n");
}
