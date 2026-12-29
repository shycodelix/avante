/* R-606: adapter for the whole vendored MIT devalue v6.0.4 repository.
   No vendored code is copied here. The pinned source stays in vendor/devalue. */

import { parse, stringify } from "../../../vendor/devalue/src/index.js";

export const DEALUE_PROVENANCE = Object.freeze({
  package: "devalue",
  version: "6.0.4",
  commit: "924d7fbc28232196468c80b67a741bfcf79915d4",
  licence: "MIT",
  licenseSha256: "e399db7e952e45cae84f1b53d72ba8dbad2daaa7ab8cd1f0ab72fea5ab73b225",
});

/** Serialize transferable JS state (Map, Set, Date, cycles, typed arrays, ...). */
export function stringifyState(value, reducers, options) {
  return stringify(value, reducers, options);
}

/** Revive state written by stringifyState. Malformed input throws. */
export function parseState(serialized, revivers, options) {
  return parse(serialized, revivers, options);
}

function isJsonTree(value, seen) {
  const type = typeof value;
  if (value === null || type === "string" || type === "boolean") return true;
  if (type === "number") return Number.isFinite(value) && !Object.is(value, -0);
  if (type !== "object" || seen.has(value)) return false;
  const proto = Object.getPrototypeOf(value);
  if (Array.isArray(value)) {
    if (proto !== Array.prototype || Object.getOwnPropertySymbols(value).length !== 0) return false;
    const names = Object.getOwnPropertyNames(value);
    if (names.length !== value.length + 1) return false;
    seen.add(value);
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, index);
      if (!descriptor || !descriptor.enumerable || !("value" in descriptor) || !isJsonTree(descriptor.value, seen)) return false;
    }
    return true;
  }
  // Own accessors and callable hooks are rejected by descriptors below, without reading them.
  if (proto !== Object.prototype || "toJSON" in proto) return false;
  if (Object.getOwnPropertySymbols(value).length !== 0) return false;
  const names = Object.getOwnPropertyNames(value);
  const keys = Object.keys(value);
  if (names.length !== keys.length || keys.includes("__proto__")) return false;
  seen.add(value);
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor) || !isJsonTree(descriptor.value, seen)) return false;
  }
  return true;
}

/**
 * Deep clone one JSON state value with exactly the old JSON.parse(JSON.stringify)
 * result. Plain JSON trees travel through vendored devalue; every non-JSON or
 * aliasing case keeps the old JSON semantics through the fallback. That keeps
 * -0, NaN, Infinity, undefined keys/items, Date, BigInt, cycles, accessors,
 * shared references and __proto__ behavior unchanged.
 */
export function cloneJsonState(value) {
  if (isJsonTree(value, new Set())) return parse(stringify(value));
  return JSON.parse(JSON.stringify(value));
}
