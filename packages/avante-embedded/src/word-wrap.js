/* Pass 45: adapter for the whole vendored MIT word-wrap part; no vendor code in MIT source. */
import wrap from "../../../vendor/word-wrap/index.js";

/** Wrap text to lines no wider than width, without splitting words. */
export function wrapWords(value, width) {
  const text = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!text) return [""];
  return wrap(text, { width, indent: "", newline: "\n", trim: true }).split("\n");
}
