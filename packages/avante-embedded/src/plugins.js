/* ---------------------------------------------------------------------------
   The seven runtime middleware plugins.

   Everything here is pure: a plugin decides, the host acts. `effortFor` picks
   a reasoning budget, `reaPlan` bounds the trace, `compressTranscript` keeps a
   long 24/7 run inside its window, `rewriteSystemPrompt` compiles the prompt a
   model family actually needs, `sanitizeOutput` keeps a raw tool call out of a
   chat, `degenCheck` catches a looping or cut-off stream, and `awakePlan`
   names the keep-awake call for a platform without ever running it. No clock,
   no network, no process — the same functions answer in the browser, in Node
   and in a test, and the host owns the side effect.

   The roster half of the file is the brief's free "Opus 5" ensemble as data:
   which models are the free pool, which are allowance-guarded, and what a
   request resolves to in Auto (ensemble), Auto (budget) or Manual mode.
   --------------------------------------------------------------------------- */

/** The seven plugins, in the order a pipeline runs them, with one line each. */
export const PLUGINS = [
  {
    id: "reasoning-effort-router",
    stage: "before",
    summary: "Scale the reasoning budget to the task, and let a manual override win.",
  },
  {
    id: "rea",
    stage: "before",
    summary: "Bound the reasoning trace: steps, checkpoints and token budget per effort.",
  },
  {
    id: "context-compressor",
    stage: "mid",
    summary: "At 65% of the window, fold old turns into a checkpoint and keep the memory deltas.",
  },
  {
    id: "system-prompt-rewriter",
    stage: "before",
    summary: "Compile the system prompt per model family and surface, with no boilerplate.",
  },
  {
    id: "tool-call-leak-guard",
    stage: "after",
    summary: "Strip raw tool-call markup and leaked delimiters before anything is posted.",
  },
  {
    id: "degeneration-guard",
    stage: "after",
    summary: "Detect loops and cut-off streams, abort early and hand off to a steadier lane.",
  },
  {
    id: "dsh-awake",
    stage: "host",
    summary: "Name the platform's keep-awake call and release it on completion or error.",
  },
];

/** The plugin ids alone, for a surface that only prints them. */
export const PLUGIN_IDS = PLUGINS.map((plugin) => plugin.id);

/* ---------- 1. reasoning-effort-router ---------- */

/** The efforts a request can carry, cheapest first. */
export const EFFORT_LEVELS = ["minimal", "low", "medium", "high"];

// The words a prompt actually uses, mapped to the effort they imply. The first
// list that matches wins, so "fix the wasm build" is high, not low.
const EFFORT_HINTS = [
  [["rust", "wasm", "shader", "3d", "wgpu", "architecture", "compiler", "cargo", "wasm-pack", "golden", "verify", "engine"], "high"],
  [["feature", "implement", "multi-file", "refactor", "migrate", "plan"], "medium"],
  [["edit", "fix", "rename", "typo", "single", "one file", "bump"], "low"],
  [["chat", "status", "lookup", "greet", "hello", "thanks", "what", "how"], "minimal"],
];

/**
 * The effort a request should run at.
 *
 * A manual level (`minimal|low|medium|high`) always wins. Otherwise the task's
 * own words decide, and two recorded failures escalate straight to high: the
 * second miss on the same gate is no longer a cheap turn.
 * `{ effort, reason }` — the reason is the word a surface prints.
 */
export function effortFor({ task = "chat", failures = 0, manual = null } = {}) {
  if (manual && EFFORT_LEVELS.includes(manual)) {
    return { effort: manual, reason: "manual" };
  }
  if (Number(failures) >= 2) return { effort: "high", reason: "escalated" };
  const text = String(task || "").toLowerCase();
  for (const [words, effort] of EFFORT_HINTS) {
    if (words.some((word) => text.includes(word))) return { effort, reason: "task" };
  }
  return { effort: "medium", reason: "default" };
}

/* ---------- 2. rea — bounded reasoning protocol ---------- */

/** The REA protocol the plan claims to speak. Bump it when the shape changes. */
export const REA_PROTOCOL = "rea@1";

const REA_LIMITS = {
  minimal: { maxSteps: 2, checkpointAt: 0, budgetTokens: 256 },
  low: { maxSteps: 4, checkpointAt: 0.5, budgetTokens: 512 },
  medium: { maxSteps: 8, checkpointAt: 0.5, budgetTokens: 1024 },
  high: { maxSteps: 16, checkpointAt: 0.65, budgetTokens: 2048 },
};

/**
 * The trace a step may spend: how many steps, where to checkpoint, and the
 * token budget. A runaway reasoning trace is a token bill, so the plan is
 * stated before the first token rather than discovered at the cap.
 */
export function reaPlan(effort = "medium") {
  const level = REA_LIMITS[effort] ? effort : "medium";
  return { protocol: REA_PROTOCOL, effort: level, ...REA_LIMITS[level] };
}

/* ---------- 3. context-compressor ---------- */

/** The fraction of the window at which a transcript is compressed. */
export const COMPRESS_AT = 0.65;

/** Whether a turn has crossed the compression threshold. */
export function shouldCompress(used = 0, window = 0) {
  const size = Number(window);
  if (!(size > 0)) return false;
  return Number(used) / size >= COMPRESS_AT;
}

/**
 * Fold a transcript into a checkpoint plus its tail.
 *
 * Rows with `kind: "memory"` or `kind: "delta"` are the AVA_MEMORY and
 * ROADMAP_LEDGER changes the brief says survive compaction, so they are kept
 * whatever their age; the first row (the system line) and the newest `keep`
 * rows are kept too, and everything else becomes one deterministic checkpoint
 * row that names how many turns it folded. Same input, same output.
 */
export function compressTranscript(rows = [], { keep = 6, checkpoint = "compressed" } = {}) {
  const list = Array.isArray(rows) ? rows : [];
  const tail = list.slice(-Math.max(1, Number(keep) || 6));
  const kept = [];
  let dropped = 0;
  for (const row of list) {
    const isMemory = row && (row.kind === "memory" || row.kind === "delta");
    if (isMemory || tail.includes(row)) kept.push(row);
    else dropped += 1;
  }
  if (!dropped) return { rows: [...list], dropped: 0, compressed: false };
  const marker = { kind: "checkpoint", text: `${dropped} earlier turn${dropped === 1 ? "" : "s"} ${checkpoint}` };
  const first = list[0] && list[0].kind !== "checkpoint" ? [list[0]] : [];
  const body = kept.filter((row) => !first.includes(row));
  return { rows: [...first, marker, ...body], dropped, compressed: true };
}

/* ---------- 4. system-prompt-rewriter ---------- */

/** The families a prompt is compiled for, matched from a model id. */
export const MODEL_FAMILIES = [
  { id: "glm", match: ["glm"] },
  { id: "deepseek", match: ["deepseek"] },
  { id: "gpt", match: ["gpt"] },
  { id: "kimi", match: ["kimi", "moonshot"] },
  { id: "opus", match: ["opus", "claude"] },
  { id: "generic", match: [] },
];

/** The family an id belongs to, never null. */
export function familyFor(model = "") {
  const text = String(model || "").toLowerCase();
  return MODEL_FAMILIES.find((family) => family.match.some((word) => text.includes(word))) || MODEL_FAMILIES[MODEL_FAMILIES.length - 1];
}

// Boilerplate that costs tokens and says nothing. A line that starts with one
// of these is dropped before the prompt is compiled.
const BOILERPLATE = [
  /^you are a helpful assistant\.?$/i,
  /^as an ai (language )?model,?/i,
  /^please note that\b/i,
  /^it is important to (note|remember) that\b/i,
  /^certainly[,!]/i,
];

/**
 * Compile the system prompt a model family and surface actually need: the
 * base prompt with its boilerplate lines and double blank lines gone, then one
 * line naming the surface and family, then the invariants that apply — each
 * only once, so a re-render cannot grow the prompt every turn.
 */
export function rewriteSystemPrompt({ base = "", model = "", surface = "terminal", invariants = [] } = {}) {
  const lines = String(base || "")
    .split("\n")
    .filter((line) => !BOILERPLATE.some((pattern) => pattern.test(line.trim())))
    .map((line) => line.replace(/[ \t]+/g, " ").trimEnd());
  const text = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const family = familyFor(model);
  const injected = [`surface: ${surface}`, `family: ${family.id}`];
  for (const invariant of invariants) {
    const line = String(invariant || "").trim();
    if (line) injected.push(`invariant: ${line}`);
  }
  const unique = [...new Set(injected)];
  return {
    text: [text, unique.join("\n")].filter(Boolean).join("\n\n"),
    family: family.id,
    surface: String(surface),
    injected: unique,
  };
}

/* ---------- 5. tool-call-leak-guard ---------- */

// Raw protocol markup that must never reach a reader: a tool call, a function
// block, a chat-template delimiter, or a leaked system marker.
const LEAK_PATTERNS = [
  { name: "tool-call", pattern: /<tool_call>[\s\S]*?<\/tool_call>/gi },
  { name: "function", pattern: /<function=[^>]*>[\s\S]*?<\/function>/gi },
  { name: "delimiter", pattern: /<\|(?:im_start|im_end|system|assistant|user)\|>/gi },
  { name: "system-marker", pattern: /^system:\s.*$/gim },
];

/** The names of the leak patterns a piece of text contains, in order. */
export function leaksIn(text = "") {
  const value = String(text || "");
  return LEAK_PATTERNS.filter(({ pattern }) => {
    pattern.lastIndex = 0;
    return pattern.test(value);
  }).map(({ name }) => name);
}

/**
 * The text a reader may see. Every leaked block is removed whole — a raw call
 * is not an answer, so keeping its arguments would leak an internal contract —
 * and `clean: false` with an empty `text` tells the caller to re-prompt or fall
 * back rather than post markup.
 */
export function sanitizeOutput(text = "") {
  let out = String(text || "");
  const removed = [];
  for (const { name, pattern } of LEAK_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(out)) removed.push(name);
    pattern.lastIndex = 0;
    out = out.replace(pattern, "");
  }
  out = out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return { text: out, removed, clean: removed.length === 0 };
}

/* ---------- 6. degeneration-guard ---------- */

/** A lane that loops is handed to the steady one; a cut stream is re-asked. */
export const HANDOFFS = {
  loop: "gpt-6-luna",
  truncated: "kimi-k3.1-pro",
  repeated: "claude-opus-5.5",
};

/**
 * How repetitive a text is: the share of its trigrams that are unique. 1 is
 * prose, near 0 is a token loop. Short texts score 1 — there is nothing to
 * repeat yet.
 */
export function repetitionScore(text = "") {
  const words = String(text || "").toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length < 6) return 1;
  const grams = [];
  for (let i = 0; i + 2 < words.length; i += 1) grams.push(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
  return new Set(grams).size / grams.length;
}

/** The 8-word run that repeats most, with its count, for a log line. */
export function topRepeat(text = "") {
  const words = String(text || "").toLowerCase().split(/\s+/).filter(Boolean);
  const seen = new Map();
  let best = { phrase: "", count: 0 };
  for (let i = 0; i + 7 < words.length; i += 1) {
    const phrase = words.slice(i, i + 8).join(" ");
    const count = (seen.get(phrase) || 0) + 1;
    seen.set(phrase, count);
    if (count > best.count) best = { phrase, count };
  }
  return best;
}

/**
 * Whether a stream is degenerating.
 *
 *   loop       trigram uniqueness under 0.5, or an 8-word run three times over
 *   truncated  it stops mid-word with no end of sentence, like a token cap
 *   repeated   the same patch failure was recorded this many times
 *
 * `{ ok, reason, handoff }` — a clean turn answers `ok: true` and no reason.
 */
export function degenCheck(text = "", { repeatedFailures = 0 } = {}) {
  const value = String(text || "");
  const score = repetitionScore(value);
  const repeat = topRepeat(value);
  if (value.length > 120 && (score < 0.5 || repeat.count >= 3)) {
    return { ok: false, reason: "loop", score, repeat, handoff: HANDOFFS.loop };
  }
  const tail = value.trim();
  if (tail.length > 60 && !/[.!?)\]}"'`]$/.test(tail)) {
    return { ok: false, reason: "truncated", score, repeat, handoff: HANDOFFS.truncated };
  }
  if (Number(repeatedFailures) >= 3) {
    return { ok: false, reason: "repeated", score, repeat, handoff: HANDOFFS.repeated };
  }
  return { ok: true, reason: null, score, repeat, handoff: null };
}

/* ---------- 7. dsh-awake — the keep-awake watchdog ---------- */

/** The keep-awake call for a platform. Names it; the host runs it. */
export const AWAKE_RECIPES = {
  darwin: { method: "caffeinate", args: ["-i", "-w", "<pid>"], release: "the child exits" },
  linux: { method: "systemd-inhibit", args: ["--what=idle:sleep", "--why=ava", "sleep", "infinity"], release: "the child exits" },
  win32: { method: "powercfg", args: ["/requestsoverride", "PROCESS", "ava", "SYSTEM"], release: "powercfg /requestsoverride clears it" },
  browser: { method: "navigator.wakeLock", args: ["screen"], release: "release() on completion or error" },
};

/**
 * The plan for keeping this process (or tab) awake. An unsupported platform is
 * an honest `supported: false`, never a silent no-op that reads as "on".
 */
export function awakePlan(platform = "browser") {
  const key = String(platform || "browser").toLowerCase();
  const recipe = AWAKE_RECIPES[key];
  return recipe
    ? { platform: key, supported: true, ...recipe }
    : { platform: key, supported: false, method: null, args: [], release: "nothing to release" };
}

/** The `/awake` state machine: on, off, toggle, or a status read. */
export function awakeState(action = "status", state = {}) {
  const current = { on: Boolean(state.on), since: state.since || null, reason: state.reason || null };
  const name = String(action || "status").toLowerCase();
  if (name === "on") return { ...current, on: true, since: current.since || "requested", reason: "manual" };
  if (name === "off") return { on: false, since: null, reason: null };
  if (name === "toggle") return current.on ? { on: false, since: null, reason: null } : { ...current, on: true, since: current.since || "requested", reason: "manual" };
  return current;
}

/* ---------- the roster: the free "Opus 5" ensemble and its modes ---------- */

/**
 * The models the roster knows, by the job they do. `pool` is the money fact:
 * `free` costs nothing, `thirsty` spends allowance and never runs in Budget
 * mode. `restricted` is a lane that may only take short text — it answers a
 * format request, not a diff.
 */
export const ROSTER = [
  { id: "glm-5.3-flash", role: "primary", pool: "free", detail: "Primary free coding and multi-turn implementation lane." },
  { id: "[redacted]-1017", role: "fast", pool: "free", detail: "Fast lane for quick fixes, command and text tasks, compression passes." },
  { id: "gpt-6-luna", role: "loop-breaker", pool: "free", detail: "Reliable coding fallback and the loop-breaker." },
  { id: "muse-ember-1.1", role: "short-text", pool: "free", restricted: true, detail: "Short text and formatting only; excluded from multi-file code." },
  { id: "kimi-k3.1-pro", role: "escalation", pool: "thirsty", detail: "Agentic coding fallback before the top tier." },
  { id: "claude-opus-5.5", role: "planner", pool: "thirsty", detail: "Highest-ceiling planner, debugger and critic." },
];

/** The three selection modes a surface offers. */
export const MODEL_MODES = [
  { id: "auto-ensemble", label: "Auto (Opus Ensemble)", detail: "GLM 5.3 Flash + DeepSeek V4.1 + GPT 6 Luna, escalated only when a gate fails." },
  { id: "auto-budget", label: "Auto (Budget / Free-Only)", detail: "Free lanes only; no allowance-guarded model is ever asked." },
  { id: "manual", label: "Manual (<model_id>)", detail: "One model, chosen by hand; the roster is not consulted." },
];

/** The effort choices a surface offers; `auto` defers to effortFor. */
export const EFFORT_MODES = ["auto", "low", "balanced", "high"];

const THIRSTY = new Set(ROSTER.filter((entry) => entry.pool === "thirsty").map((entry) => entry.id));

/**
 * What a request resolves to.
 *
 * `auto-ensemble` is the default: the free trio in order, escalating to Kimi
 * after a failed gate and to Opus after a second one, or straight to Opus for
 * an architecture task. `auto-budget` never names a thirsty lane — escalation
 * is null and the reason says why. `manual` answers the one id it was given.
 * `allowed: false` strips every thirsty lane from the answer, which is what a
 * locked balance gate means.
 * `{ mode, model, models, effort, escalate }`
 */
export function rosterFor({ mode = "auto-ensemble", model = null, task = "chat", failures = 0, effort = "auto", allowed = true } = {}) {
  const auto = effortFor({ task }).effort;
  const level = effort === "auto" ? auto : effort === "balanced" ? "medium" : effort;
  if (mode === "manual" && model) {
    return { mode: "manual", model, models: [model], effort: level, escalate: null };
  }
  if (mode === "auto-budget") {
    return { mode: "auto-budget", model: "glm-5.3-flash", models: ["glm-5.3-flash", "[redacted]-1017", "gpt-6-luna"], effort: level, escalate: null };
  }
  const free = ["glm-5.3-flash", "[redacted]-1017", "gpt-6-luna"];
  let escalate = null;
  if (Number(failures) >= 2 || effort === "high") escalate = "claude-opus-5.5";
  else if (Number(failures) >= 1) escalate = "kimi-k3.1-pro";
  const models = allowed ? [...free, ...(escalate && !free.includes(escalate) ? [escalate] : [])] : free;
  const resolved = THIRSTY.has(escalate) && !allowed ? null : escalate;
  return { mode: "auto-ensemble", model: free[0], models, effort: level, escalate: resolved };
}
