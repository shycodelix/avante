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