import path from "node:path";
import { writeJsonAtomic } from "../storage.mjs";
import { runProcess } from "../process.mjs";
import { RESULT_SCHEMA, classifyFailure, parseStructuredMessage } from "./result-schema.mjs";

export async function runCodex(request, config, processRunner = runProcess) {
  const schemaFile = path.join(request.artifactDirectory, "agent-result.schema.json");
  await writeJsonAtomic(schemaFile, RESULT_SCHEMA);
  const args = [
    ...(config.args ?? []),
    "exec",
    "--json",
    "--ephemeral",
    "--sandbox",
    request.mode === "read-only" ? "read-only" : "workspace-write",
    "--output-schema",
    schemaFile,
    "-C",
    request.cwd
  ];
  if (request.mode === "read-only" && !request.isGitRepository) {
    args.push("--skip-git-repo-check");
  }
  args.push(request.prompt);

  const raw = await processRunner(config.command ?? "codex", args, {
    cwd: request.cwd,
    timeoutMs: request.timeoutMs,
    maxBytes: request.maxLogBytes
  });
  const failureKind = classifyFailure(raw);
  if (failureKind) return { ok: false, infrastructureFailure: true, failureKind, raw };

  const events = raw.stdout.split("\n").filter(Boolean).flatMap((line) => {
    try { return [JSON.parse(line)]; } catch { return []; }
  });
  const thread = events.find((event) => event.type === "thread.started");
  const completed = [...events].reverse().find((event) => event.type === "turn.completed");
  const agentMessage = [...events].reverse().find((event) => event.type === "item.completed" && event.item?.type === "agent_message");
  return {
    ok: true,
    infrastructureFailure: false,
    sessionId: thread?.thread_id ?? null,
    usage: completed?.usage ?? null,
    message: parseStructuredMessage(agentMessage?.item?.text) ?? agentMessage?.item?.text ?? "",
    events,
    raw
  };
}
