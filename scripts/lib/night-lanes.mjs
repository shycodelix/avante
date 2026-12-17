/* ---------------------------------------------------------------------------
   Night lanes: the free OpenRouter lanes, the local lane from
   piece 5, and the person's own Claude Code / Codex / Antigravity logins when
   connected. A lane run is capped by run_minutes and every command passes the
   night safety rule first: never push, deploy, publish, send, sign up or
   spend.

   Spawn and clients are injected so tests never launch an agent. The real
   worker uses spawnSync and the local/FCC clients.
   --------------------------------------------------------------------------- */

import { spawnSync as realSpawnSync } from "node:child_process";

import {
  NIGHT_CONFIRM_RULE,
  NIGHT_DATA_PROMPT,
  NIGHT_STOP_RULES,
  assertNightSafe,
  nightActionAllowed,
  nightLanes,
  parseUsageLimit,
} from "../../packages/avante-engine-sdk/src/night-runner.js";
import { createLocalLaneClient, localLaneFrom } from "../../packages/avante-engine-sdk/src/local-lane.js";

export { nightLanes };

/** The prompt every night agent gets: the task, the rules, and where it stops. */
export function buildAgentPrompt({ task = "", spec = "", notes = "", lane = null, skills = [], rules = "" } = {}) {
  return [
    "You are working on one night task in this folder only.",
    NIGHT_CONFIRM_RULE,
    NIGHT_DATA_PROMPT,
    NIGHT_STOP_RULES,
    rules,
    "Write progress to NOTES.md so another agent can take over; write DONE.md only when a check ran.",
    "Taste and money decisions wait in REPORT.md / the morning report.",
    "",
    `TASK:\n${task}`,
    spec ? `\nSPEC:\n${spec}` : "",
    notes ? `\nNOTES from the previous lane:\n${notes}` : "",
    lane ? `\nLANE: ${lane.name} (${lane.id})` : "",
    ...(Array.isArray(skills) ? skills : []),
  ].filter(Boolean).join("\n\n");
}

/** The headless command for a login lane; the prompt is passed as one argument. */
export function agentCommand(lane, prompt) {
  const binary = lane?.binary || (lane?.id === "claude-code" ? "claude" : lane?.id === "codex" ? "codex" : lane?.id === "antigravity" ? "agy" : "");
  if (!binary) throw new Error(`night lanes: lane ${lane?.id || "?"} has no binary`);
  if (lane.id === "claude-code") return { binary, args: ["-p", prompt, "--permission-mode", "acceptEdits", "--disallowedTools", "Bash(git push:*)"] };
  if (lane.id === "codex") return { binary, args: ["exec", "--sandbox", "workspace-write", prompt] };
  if (lane.id === "antigravity") return { binary, args: ["-p", "--mode", "accept-edits", "--sandbox", prompt] };
  return { binary, args: ["-p", prompt] };
}

export function createNightLaneRunner({
  lanes = nightLanes(),
  spawn = realSpawnSync,
  localClient = null,
  fccClient = null,
  now = () => Date.now(),
} = {}) {
  const list = Array.isArray(lanes) ? lanes : nightLanes();

  async function run({ task = {}, lane = null, spec = "", notes = "", cwd = process.cwd(), capMs = 90 * 60000, prompt = null } = {}) {
    const chosen = lane || list[0];
    if (!chosen) return { ok: false, error: "no night lane is connected", elapsedMs: 0 };
    if (chosen.free === false) return { ok: false, error: "a paid lane is never used at night", elapsedMs: 0 };
    const started = now();
    const fullPrompt = prompt || buildAgentPrompt({ task: typeof task === "string" ? task : task.idea || task.text || "", spec, notes, lane: chosen });

    if (chosen.kind === "local" || chosen.local) {
      const client = localClient || createLocalLaneClient({ lanes: [localLaneFrom({})] });
      const result = await client.ask({ prompt: fullPrompt, laneId: null });
      if (!result.ok) return { ok: false, error: result.line || "local lane off", limited: false, elapsedMs: Math.max(0, now() - started) };
      return { ok: true, text: result.text || "", elapsedMs: Math.max(0, now() - started), budgetLeftPercent: null };
    }

    if (chosen.kind === "api") {
      if (!fccClient || typeof fccClient.turn !== "function") {
        return { ok: false, error: `no FCC client configured for ${chosen.name}`, elapsedMs: 0 };
      }
      const result = await fccClient.turn({ prompt: fullPrompt, endpoint: "chat", task: "default", maxTokens: 1500 });
      const elapsedMs = Math.max(0, now() - started);
      if (result.ok) return { ok: true, text: result.text || "", elapsedMs, budgetLeftPercent: null };
      const limit = parseUsageLimit(`${result.line || ""} ${(result.attempts || []).map((attempt) => attempt.status).join(" ")}`, { now: now() });
      if (limit.limited) return { ok: false, limited: true, resetAt: limit.resetAt, error: result.line || "usage limit", elapsedMs };
      return { ok: false, error: result.line || "free lane failed", elapsedMs };
    }

    const command = agentCommand(chosen, fullPrompt);
    const check = nightActionAllowed(command.binary);
    if (!check.allowed) return { ok: false, error: check.line, elapsedMs: 0 };
    if (typeof spawn !== "function") return { ok: false, error: "no spawn function configured", elapsedMs: 0 };
    const timeoutMs = Math.max(1000, Number(capMs) || 90 * 60000);
    const out = spawn(command.binary, command.args, {
      cwd,
      encoding: "utf8",
      timeout: timeoutMs,
      // Tool-level defence in depth: no interactive git prompt and no git
      // network protocol, on top of nightActionAllowed and the local-only repo.
      env: { ...process.env, AVA_NIGHT_TASK: "1", GIT_TERMINAL_PROMPT: "0", GIT_ALLOW_PROTOCOL: "file" },
    });
    const elapsedMs = Math.max(0, now() - started);
    const stdout = String(out?.stdout || "");
    const stderr = String(out?.stderr || "");
    const text = `${stdout}\n${stderr}`.trim();
    if (out?.error || out?.status !== 0) {
      const limit = parseUsageLimit(text || String(out?.error?.message || ""), { now: now() });
      if (limit.limited) return { ok: false, limited: true, resetAt: limit.resetAt, error: text.split("\n").filter(Boolean).pop() || "usage limit", elapsedMs };
      return { ok: false, error: text.split("\n").filter(Boolean).pop() || `agent exited ${out?.status ?? "with an error"}`, elapsedMs };
    }
    const limit = parseUsageLimit(text, { now: now() });
    if (limit.limited) return { ok: false, limited: true, resetAt: limit.resetAt, error: "usage limit", elapsedMs };
    return { ok: true, text, elapsedMs, budgetLeftPercent: null };
  }

  return { lanes: list, run, agentCommand };
}

/** Read open GitHub issues read-only through `gh`; never throws, never hangs long. */
export function readGithubIssues({ spawn = realSpawnSync, cwd = process.cwd(), timeoutMs = 5000 } = {}) {
  try {
    const out = spawn("gh", ["issue", "list", "--state", "open", "--limit", "30", "--json", "number,title,body,updatedAt,repository"], {
      cwd,
      encoding: "utf8",
      timeout: timeoutMs,
    });
    if (!out || out.status !== 0 || !out.stdout) return [];
    const rows = JSON.parse(out.stdout);
    if (!Array.isArray(rows)) return [];
    return rows.map((row) => ({
      repo: row.repository?.nameWithOwner || row.repository?.name || "repo",
      number: row.number,
      title: row.title || "",
      body: row.body || "",
      updatedAt: row.updatedAt || "",
      state: "open",
    }));
  } catch {
    return [];
  }
}

/** Read the person's own login lanes as connected when their CLI is on PATH. */
export function connectedLogins({ which = null } = {}) {
  const owns = (binary) => {
    if (typeof which === "function") return Boolean(which(binary));
    try {
      const out = realSpawnSync("sh", ["-c", `command -v ${binary}`], { encoding: "utf8", timeout: 2000 });
      return out.status === 0 && Boolean(String(out.stdout || "").trim());
    } catch {
      return false;
    }
  };
  return { "claude-code": owns("claude"), codex: owns("codex"), antigravity: owns("agy") };
}

export { assertNightSafe };
