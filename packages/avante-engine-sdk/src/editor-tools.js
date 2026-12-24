/* ---------------------------------------------------------------------------
   Ava's editor-control tools for Avante Engine.

   Shape studied from the whole vendor repos Unity-MCP (Apache-2.0, link 55)
   and AICommand (Unlicense, link 57); unreal-engine-mcp (link 56) was notes
   only because it had no licence. No vendor code is copied here.

   The rules this module enforces:
   1. Every tool has a fixed id, a domain, a small typed argument list and a
      hard safe limit; unknown tools and arguments are refused by name.
   2. Read-only tools are `alone` on the Ava authority ladder. File-changing
      tools go through `classify()` from authority.js, and then always need
      exactly one explicit confirmation — even when the ladder says `alone`
      (the one-confirm rule). A ladder `ask` does not become two prompts.
   3. Paths stay inside an allowed project folder; `..`, absolute paths and
      unknown extensions are refused. Script/file content is capped.
   4. Applying a confirmed plan consumes its token once: the same plan cannot
      be replayed to make a second change.
   --------------------------------------------------------------------------- */

import { classify } from "./authority.js";
import { cutTextAt } from "./text-cut.js";

export const EDITOR_TOOL_VERSION = 1;

export const EDITOR_SAFE_LIMITS = Object.freeze({
  maxObjects: 256,
  maxNameLength: 64,
  maxPathLength: 160,
  maxContentBytes: 32768,
  maxCoordinate: 1000000,
  maxStringLength: 512,
});

const ALLOWED_ROOTS = Object.freeze(["assets/", "scripts/", "scenes/"]);
const ALLOWED_EXTENSIONS = Object.freeze([".json", ".js", ".mjs", ".txt", ".md", ".glb", ".gltf", ".png"]);
const NAME_RE = /^[a-z][a-z0-9-]{0,63}$/;

const tools = [
  {
    id: "editor.list", domain: "scene", writesFiles: false, kind: "check",
    summary: "List objects in the running editor session.",
    params: [],
  },
  {
    id: "editor.inspect", domain: "scene", writesFiles: false, kind: "check",
    summary: "Inspect one object by id.",
    params: [{ name: "id", kind: "string", required: true }],
  },
  {
    id: "editor.select", domain: "scene", writesFiles: false, kind: "check",
    summary: "Select one object in the editor.",
    params: [{ name: "id", kind: "string", required: true }],
  },
  {
    id: "editor.createObject", domain: "scene", writesFiles: true, kind: "edit",
    summary: "Create one scene object from an asset id (file change, one confirm).",
    params: [
      { name: "id", kind: "string", required: true },
      { name: "asset", kind: "string", required: true },
      { name: "x", kind: "number", required: true },
      { name: "y", kind: "number", required: true },
      { name: "z", kind: "number", required: true },
    ],
  },
  {
    id: "editor.moveObject", domain: "scene", writesFiles: true, kind: "edit",
    summary: "Move one scene object to a point (file change, one confirm).",
    params: [
      { name: "id", kind: "string", required: true },
      { name: "x", kind: "number", required: true },
      { name: "y", kind: "number", required: true },
      { name: "z", kind: "number", required: true },
    ],
  },
  {
    id: "editor.deleteObject", domain: "scene", writesFiles: true, kind: "delete",
    summary: "Delete one scene object (file change, one confirm; asks if not ours).",
    params: [{ name: "id", kind: "string", required: true }],
  },
  {
    id: "editor.writeFile", domain: "asset", writesFiles: true, kind: "edit",
    summary: "Write a text asset or script under assets/, scripts/ or scenes/ (file change, one confirm).",
    params: [
      { name: "path", kind: "string", required: true },
      { name: "content", kind: "string", required: true },
    ],
  },
  {
    id: "editor.saveScene", domain: "scene", writesFiles: true, kind: "edit",
    summary: "Save the editor scene under scenes/<name>.json (file change, one confirm).",
    params: [{ name: "name", kind: "string", required: true }],
  },
  {
    id: "editor.play", domain: "runtime", writesFiles: false, kind: "check",
    summary: "Start play mode in the running editor (no file write).",
    params: [],
  },
  {
    id: "editor.pause", domain: "runtime", writesFiles: false, kind: "check",
    summary: "Pause play mode in the running editor (no file write).",
    params: [],
  },
  {
    id: "editor.stop", domain: "runtime", writesFiles: false, kind: "check",
    summary: "Stop play mode in the running editor (no file write).",
    params: [],
  },
];

/** The editor tool list. */
export const EDITOR_TOOLS = Object.freeze(tools.map((tool) => Object.freeze({ ...tool, params: Object.freeze(tool.params.map((param) => Object.freeze(param))) })));
export const EDITOR_TOOL_LIST = EDITOR_TOOLS;

export function editorToolById(id) {
  return EDITOR_TOOLS.find((tool) => tool.id === id) || null;
}

export function isSafeEditorPath(path) {
  if (typeof path !== "string" || path.length === 0 || path.length > EDITOR_SAFE_LIMITS.maxPathLength) return false;
  if (!ALLOWED_ROOTS.some((prefix) => path.startsWith(prefix))) return false;
  if (!/^[A-Za-z0-9_./-]+$/.test(path) || path.includes("\\") || path.startsWith("/") || /^[a-zA-Z]:/.test(path)) return false;
  const parts = path.split("/");
  if (parts.some((part) => part === ".." || part === "." || part === "" || part.startsWith("."))) return false;
  if (parts[0] === "scenes" && parts.length !== 2) return false;
  if (!ALLOWED_EXTENSIONS.some((ext) => path.toLowerCase().endsWith(ext))) return false;
  return true;
}

function validateEditorArgs(tool, args) {
  const errors = [];
  if (args === null || typeof args !== "object" || Array.isArray(args)) return ["args must be an object"];
  const known = new Set(tool.params.map((param) => param.name));
  for (const key of Object.keys(args)) if (!known.has(key)) errors.push(`\`${key}\` is not a parameter of ${tool.id}`);
  const checked = {};
  for (const param of tool.params) {
    const value = args[param.name];
    if (value === undefined || value === null) {
      if (param.required) errors.push(`${tool.id} needs ${param.name}`);
      continue;
    }
    if (param.kind === "number") {
      if (typeof value !== "number" || !Number.isFinite(value)) errors.push(`${tool.id} ${param.name} takes a finite number`);
      else if (Math.abs(value) > EDITOR_SAFE_LIMITS.maxCoordinate) errors.push(`${tool.id} ${param.name} exceeds safe coordinate limit`);
      else checked[param.name] = value;
    } else if (param.kind === "bool") {
      if (typeof value !== "boolean") errors.push(`${tool.id} ${param.name} takes a boolean`);
      else checked[param.name] = value;
    } else {
      if (typeof value !== "string" || value.length === 0) errors.push(`${tool.id} ${param.name} takes a non-empty string`);
      else if (value.length > EDITOR_SAFE_LIMITS.maxStringLength) errors.push(`${tool.id} ${param.name} is too long`);
      else checked[param.name] = value;
    }
  }
  if (!errors.length) {
    if (tool.id === "editor.createObject") {
      if (!NAME_RE.test(checked.id)) errors.push("editor.createObject id must match ^[a-z][a-z0-9-]{0,63}$");
      if (!NAME_RE.test(checked.asset.replace(/\./g, "-"))) errors.push("editor.createObject asset must be a dotted lowercase id");
    }
    if (["editor.inspect", "editor.select", "editor.moveObject", "editor.deleteObject"].includes(tool.id) && !NAME_RE.test(checked.id)) {
      errors.push(`${tool.id} id must match ^[a-z][a-z0-9-]{0,63}$`);
    }
    if (tool.id === "editor.writeFile") {
      if (!isSafeEditorPath(checked.path)) errors.push("editor.writeFile path must stay under assets/, scripts/ or scenes/ with an allowed extension");
      else {
        const bytes = new TextEncoder().encode(checked.content).length;
        if (bytes > EDITOR_SAFE_LIMITS.maxContentBytes) errors.push(`editor.writeFile content is ${bytes} bytes, over the ${EDITOR_SAFE_LIMITS.maxContentBytes} byte limit`);
      }
    }
    if (tool.id === "editor.saveScene" && !NAME_RE.test(checked.name)) errors.push("editor.saveScene name must match ^[a-z][a-z0-9-]{0,63}$");
  }
  return errors.length ? errors : checked;
}

/**
 * Plan one editor action. `table` is the authority ladder (`registry/authority.json`).
 * The plan never mutates anything. A valid plan says the authority rung, its
 * rule, whether it changes files, and how many confirmations it needs.
 */
export function planEditorAction(id, args = {}, { table, owns = true, lines = 0, actor = "ava" } = {}) {
  const tool = editorToolById(id);
  if (!tool) return { ok: false, tool: id, errors: [`unknown editor tool \`${id}\``] };
  const checked = validateEditorArgs(tool, args);
  if (Array.isArray(checked)) return { ok: false, tool: id, errors: checked };
  if (!table) return { ok: false, tool: id, errors: ["authority table is required (pass registry/authority.json)"] };
  let decision;
  try {
    decision = classify({ kind: tool.kind, owns, lines, reversible: true }, table);
  } catch (error) {
    return { ok: false, tool: id, errors: [String(error.message || error)] };
  }
  const writesFiles = tool.writesFiles === true;
  const requiresConfirm = writesFiles || decision.rung === "ask";
  const summary = `${tool.id} (${Object.entries(checked).map(([k, v]) => `${k}=${typeof v === "string" && v.length > 32 ? `${cutTextAt(v, 32)}…` : v}`).join(", ") || "no args"})`;
  return {
    ok: true,
    tool: id,
    version: EDITOR_TOOL_VERSION,
    args: checked,
    writesFiles,
    rung: decision.rung,
    rule: decision.rule,
    gap: decision.gap,
    decision,
    requiresConfirm,
    confirmations: requiresConfirm ? 1 : 0,
    confirmId: requiresConfirm ? `${id}:${actor}:${JSON.stringify(checked).length}` : null,
    summary,
    notice: decision.text,
  };
}

/** In-memory editor adapter. It stands in for Unity/Godot; no external process. */
export function createEditorSession({ objects = [], files = {} } = {}) {
  const state = {
    objects: new Map(objects.map((object) => [object.id, structuredClone(object)])),
    files: new Map(Object.entries(files)),
    selected: null,
    playing: false,
    usedPlans: new Set(),
    mutations: 0,
  };
  return {
    get objects() { return [...state.objects.values()].map((object) => structuredClone(object)); },
    get files() { return Object.fromEntries([...state.files.entries()].sort(([a], [b]) => a.localeCompare(b))); },
    get selected() { return state.selected; },
    get playing() { return state.playing; },
    get mutations() { return state.mutations; },
    get usedPlans() { return state.usedPlans.size; },
    objectCount() { return state.objects.size; },
    _state: state,
  };
}

function planToken(plan) {
  return `${plan.tool}|${plan.confirmId}|${JSON.stringify(plan.args)}`;
}

const runtime = {
  "editor.list": (session) => ({ objects: session.objects }),
  "editor.inspect": (session, args) => {
    const object = session._state.objects.get(args.id);
    if (!object) return { ok: false, error: `no object named ${args.id}` };
    return { ok: true, object: structuredClone(object) };
  },
  "editor.select": (session, args) => {
    if (!session._state.objects.has(args.id)) return { ok: false, error: `no object named ${args.id}` };
    session._state.selected = args.id;
    return { ok: true, selected: args.id };
  },
  "editor.createObject": (session, args) => {
    if (session._state.objects.has(args.id)) return { ok: false, error: `object ${args.id} already exists` };
    if (session._state.objects.size >= EDITOR_SAFE_LIMITS.maxObjects) return { ok: false, error: `object limit ${EDITOR_SAFE_LIMITS.maxObjects} reached` };
    const object = { id: args.id, asset: args.asset, at: [args.x, args.y, args.z] };
    session._state.objects.set(args.id, object);
    session._state.mutations += 1;
    return { ok: true, object: structuredClone(object) };
  },
  "editor.moveObject": (session, args) => {
    const object = session._state.objects.get(args.id);
    if (!object) return { ok: false, error: `no object named ${args.id}` };
    object.at = [args.x, args.y, args.z];
    session._state.mutations += 1;
    return { ok: true, object: structuredClone(object) };
  },
  "editor.deleteObject": (session, args) => {
    if (!session._state.objects.has(args.id)) return { ok: false, error: `no object named ${args.id}` };
    session._state.objects.delete(args.id);
    if (session._state.selected === args.id) session._state.selected = null;
    session._state.mutations += 1;
    return { ok: true, deleted: args.id };
  },
  "editor.writeFile": (session, args) => {
    session._state.files.set(args.path, args.content);
    session._state.mutations += 1;
    return { ok: true, path: args.path, bytes: new TextEncoder().encode(args.content).length };
  },
  "editor.saveScene": (session, args) => {
    const path = `scenes/${args.name}.json`;
    const content = JSON.stringify({ format: "avante.editor-scene", version: 1, objects: session.objects }, null, 2);
    session._state.files.set(path, content);
    session._state.mutations += 1;
    return { ok: true, path, bytes: new TextEncoder().encode(content).length };
  },
  "editor.play": (session) => { session._state.playing = true; return { ok: true, playing: true }; },
  "editor.pause": (session) => { session._state.playing = "paused"; return { ok: true, playing: "paused" }; },
  "editor.stop": (session) => { session._state.playing = false; return { ok: true, playing: false }; },
};

/**
 * Apply a plan with at most one confirmation. Without `confirmed: true` a plan
 * that needs confirmation returns `{ ok: false, needsConfirm: true }` and the
 * session is untouched. Applying the same plan twice is refused.
 */
export function applyEditorAction(plan, { confirmed = false, adapter } = {}) {
  if (!plan || plan.ok !== true) return { ok: false, error: "editor: a valid plan is required" };
  const session = adapter || createEditorSession();
  if (plan.requiresConfirm && confirmed !== true) {
    return {
      ok: false, needsConfirm: true, confirmations: 1,
      confirmId: plan.confirmId, summary: plan.summary,
      error: "one confirmation is required before this editor action changes files",
    };
  }
  const handler = runtime[plan.tool];
  if (!handler) return { ok: false, error: `editor: no runtime for ${plan.tool}` };
  const token = planToken(plan);
  if (session._state.usedPlans.has(token)) return { ok: false, error: "editor: this plan was already applied; one confirm, one change" };
  if (plan.writesFiles) session._state.usedPlans.add(token);
  const result = handler(session, plan.args);
  if (!result?.ok) {
    if (plan.writesFiles) session._state.usedPlans.delete(token);
    return result;
  }
  return { ...result, ok: true, applied: true, rung: plan.rung, rule: plan.rule, confirmations: plan.confirmations };
}

/** Plan then optionally apply in one call. Nothing happens before a valid confirm. */
export function runEditorAction(id, args = {}, { table, adapter, confirmed = false, owns = true, actor = "ava" } = {}) {
  const plan = planEditorAction(id, args, { table, owns, actor });
  if (!plan.ok) return plan;
  const result = applyEditorAction(plan, { confirmed, adapter });
  return { ...result, plan };
}

/** Safe summary of the tool list for a prompt or surface. */
export function describeEditorTools() {
  return EDITOR_TOOLS.map((tool) => `${tool.id} (${tool.domain}, ${tool.writesFiles ? "file change: one confirm" : "read-only"}) — ${tool.summary}`).join("\n");
}
