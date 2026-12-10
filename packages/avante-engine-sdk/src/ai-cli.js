/* ---------------------------------------------------------------------------
   Avante Engine — the command and schema layer (`@avante/ai-cli`).

   The Rust CLI in `crates/avante-cli` executes the commands; this file is the
   half an LLM, an agent or a browser surface reads *before* it calls one:
   the same command ids, the same parameter names, the same defaults, plus a
   validator that answers "is this call well formed" without a process, a
   network or a wasm module.

   The registry is hand-written rather than generated so a browser can import
   it — and `scripts/test-ai-cli.mjs` holds the two halves together: every id
   here must appear in `docs/CLI.md`, which is the file the CLI's own help is
   checked against, so the schema layer and the executable cannot drift.
   --------------------------------------------------------------------------- */

/**
 * @typedef {{ id: string, summary: string, usage: string, params: Param[] }} CommandSchema
 * @typedef {{ name: string, kind: "string" | "number" | "bool", required: boolean, default: string | null }} Param
 * @typedef {{ ok: true, args: Record<string, string | number | boolean> } | { ok: false, errors: string[] }} Validation
 */

/** @type {CommandSchema[]} */
export const COMMANDS = [
  {
    id: "engine.caps",
    summary: "List every command this engine exposes, with its parameters, as JSON.",
    usage: "avante caps",
    params: [],
  },
  {
    id: "engine.sens",
    summary: "Convert mouse sensitivity between games through centimetres per 360°.",
    usage: "avante sens --from valorant --to cs2 --sens 0.382 [--dpi 1600]",
    params: [
      { name: "from", kind: "string", required: false, default: "valorant" },
      { name: "to", kind: "string", required: false, default: "cs2" },
      { name: "sens", kind: "number", required: true, default: null },
      { name: "dpi", kind: "number", required: false, default: "1600" },
    ],
  },
  {
    id: "engine.device",
    summary: "Answer the scaling profile a device's signals imply: tier, targets and budgets.",
    usage: "avante device --cores 8 --memory 8 --refresh 240 --gpu-tier 2 [--dpr 2] [--reduced] [--mobile]",
    params: [
      { name: "cores", kind: "number", required: false, default: "4" },
      { name: "memory", kind: "number", required: false, default: "4" },
      { name: "refresh", kind: "number", required: false, default: "60" },
      { name: "dpr", kind: "number", required: false, default: "1" },
      { name: "reduced", kind: "bool", required: false, default: "false" },
      { name: "gpu-tier", kind: "number", required: false, default: "1" },
      { name: "mobile", kind: "bool", required: false, default: "false" },
    ],
  },
  {
    id: "engine.sector",
    summary: "Dump one deterministic sector plan: biome, climate, terrain and content counts.",
    usage: "avante sector --seed 24301 --x 0 --z -1 [--lod 0]",
    params: [
      { name: "seed", kind: "number", required: false, default: "24301" },
      { name: "x", kind: "number", required: false, default: "0" },
      { name: "z", kind: "number", required: false, default: "0" },
      { name: "lod", kind: "number", required: false, default: "0" },
    ],
  },
  {
    id: "engine.yaw",
    summary: "The yaw table — degrees of camera rotation per mouse count — for one game or all of them.",
    usage: "avante yaw [--game valorant]",
    params: [{ name: "game", kind: "string", required: false, default: "" }],
  },
  {
    id: "engine.look",
    summary: "The look multiplier a sensitivity implies for the engine's camera, where 1.0 is the reference feel.",
    usage: "avante look --game valorant --sens 0.382 [--dpi 1600]",
    params: [
      { name: "game", kind: "string", required: false, default: "valorant" },
      { name: "sens", kind: "number", required: true, default: null },
      { name: "dpi", kind: "number", required: false, default: "1600" },
    ],
  },
];

/** The CLI's own names: an id without its `engine.` prefix, the way a person types it. */
export function cliName(id) {
  return id.startsWith("engine.") ? id.slice("engine.".length) : id;
}

/** A command schema by id, or `null`. */
export function commandById(id) {
  return COMMANDS.find((command) => command.id === id) || null;
}

const finite = (value) => typeof value === "number" && Number.isFinite(value);
const positive = (value) => finite(value) && value > 0;

/**
 * Validate a call against the registry, and answer the arguments a caller
 * should send — defaults filled in, values coerced to their declared kind.
 *
 * A wrong kind is an error rather than a coercion: `--sens potato` is refused
 * here, in the browser, before a process is spawned to refuse it again.
 * @param {string} id
 * @param {Record<string, unknown>} [args]
 * @returns {Validation}
 */
export function validateArgs(id, args = {}) {
  const command = commandById(id);
  if (!command) return { ok: false, errors: [`unknown command \`${id}\``] };
  if (args === null || typeof args !== "object") return { ok: false, errors: ["args must be an object"] };

  const errors = [];
  const known = new Set(command.params.map((param) => param.name));
  for (const key of Object.keys(args)) {
    if (!known.has(key)) errors.push(`\`${key}\` is not a parameter of ${id}`);
  }

  /** @type {Record<string, string | number | boolean>} */
  const resolved = {};
  for (const param of command.params) {
    const given = args[param.name];
    if (given === undefined || given === null) {
      if (param.required) {
        errors.push(`${id} needs --${param.name}`);
        continue;
      }
      if (param.default === null) continue;
      resolved[param.name] = param.kind === "number" ? Number(param.default) : param.kind === "bool" ? param.default === "true" : param.default;
      continue;
    }
    if (param.kind === "number") {
      // An empty string is not a number: `Number("")` is 0, which would quietly
      // turn `--sector --x ""` into sector 0 instead of refusing it.
      const value = typeof given === "string" && given.trim() === "" ? Number.NaN : typeof given === "number" ? given : Number(given);
      if (!finite(value)) errors.push(`--${param.name} takes a number, got ${JSON.stringify(given)}`);
      else resolved[param.name] = value;
    } else if (param.kind === "bool") {
      const value = typeof given === "boolean" ? given : String(given) === "true" || String(given) === "1";
      resolved[param.name] = value;
    } else if (typeof given !== "string" || given.length === 0) {
      errors.push(`--${param.name} takes a non-empty string, got ${JSON.stringify(given)}`);
    } else {
      resolved[param.name] = given;
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true, args: resolved };
}

/**
 * The help text for one command, or for all of them: the same words the CLI
 * prints, so a page and a terminal read identically.
 * @param {string} [id]
 */
export function renderHelp(id) {
  if (!id) {
    return COMMANDS.map((command) => `${command.usage}\n  ${command.summary}`).join("\n\n");
  }
  const command = commandById(id);
  if (!command) return `unknown command \`${id}\``;
  const params = command.params
    .map((param) => `  --${param.name}${param.required ? "" : "?"}  ${param.kind}${param.default !== null ? ` (default ${param.default})` : " (required)"}`)
    .join("\n");
  return `${command.usage}\n  ${command.summary}\n${params}`;
}

/* ===========================================================================
   The agent layer.

   Everything above is the command schema: what the engine can be asked to do.
   Everything below is how a terminal asks it, in the shape the Desktop OS
   Terminal and the Buffy panel render — an open-weight model pool with a
   deterministic router, a cross-repo consolidator, the sponsored-card slot and
   the session/permission state.

   It is all pure. No clock, no network, no `localStorage` at module scope: a
   caller passes in the health map, the task list and the store it wants the
   session kept in, so `scripts/test-ai-cli.mjs` drives every branch in Node and
   the browser gets the same answers.
   =========================================================================== */

/**
 * The open-weight catalog. `tier` is the router's vocabulary, not a brand:
 * `fast` for a turn that must feel instant, `code` for edits and patches,
 * `reason` for plans, `balanced` when nothing else fits.
 * `price: "free"` means the gateway serves it on a sponsored/free lane.
 */
export const MODEL_POOL = [
  { id: "solar-pro-4", name: "Solar Pro 4", provider: "upstage", tier: "fast", context: 131072, latencyMs: 380, price: "free" },
  { id: "nemotron-3.5-lightning", name: "Nemotron 3.5 Lightning", provider: "nvidia", tier: "fast", context: 131072, latencyMs: 420, price: "free" },
  { id: "llama-3.3-70b", name: "Llama 3.3 70B", provider: "groq", tier: "balanced", context: 131072, latencyMs: 640, price: "free" },
  { id: "qwen3-coder", name: "Qwen3 Coder", provider: "together", tier: "code", context: 262144, latencyMs: 900, price: "free" },
  { id: "qwen2.5-coder-32b", name: "Qwen 2.5 Coder 32B", provider: "fireworks", tier: "code", context: 131072, latencyMs: 1050, price: "free" },
  { id: "deepseek-v3", name: "DeepSeek V3", provider: "fireworks", tier: "reason", context: 163840, latencyMs: 1180, price: "free" },
  { id: "deepseek-r1-distill", name: "DeepSeek R1 Distill", provider: "together", tier: "reason", context: 163840, latencyMs: 1420, price: "free" },
  { id: "glm-4", name: "GLM-4", provider: "openrouter", tier: "balanced", context: 131072, latencyMs: 860, price: "free" },
];

/**
 * The one model that needs no key and no network: a small, deterministic
 * profile the terminal answers with when nothing else is configured. It is
 * deliberately honest about what it is — `local` — so a surface can label it.
 */
export const EDGE_MODEL = { id: "avante-edge", name: "Avante Edge (local)", provider: "local", tier: "edge", context: 8192, latencyMs: 0, price: "local" };

/** The tiers, in the order the router falls back through them. */
export const MODEL_TIERS = ["fast", "balanced", "code", "reason"];

/** Which tier a turn asks for. A plan is not a patch; a patch is not a chat. */
export const TASK_TIERS = { chat: "fast", edit: "code", patch: "code", plan: "reason", reason: "reason", buffy: "reason" };

/**
 * Pick a model for a turn.
 *
 * `health` is the gateway's own last-known state per model id
 * (`"ok" | "down"`); a `down` model is never chosen, and an `ok` one outranks
 * an unknown one at the same tier. `keyed: false` is the honest default: a
 * visitor who has pasted no key gets the edge profile rather than a request
 * that will 401.
 *
 * @param {{ task?: string, keyed?: boolean, health?: Record<string, string>, prefer?: string }} [input]
 */
export function pickModel({ task = "chat", keyed = false, health = {}, prefer = null } = {}) {
  if (!keyed) return { model: EDGE_MODEL, reason: "offline", tried: 0 };
  const wanted = TASK_TIERS[task] || "balanced";
  const rank = (model) => {
    const tier = MODEL_TIERS.indexOf(model.tier);
    const distance = tier < 0 ? MODEL_TIERS.length : Math.abs(MODEL_TIERS.indexOf(wanted) - tier);
    return distance * 10 + (health[model.id] === "ok" ? 0 : 1);
  };
  const usable = MODEL_POOL.filter((model) => health[model.id] !== "down");
  if (prefer) {
    const pinned = usable.find((model) => model.id === prefer);
    if (pinned) return { model: pinned, reason: "pinned", tried: 1 };
  }
  if (!usable.length) return { model: EDGE_MODEL, reason: "all-down", tried: MODEL_POOL.length };
  const sorted = [...usable].sort((a, b) => rank(a) - rank(b) || a.latencyMs - b.latencyMs || a.id.localeCompare(b.id));
  const model = sorted[0];
  return { model, reason: model.tier === wanted ? "router" : "fallback", tried: MODEL_POOL.length - usable.length + 1 };
}

/** The human label for a pick: what the terminal prints next to the trace. */
export function describeModel(model) {
  if (!model) return "no model";
  const lane = model.price === "free" ? "free" : model.price === "local" ? "offline" : model.price;
  return `${model.name} · ${model.provider} · ${lane}`;
}

/**
 * The three permission modes the composer pill cycles, in the order the pill
 * cycles them. `ask` is the default and the only one that is safe to ship on.
 */
export const PERMISSION_MODES = [
  { id: "ask", label: "Ask Before Edits", detail: "Every write is shown before it is applied." },
  { id: "auto", label: "Auto-Accept Edits", detail: "Writes inside the workspace apply without a prompt." },
  { id: "bypass", label: "Bypass Permissions", detail: "No prompts at all. Nothing is re-read after a write." },
];

/** The next mode, cycling. An unknown mode reads as the safe one. */
export function cyclePermission(mode) {
  const index = PERMISSION_MODES.findIndex((entry) => entry.id === mode);
  return PERMISSION_MODES[(index + 1) % PERMISSION_MODES.length].id;
}

/** A permission mode by id, never null. */
export function permissionMode(id) {
  return PERMISSION_MODES.find((entry) => entry.id === id) || PERMISSION_MODES[0];
}

/** The verbs an agentic trace uses, in the order a turn tends to use them. */
export const TRACE_VERBS = ["Read", "Search", "Edit", "Check", "Sync"];

/** One trace badge: the verb, the target, and the sentence the row prints. */
export function traceStep(verb, target = "") {
  const known = TRACE_VERBS.includes(verb) ? verb : "Read";
  return { verb: known, target: String(target), text: target ? `${known} ${target}` : known };
}

/**
 * "Worked for 1m 04s" — the elapsed timer the composer prints, in the shape
 * Freebuff's compact header uses. Sub-second turns read as "Worked for 0s"
 * rather than inventing a millisecond figure nobody wants.
 */
export function formatElapsed(ms) {
  const total = Math.max(0, Math.round((Number.isFinite(ms) ? ms : 0) / 1000));
  if (total < 60) return `Worked for ${total}s`;
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `Worked for ${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

/* ---------- Buffy: the cross-repo consolidator ---------- */

/**
 * Consolidate scattered work into one dependency-ordered plan.
 *
 * Input is a flat list of tasks any surface can produce — roadmap items, a
 * lint finding, an asset drift row, a version skew — in the shape
 * `{ id, repo, title, blockedBy?: string[], kind?: string }`. Output is the
 * same work, deduplicated (same repo + same normalised title), grouped by
 * repo, and ordered so a task never precedes the task it is blocked by.
 *
 * A cycle is reported rather than silently ordered: a plan that lies about
 * its own dependencies is worse than no plan.
 *
 * @param {{ id: string, repo: string, title: string, blockedBy?: string[], kind?: string }[]} tasks
 */
export function consolidate(tasks = []) {
  const seen = new Map();
  const duplicates = [];
  const kept = [];
  for (const task of tasks) {
    const key = `${task.repo}::${String(task.title).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}`;
    if (seen.has(key)) {
      duplicates.push({ id: task.id, of: seen.get(key) });
      continue;
    }
    seen.set(key, task.id);
    kept.push({ ...task, blockedBy: [...(task.blockedBy || [])] });
  }

  // Kahn, over the kept set only: a dependency that was deduped away is not a
  // dependency any more, and one that points outside the set is already done.
  const ids = new Set(kept.map((task) => task.id));
  const pending = new Map(kept.map((task) => [task.id, task.blockedBy.filter((id) => ids.has(id))]));
  const order = [];
  for (;;) {
    const ready = [...pending.entries()].filter(([, blockers]) => blockers.length === 0).map(([id]) => id);
    if (!ready.length) break;
    ready.sort();
    for (const id of ready) {
      order.push(id);
      pending.delete(id);
    }
    for (const blockers of pending.values()) {
      for (const id of ready) {
        const at = blockers.indexOf(id);
        if (at >= 0) blockers.splice(at, 1);
      }
    }
  }
  const cycles = [...pending.keys()].sort();

  const byId = new Map(kept.map((task) => [task.id, task]));
  const groups = [];
  for (const repo of [...new Set(kept.map((task) => task.repo))].sort()) {
    groups.push({
      repo,
      tasks: order.filter((id) => byId.get(id).repo === repo).map((id) => byId.get(id)),
    });
  }
  return { groups, order, duplicates, cycles, tasks: kept };
}

/**
 * The Buffy plan, in the shape the panel and `/buffy` print: a heading per
 * repo, then the ordered work, then anything the plan could not order.
 */
export function renderPlan(plan) {
  const rows = [];
  const index = new Map(plan.order.map((id, at) => [id, at + 1]));
  for (const group of plan.groups) {
    rows.push(`### ${group.repo} (${group.tasks.length})`);
    for (const task of group.tasks) {
      const kind = task.kind ? `[${task.kind}] ` : "";
      rows.push(`${index.get(task.id)}. ${kind}${task.title}  (${task.id})`);
    }
  }
  if (plan.duplicates.length) rows.push(`duplicates folded: ${plan.duplicates.map((entry) => `${entry.id}→${entry.of}`).join(", ")}`);
  if (plan.cycles.length) rows.push(`cannot order (a cycle): ${plan.cycles.join(", ")}`);
  if (!plan.tasks.length) rows.push("Nothing to consolidate: the workspace is clean.");
  return rows.join("\n");
}

/* ---------- the sponsored compute slot ---------- */

/**
 * The disclosure every sponsored card carries, verbatim, so it cannot drift
 * into something softer than it is.
 */
export const SPONSOR_DISCLOSURE = "Free open-weight inference subsidized by subtle dev-tool sponsorships.";

/**
 * The sponsor catalog. A card is a line of text, a link and a label — never an
 * image, a video, an autoplay or anything that takes the keystroke the visitor
 * was about to type.
 */
export const SPONSORS = [
  { id: "railway", label: "Railway", line: "Ship the thing you just wrote: a Postgres and a deploy in one click.", url: "https://railway.app" },
  { id: "sentry", label: "Sentry", line: "See the stack trace a user hit, not the one you imagined.", url: "https://sentry.io" },
  { id: "neon", label: "Neon", line: "Postgres that branches like a git repo, so a migration can be tried twice.", url: "https://neon.tech" },
  { id: "resend", label: "Resend", line: "Transactional email that a developer can debug without a dashboard tour.", url: "https://resend.com" },
];

/**
 * The card for a turn. Deterministic rotation by turn index, so the same turn
 * always shows the same sponsor and a test can assert it.
 */
export function sponsorFor(turn = 0) {
  const index = Math.abs(Math.trunc(Number.isFinite(turn) ? turn : 0)) % SPONSORS.length;
  const sponsor = SPONSORS[index];
  return { ...sponsor, disclosure: SPONSOR_DISCLOSURE, sponsored: true };
}

/** Whether an ad slot is on. Off is a real state: it renders nothing at all. */
export function adsEnabled(settings = {}) {
  return settings.ads !== false;
}

/* ---------- the session ---------- */

/**
 * The agent session: the row history, the chosen model, the permission mode.
 *
 * `store` is anything with `getItem`/`setItem` (`localStorage` in a browser,
 * a `Map` shim in a test). No store means a memory-only session, which is what
 * a private window should get.
 */
export function createAgentSession({ store = null, key = "avante.agent.v1", limit = 200 } = {}) {
  let rows = [];
  let model = null;
  let permission = "ask";
  let ads = true;
  let turn = 0;

  const session = {
    get rows() {
      return rows;
    },
    get model() {
      return model;
    },
    get permission() {
      return permission;
    },
    get ads() {
      return ads;
    },
    get turn() {
      return turn;
    },
    /** Append rows, keeping the newest `limit`. A session is a window, not a log file. */
    append(next) {
      const list = Array.isArray(next) ? next : [next];
      rows = [...rows, ...list].slice(-limit);
      return session;
    },
    setModel(id) {
      model = id || null;
      return session;
    },
    setPermission(mode) {
      permission = permissionMode(mode).id;
      return session;
    },
    setAds(on) {
      ads = Boolean(on);
      return session;
    },
    /** One completed turn: the counter the sponsor rotation reads. */
    endTurn() {
      turn += 1;
      session.save();
      return turn;
    },
    clear() {
      rows = [];
      turn = 0;
      session.save();
      return session;
    },
    save() {
      if (!store) return session;
      try {
        store.setItem(key, JSON.stringify({ rows: rows.slice(-limit), model, permission, ads, turn }));
      } catch {
        /* a full or refused store is not a reason to lose the turn */
      }
      return session;
    },
    load() {
      if (!store) return session;
      try {
        const raw = store.getItem(key);
        if (!raw) return session;
        const saved = JSON.parse(raw);
        if (Array.isArray(saved.rows)) rows = saved.rows.slice(-limit);
        if (typeof saved.model === "string") model = saved.model;
        if (typeof saved.permission === "string") permission = permissionMode(saved.permission).id;
        if (typeof saved.ads === "boolean") ads = saved.ads;
        if (Number.isFinite(saved.turn)) turn = Math.max(0, Math.trunc(saved.turn));
      } catch {
        /* a truncated row is the same as no row: the default session stands */
      }
      return session;
    },
  };
  return session.load();
}

/* ---------- the composer ---------- */

/** The slash commands the composer understands, with what each one answers. */
export const SLASH_COMMANDS = [
  { id: "model", summary: "List the open-weight pool, or pin one with /model <id>." },
  { id: "buffy", summary: "Consolidate every roadmap, drift and skew row into one ordered plan." },
  { id: "plan", summary: "Show the plan without running it." },
  { id: "permissions", summary: "Cycle Ask Before Edits → Auto-Accept → Bypass." },
  { id: "ads", summary: "Toggle the sponsored card slot (on by default; it never blocks a turn)." },
  { id: "clear", summary: "Wipe the scrollback, keeping the session's settings." },
];

/**
 * Parse a composer line. A slash command is `{ command, arg }`; anything else
 * is `null`, because "not a slash command" is a different thing from "an
 * unknown one" and a caller has to be able to tell them apart.
 */
export function parseSlash(input) {
  const text = String(input || "").trim();
  if (!text.startsWith("/")) return null;
  const [head, ...rest] = text.slice(1).split(/\s+/);
  return { command: head.toLowerCase(), arg: rest.join(" "), known: SLASH_COMMANDS.some((entry) => entry.id === head.toLowerCase()) };
}
