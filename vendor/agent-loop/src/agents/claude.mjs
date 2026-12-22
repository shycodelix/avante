import { runProcess } from "../process.mjs";
import { RESULT_SCHEMA, classifyFailure, parseStructuredMessage } from "./result-schema.mjs";

export async function runClaude(request, config, processRunner = runProcess) {
  const args = [
    ...(config.args ?? []),
    "-p",
    request.prompt,
    "--output-format",
    "json",
    "--json-schema",
    JSON.stringify(RESULT_SCHEMA),
    "--permission-mode",
    request.mode === "read-only" ? "plan" : "acceptEdits",
    "--no-session-persistence",
    "--max-budget-usd",
    String(config.maxBudgetUsd ?? 5)
  ];
  const raw = await processRunner(config.command ?? "claude", args, {
    cwd: request.cwd,
    timeoutMs: request.timeoutMs,
    maxBytes: request.maxLogBytes
  });
  const failureKind = classifyFailure(raw);
  if (failureKind) return { ok: false, infrastructureFailure: true, failureKind, raw };

  const envelope = parseStructuredMessage(raw.stdout);
  const structured = parseStructuredMessage(envelope?.structured_output ?? envelope?.result) ?? envelope;
  return {
    ok: true,
    infrastructureFailure: false,
    sessionId: envelope?.session_id ?? null,
    usage: envelope?.usage ?? null,
    message: structured,
    raw
  };
}
