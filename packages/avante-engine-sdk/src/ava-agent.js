/* ---------------------------------------------------------------------------
   The real agent loop.

   Lessons from NousResearch/hermes-agent (Nous Research, MIT) and
   ada682/hermes-telegram-userbot (MIT): a turn is a loop of model call, tool
   call and tool result, with an iteration budget, a fallback model when the
   first answers 429 or 5xx, context compression through the engine's one
   compaction path, and a plain stop summary on every exit — including the last
   iteration of a capped loop.

   Pure: `complete` and `tools` are injected, so the tests drive every branch
   without a network. No clock, no file read, no fetch.

   `parseModelToolCalls` repairs malformed JSON with the separate ISC part
   josdejong/jsonrepair kept whole in `vendor/jsonrepair` (see its
   AVANTE-PROVENANCE.md); no upstream file is copied into this MIT source.
   --------------------------------------------------------------------------- */

import { KEEP_TURNS, checkpointText, maybeCompact } from "./compaction.js";
import { jsonrepair } from "../../../vendor/jsonrepair/lib/esm/index.js";
import { LoopGuard } from "./agent-loop-guard.js";

/** The configurable turn cap; 60 unless config or env says otherwise. */
export const DEFAULT_TURN_CAP = 60;
export const TURN_CAP_DEFAULT = DEFAULT_TURN_CAP;
export function resolveTurnCap({ config = {}, env = {} } = {}) {
  const raw = config.turnCap ?? config.maxIterations ?? config.max_iterations ?? env.AVANTE_TURN_CAP ?? env.TURN_CAP ?? DEFAULT_TURN_CAP;
  const value = Math.trunc(Number(raw));
  return Number.isSafeInteger(value) && value > 0 ? value : DEFAULT_TURN_CAP;
}

/** A failed model result worth another model: rate limit or server error. */
export function isFallbackStatus(status) {
  const code = Number(status);
  return code === 429 || (code >= 500 && code <= 599);
}

/** One plain line for the end of a turn, never empty. */
export function stopSummary({ reason = "done", iterations = 0, cap = DEFAULT_TURN_CAP, lastText = "", error = "" } = {}) {
  const tail = String(lastText || "").replace(/\s+/g, " ").trim().slice(0, 160);
  if (reason === "done") return tail ? `finished in ${iterations} iteration${iterations === 1 ? "" : "s"}: ${tail}` : `finished in ${iterations} iteration${iterations === 1 ? "" : "s"}.`;
  if (reason === "cap") {
    return `stopped at the ${cap}-turn cap after ${iterations} iteration${iterations === 1 ? "" : "s"}${tail ? `; last result: ${tail}` : ""}`;
  }
  const why = String(error || "model call failed").replace(/\s+/g, " ").trim().slice(0, 160);
  return `stopped: ${why}${tail ? `; last result: ${tail}` : ""}`;
}

/** The message list a model sees: carried checkpoints, then live turns. */
export function loopMessages(state = {}) {
  const messages = [];
  const folded = checkpointText(state);
  if (folded) messages.push({ role: "system", text: `Earlier work, folded:\n${folded}` });
  for (const turn of state.turns || []) {
    const role = turn.role === "assistant" ? "assistant" : turn.role === "tool" ? "tool" : "user";
    messages.push({ role, text: String(turn.text ?? ""), ...(turn.tool ? { tool: turn.tool } : {}) });
  }
  return messages;
}

// Transport exceptions can contain authorization or request details. Only
// carry a valid HTTP status into the normal fallback decision and summary.
async function completeSafely(complete, request) {
  try {
    return await complete(request);
  } catch (error) {
    if (error?.name === "AbortError") return { ok: false, error: "model request cancelled" };
    const status = Number(error?.status);
    if (Number.isInteger(status) && status >= 400 && status <= 599) {
      return { ok: false, status, error: `model request failed (HTTP ${status})` };
    }
    return { ok: false, error: "model connection failed" };
  }
}

/**
 * Run one agent turn.
 *
 * `complete({ model, messages, system, iteration })` answers:
 *   { ok: true, text, toolCalls?: [{ id, name, args }] }
 *   { ok: false, status, error }
 * `tools[name](args, { iteration, id })` returns a string or `{ ok, output }`.
 *
 * `onEvent` receives `iteration`, `fallback`, `tool_start`, `tool_end`,
 * `answer` and `stop`. A model that answers 429/5xx moves to `fallbackModel`
 * once; a fallback that fails ends the turn with a summary, never a retry loop.
 * An empty final reply gets one self-check nudge, then fails instead of posting
 * a blank answer. When the iteration budget runs out the last call still ends
 * with a summary.
 */
export async function runAgentTurn({
  prompt = "",
  complete,
  tools = {},
  model = "default",
  fallbackModel = null,
  system = "",
  maxIterations = DEFAULT_TURN_CAP,
  window = 0,
  keep = KEEP_TURNS,
  maxToolResultChars = 4000,
  onEvent = () => {},
} = {}) {
  if (typeof complete !== "function") throw new Error("agent loop: complete is required");
  const requestedCap = Math.max(1, Math.trunc(Number(maxIterations) || DEFAULT_TURN_CAP));
  const cap = Number.isSafeInteger(requestedCap) ? requestedCap : DEFAULT_TURN_CAP;
  const guard = new LoopGuard({
    maxCalls: Math.max(1, cap) * 4,
    repeatThreshold: 3,
    // A 2-turn cap has only two calls, so the guard must let the second result
    // land and keep the cap's own summary; three identical results still stop a loop.
    stagnationThreshold: cap <= 2 ? 3 : 2,
    maxCycleLength: 8,
    cycleThreshold: 2,
    warn: false,
    budgetWarnAt: 0,
  });
  let state = {
    system,
    turns: [{ role: "user", text: String(prompt ?? "") }],
    checkpoints: [],
    memory: "",
    ledger: "",
  };
  let usedModel = model;
  let fallback = null;
  let lastText = "";
  let iterations = 0;
  let selfChecked = false;
  const emit = (event) => {
    try { onEvent(event); } catch { /* a listener is not a reason to lose the turn */ }
  };
  const finish = (reason, { answer = lastText, error = "" } = {}) => {
    const summary = stopSummary({ reason, iterations, cap, lastText: answer || lastText, error });
    const result = {
      ok: reason === "done",
      answer,
      stopReason: reason,
      iterations,
      cap,
      model: usedModel,
      fallback,
      summary,
      checkpoints: state.checkpoints.length,
      compactions: state.compactions || 0,
    };
    emit({ type: "stop", ...result });
    return result;
  };

  for (let iteration = 1; iteration <= cap; iteration += 1) {
    iterations = iteration;
    emit({ type: "iteration", iteration, cap });
    if (Number(window) > 0) {
      const folded = maybeCompact(state, { window: Number(window), keep });
      state = folded.state;
    }
    const messages = loopMessages(state);
    let result = await completeSafely(complete,{ model: usedModel, messages, system, iteration });
    if ((!result || result.ok === false) && fallbackModel && fallbackModel !== usedModel && isFallbackStatus(result?.status)) {
      const from = usedModel;
      usedModel = fallbackModel;
      fallback = { from, to: fallbackModel, status: Number(result.status) };
      emit({ type: "fallback", ...fallback });
      result = await completeSafely(complete,{ model: usedModel, messages, system, iteration });
    }
    if (!result || result.ok === false) {
      const error = result?.error || (result?.status ? `HTTP ${result.status}` : "model call failed");
      return finish("error", { answer: lastText, error });
    }
    const text = String(result.text ?? "");
    if (text.trim()) lastText = text;
    const calls = Array.isArray(result.toolCalls) ? result.toolCalls.filter((call) => call && (call.name || call.tool)) : [];
    if (!calls.length) {
      if (!text.trim()) {
        // Self-check once before posting a reply: a model that returns an
        // empty message gets one bounded nudge, never a blank answer event.
        if (!selfChecked && iteration < cap) {
          selfChecked = true;
          state.turns.push({ role: "user", text: "Your previous reply was empty. Answer the user's request with a clear, non-empty answer." });
          continue;
        }
        return finish("error", { answer: lastText, error: "empty model reply" });
      }
      state.turns.push({ role: "assistant", text });
      emit({ type: "answer", text });
      return finish("done", { answer: text });
    }
    state.turns.push({ role: "assistant", text: text || `(calling ${calls.map((call) => call.name || call.tool).join(", ")})` });
    for (const [index, call] of calls.entries()) {
      const id = String(call.id || `${iteration}-${index + 1}`);
      const name = String(call.name || call.tool);
      const args = call.args && typeof call.args === "object" ? call.args : {};
      emit({ type: "tool_start", id, name, args });
      let ok = false;
      let raw = "tool could not complete";
      let loopDecision = null;
      try {
        const outcome = await guard.run(name, args, async () => {
          // Only explicitly registered functions may run, not inherited members
          // or getters. Keep stack and exception details out of model context.
          const tool = tools && Object.getOwnPropertyDescriptor(tools, name)?.value;
          if (typeof tool !== "function") return { ok: false, output: "tool is not registered" };
          return await tool(args, { iteration, id });
        });
        if (!outcome.executed) {
          emit({ type: "loop", code: outcome.decision.code, reason: outcome.decision.reason, iteration });
          return finish("loop", { answer: lastText, error: outcome.decision.reason });
        }
        const output = outcome.result;
        raw = typeof output === "string"
          ? output
          : output && typeof output === "object"
            ? String(output.output ?? output.text ?? JSON.stringify(output))
            : String(output ?? "");
        ok = output?.ok !== false;
        if (outcome.blocked) loopDecision = outcome.decision;
      } catch (error) {
        if (error?.loopGuardDecision && error.loopGuardDecision.allowed === false) loopDecision = error.loopGuardDecision;
      }
      const trimmed = raw.slice(0, Math.max(1, maxToolResultChars));
      emit({ type: "tool_end", id, name, ok, output: trimmed });
      state.turns.push({ role: "tool", tool: name, text: `${name}: ${ok ? "" : "error: "}${trimmed}` });
      if (loopDecision) {
        emit({ type: "loop", code: loopDecision.code, reason: loopDecision.reason, iteration });
        return finish("loop", { answer: lastText, error: loopDecision.reason });
      }
    }
  }
  return finish("cap", { answer: lastText });
}

function parseToolJson(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return undefined;
  try { return JSON.parse(text); } catch { /* repair below */ }
  try { return JSON.parse(jsonrepair(text)); } catch { return undefined; }
}

/** Parse a tool call the model wrote as one JSON object or `<tool name="...">` tag. */
export function parseModelToolCalls(text = "") {
  const source = String(text ?? "");
  const calls = [];
  const tag = /<tool\s+name=["']([a-z0-9_]+)["']\s*>([\s\S]*?)<\/tool>/gi;
  let match;
  while ((match = tag.exec(source))) {
    const parsed = parseToolJson(match[2] || "{}");
    const args = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    calls.push({ id: `call-${calls.length + 1}`, name: match[1], args });
  }
  if (calls.length) return { text: source.replace(tag, "").trim(), toolCalls: calls };
  const trimmed = source.trim();
  if (trimmed.startsWith("{")) {
    const parsed = parseToolJson(trimmed);
    if (parsed && typeof parsed.tool === "string") {
      return { text: "", toolCalls: [{ id: "call-1", name: parsed.tool, args: parsed.args && typeof parsed.args === "object" ? parsed.args : {} }] };
    }
  }
  return { text: source, toolCalls: [] };
}
