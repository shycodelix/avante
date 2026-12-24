/* Adapter for the whole MIT normalize-newline part in vendor/normalize-newline. */

import normalizeNewlineBase from "../../../vendor/normalize-newline/index.js";

/** Normalize CRLF in a string or Uint8Array to LF; other input is converted to text first. */
export function normalizeNewline(value) {
  if (typeof value === "string" || value instanceof Uint8Array) return normalizeNewlineBase(value);
  return normalizeNewlineBase(String(value ?? ""));
}
