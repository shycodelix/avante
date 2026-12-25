import { runProcess } from "./process.mjs";

export async function runChecks(root, checks, limits, processRunner = runProcess, envAllowlist = []) {
  const results = [];
  const env = checkEnvironment(envAllowlist);
  for (const check of checks) {
    const result = await processRunner(check.command, check.args, {
      cwd: root,
      timeoutMs: check.timeoutMs,
      maxBytes: limits.maxLogBytes,
      env
    });
    results.push({
      name: check.name,
      command: [check.command, ...check.args],
      passed: result.exitCode === 0 && !result.timedOut && !result.error,
      exitCode: result.exitCode,
      timedOut: result.timedOut,
      durationMs: result.durationMs,
      stdout: result.stdout,
      stderr: result.stderr,
      error: result.error
    });
  }
  return { passed: results.every((result) => result.passed), results };
}

function checkEnvironment(allowlist) {
  const env = { CI: "1" };
  const baseline = ["PATH", "SystemRoot", "WINDIR", "TMPDIR", "TEMP", "TMP", "LANG", "LC_ALL"];
  for (const name of [...baseline, ...allowlist]) {
    if (process.env[name] !== undefined) env[name] = process.env[name];
  }
  return env;
}

export function formatEvidence(evidence) {
  return evidence.results.map((result) => {
    const output = [result.stdout, result.stderr].filter(Boolean).join("\n").trim();
    return [
      `### ${result.name}: ${result.passed ? "PASS" : "FAIL"}`,
      `Command: ${result.command.join(" ")}`,
      `Exit code: ${result.exitCode ?? "none"}${result.timedOut ? " (timed out)" : ""}`,
      output ? `\n\`\`\`text\n${output}\n\`\`\`` : ""
    ].filter(Boolean).join("\n");
  }).join("\n\n");
}
