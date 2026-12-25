/* Pass 45: adapter for the whole vendored MIT word-wrap part; no vendor code in MIT source. */
import wrap from "../../../vendor/word-wrap/index.js";

/** Soft-wrap normalized whitespace-delimited words, allowing long words intact. */
export function wrapWords(value, width) {
  const text = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!text) return [""];
  // Vendor treats ZWSP as a break; captions historically retain it inside words.
  if (text.includes("\u200B")) {
    const lines = [];
    for (const word of text.split(" ")) {
      const last = lines.at(-1);
      if (last && last.length + 1 + word.length <= width) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    return lines;
  }
  return wrap(text, { width, indent: "", newline: "\n", trim: true }).split("\n");
}
