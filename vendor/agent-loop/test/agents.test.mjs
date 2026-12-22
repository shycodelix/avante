import assert from "node:assert/strict";
import test from "node:test";
import { invokeAgent } from "../src/agents/index.mjs";
import { runClaude } from "../src/agents/claude.mjs";
import { runCodex } from "../src/agents/codex.mjs";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { testConfig } from "./helpers.mjs";

const request = { prompt: "diagnose", cwd: "/tmp", mode: "read-only", artifactDirectory: "/tmp", timeoutMs: 1_000 };

test("fallback is used only after an infrastructure failure", async () => {
  const calls = [];
  const result = await invokeAgent({
    preferred: "claude",
    request,
    config: testConfig(),
    adapterOverrides: {
      claude: async () => {
        calls.push("claude");
        return { ok: false, infrastructureFailure: true, failureKind: "rate_limit" };
      },
      codex: async () => {
        calls.push("codex");
        return { ok: true, infrastructureFailure: false, message: { summary: "ok" } };
      }
    }
  });
  assert.deepEqual(calls, ["claude", "codex"]);
  assert.equal(result.agent, "codex");
  assert.equal(result.result.ok, true);
});

test("a non-infrastructure agent outcome does not switch providers", async () => {
  const calls = [];
  const result = await invokeAgent({
    preferred: "claude",
    request,
    config: testConfig(),
    adapterOverrides: {
      claude: async () => {
        calls.push("claude");
        return { ok: false, infrastructureFailure: false, failureKind: "blocked" };
      },
      codex: async () => {
        calls.push("codex");
        return { ok: true };
      }
    }
  });
  assert.deepEqual(calls, ["claude"]);
  assert.equal(result.result.ok, false);
});

test("Claude adapter requests plan mode for L1 and parses structured output", async () => {
  let captured;
  const result = await runClaude(
    { ...request, maxLogBytes: 4_096 },
    { command: "claude", maxBudgetUsd: 2 },
    async (command, args, options) => {
      captured = { command, args, options };
      return {
        exitCode: 0,
        timedOut: false,
        error: null,
        stdout: JSON.stringify({ session_id: "session-1", structured_output: { status: "needs_action", summary: "diagnosis" } }),
        stderr: ""
      };
    }
  );
  assert.equal(captured.command, "claude");
  assert.equal(captured.args[captured.args.indexOf("--permission-mode") + 1], "plan");
  assert.equal(captured.args[captured.args.indexOf("--max-budget-usd") + 1], "2");
  assert.equal(result.sessionId, "session-1");
  assert.equal(result.message.summary, "diagnosis");
});

test("Codex adapter requests an explicit read-only sandbox and parses JSONL", async () => {
  const artifactDirectory = await mkdtemp(path.join(os.tmpdir(), "loop-agent-"));
  let captured;
  const result = await runCodex(
    { ...request, artifactDirectory, isGitRepository: false, maxLogBytes: 4_096 },
    { command: "codex" },
    async (command, args, options) => {
      captured = { command, args, options };
      return {
        exitCode: 0,
        timedOut: false,
        error: null,
        stdout: [
          JSON.stringify({ type: "thread.started", thread_id: "thread-1" }),
          JSON.stringify({ type: "item.completed", item: { type: "agent_message", text: JSON.stringify({ status: "needs_action", summary: "diagnosis" }) } }),
          JSON.stringify({ type: "turn.completed", usage: { input_tokens: 10, output_tokens: 5 } })
        ].join("\n"),
        stderr: ""
      };
    }
  );
  assert.equal(captured.command, "codex");
  assert.equal(captured.args[captured.args.indexOf("--sandbox") + 1], "read-only");
  assert.ok(captured.args.includes("--skip-git-repo-check"));
  assert.equal(result.sessionId, "thread-1");
  assert.equal(result.message.summary, "diagnosis");
  assert.equal(result.usage.output_tokens, 5);
});
