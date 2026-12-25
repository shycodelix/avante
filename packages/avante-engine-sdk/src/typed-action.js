/* ---------------------------------------------------------------------------
   One typed Ava action from a model reply.

   The CLI agent path (`scripts/ava-agent.mjs`) used to read a model's free text
   with hand-written JSON checks. This module uses the separate MIT part
   microsoft/TypeChat kept whole in `vendor/typechat` (see its
   AVANTE-PROVENANCE.md) with a small validator for the five tool actions.
   TypeChat extracts the JSON object, validates the action shape and asks the
   replay model once for a repaired candidate; the same ISC jsonrepair part
   from R-209 supplies that repair. No upstream file is copied into MIT source.
   --------------------------------------------------------------------------- */

import { createJsonTranslator } from "../../../vendor/typechat/dist/esm/typechat.js";
import { error, success } from "../../../vendor/typechat/dist/esm/result.js";
import { jsonrepair } from "../../../vendor/jsonrepair/lib/esm/index.js";

export const TOOL_ACTION_SCHEMA = `export interface ToolAction {
  tool: "read_file" | "list_dir" | "write_file" | "run" | "browser";
  args: Record<string, string | number | boolean>;
}`;

/** Required arguments for each tool action; extra scalar arguments pass through. */
export const TOOL_ACTION_REQUIRED = Object.freeze({
  read_file: Object.freeze(["path"]),
  list_dir: Object.freeze(["path"]),
  write_file: Object.freeze(["path", "text"]),
  run: Object.freeze(["command"]),
  browser: Object.freeze(["code"]),
});

/** Validate one parsed object as a typed tool action. */
export function validateToolAction(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return error("a tool action must be an object");
  if (typeof value.tool !== "string" || !Object.hasOwn(TOOL_ACTION_REQUIRED, value.tool)) {
    return error(`unknown tool: ${String(value.tool)}`);
  }
  if (!value.args || typeof value.args !== "object" || Array.isArray(value.args)) {
    return error(`tool ${value.tool} needs an args object`);
  }
  for (const key of TOOL_ACTION_REQUIRED[value.tool]) {
    const field = value.args[key];
    if (field === undefined || field === null) return error(`tool ${value.tool} needs args.${key}`);
    if (!["string", "number", "boolean"].includes(typeof field)) return error(`tool ${value.tool} args.${key} must be a scalar`);
  }
  return success({ tool: value.tool, args: value.args });
}

const validator = {
  getSchemaText: () => TOOL_ACTION_SCHEMA,
  getTypeName: () => "ToolAction",
  validate: validateToolAction,
};

const TOOL_TAG = /<tool\s+name=["']([a-z0-9_]+)["']\s*>([\s\S]*?)<\/tool>/i;

function firstObject(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  return start >= 0 && end > start ? text.slice(start, end + 1) : "";
}

/**
 * Turn a model reply into one typed tool action.
 *
 * Returns `{ text, toolCalls, reason }`: `text` is the prose left after a tool
 * tag, `toolCalls` is empty when the reply is prose or fails validation, and
 * `reason` names why a candidate was rejected. Never throws.
 */
export async function translateToolAction(text = "") {
  const raw = String(text ?? "");
  const tag = TOOL_TAG.exec(raw);
  let candidate = raw;
  let prose = raw;
  if (tag) {
    const payload = (tag[2] || "{}").trim() || "{}";
    candidate = `{"tool":${JSON.stringify(tag[1])},"args":${payload}}`;
    prose = raw.replace(TOOL_TAG, "").trim();
  }
  if (!firstObject(candidate)) return { text: prose, toolCalls: [], reason: "no JSON action in the reply" };
  let attempts = 0;
  const replay = {
    async complete() {
      attempts += 1;
      if (attempts === 1) return success(candidate);
      try {
        return success(jsonrepair(firstObject(candidate)));
      } catch (failure) {
        return error(String(failure?.message || failure));
      }
    },
  };
  const translator = createJsonTranslator(replay, validator);
  translator.attemptRepair = true;
  const result = await translator.translate(raw);
  if (!result.success) return { text: tag ? prose : raw, toolCalls: [], reason: result.message };
  return {
    text: tag ? prose : "",
    toolCalls: [{ id: "call-1", name: result.data.tool, args: result.data.args, typed: true }],
  };
}
