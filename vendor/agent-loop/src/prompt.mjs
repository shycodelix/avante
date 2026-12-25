import { formatEvidence } from "./verifier.mjs";

export function buildPrompt({ level, iteration, evidence, history, allowedPaths, task }) {
  const prior = history.length === 0
    ? "No previous repair attempts."
    : history.map((item) => `Round ${item.iteration}: checks ${item.passed ? "passed" : "failed"}; diff hash ${item.diffHash}.`).join("\n");
  const action = level === "L1"
    ? "Analyze the evidence only. Do not edit files, run mutating commands, or claim that a fix was applied."
    : "Make the smallest relevant code change. Do not commit, push, create a PR, or change unrelated files. The outer loop will run authoritative checks after you finish.";

  return `You are one worker turn inside a bounded software-maintenance loop.\n\n` +
    `Mode: ${level}\nIteration: ${iteration}\n\n` +
    `Goal: ${task}\n\n` +
    `Follow AGENTS.md and LOOP.md. ${action}\n\n` +
    `Allowed modification paths: ${allowedPaths.join(", ")}. Changes elsewhere will be rejected before checks run.\n\n` +
    `The only success criterion is that every configured external check passes. Your own statement of completion is not authoritative.\n\n` +
    `## Current evidence\n\n${formatEvidence(evidence)}\n\n` +
    `## Previous attempts\n\n${prior}\n\n` +
    `Return a concise summary, evidence-based diagnosis, and next step.`;
}
