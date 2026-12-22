export const RESULT_SCHEMA = {
  type: "object",
  properties: {
    status: { type: "string", enum: ["completed", "blocked", "needs_action"] },
    summary: { type: "string" },
    evidence: { type: "array", items: { type: "string" } },
    nextStep: { type: "string" }
  },
  required: ["status", "summary", "evidence", "nextStep"],
  additionalProperties: false
};

export function parseStructuredMessage(value) {
  if (typeof value === "object" && value !== null) return value;
  if (typeof value !== "string") return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function classifyFailure(result) {
  if (result.exitCode === 0 && !result.timedOut && !result.error) return null;
  const message = `${result.error ?? ""}\n${result.stderr}\n${result.stdout}`.toLowerCase();
  if (result.timedOut || /timed? out|timeout/.test(message)) return "timeout";
  if (/rate.?limit|\b429\b|overloaded|capacity/.test(message)) return "rate_limit";
  if (/auth|credential|api.?key|unauthorized|forbidden|\b401\b|\b403\b/.test(message)) return "authentication";
  if (/network|econn|enotfound|dns|socket|connection/.test(message)) return "network";
  if (result.error && /enoent|not found/.test(message)) return "cli_missing";
  return "cli_failure";
}
