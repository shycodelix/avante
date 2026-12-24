/* Pass 55: adapter for the whole vendored MIT strip-final-newline part; no vendor code in MIT source. */
import stripFinalNewlineBase from "../../../vendor/strip-final-newline/index.js";

export const stripFinalNewline = (value) => stripFinalNewlineBase(String(value ?? ""));
