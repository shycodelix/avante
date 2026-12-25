import { formatEvidence } from "./verifier.mjs";

export function renderReport(state) {
  const lines = [
    `# Agent loop run ${state.runId}`,
    "",
    `- Loop: ${state.loop}`,
    `- Level: ${state.level}`,
    `- Status: ${state.status}`,
    `- Started: ${state.startedAt}`,
    `- Finished: ${state.finishedAt}`,
    `- Agent: ${state.agent ?? "not invoked"}`,
    `- Iterations: ${state.iterations.length}`,
    "",
    "## Initial verification",
    "",
    state.initialEvidence ? formatEvidence(state.initialEvidence) : "Not run."
  ];

  for (const iteration of state.iterations) {
    lines.push(
      "",
      `## Iteration ${iteration.iteration}`,
      "",
      `Agent: ${iteration.agent}`,
      "",
      "### Agent response",
      "",
      "```json",
      JSON.stringify(iteration.message, null, 2),
      "```",
      "",
      "### Verification",
      "",
      iteration.evidence ? formatEvidence(iteration.evidence) : "Not run."
    );
  }

  if (state.note) lines.push("", "## Note", "", state.note);
  return lines.join("\n");
}
