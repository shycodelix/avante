/* R-322/R-324: adapter for the whole vendored ISC d3-color part.
   No vendor code enters Avante's MIT source tree. */
import { color } from "../../../vendor/d3-color/src/index.js";

export const D3_COLOR = Object.freeze({
  repo: "https://github.com/d3/d3-color",
  pin: "67b05a924a85e79016254dbbd5ddccc46f51edc6",
  version: "3.1.1",
  licence: "ISC",
  sourcePath: "vendor/d3-color/src/index.js",
});

/** Normalize a CSS colour string to a deterministic lowercase #rrggbb value. */
export function normalizeHex(input) {
  if (typeof input !== "string") {
    throw new Error("color: input must be a non-empty string");
  }
  const text = input.trim();
  if (!text) {
    throw new Error("color: input must be a non-empty string");
  }
  const parsed = color(text);
  if (!parsed || !Number.isFinite(parsed.r) || !Number.isFinite(parsed.g) || !Number.isFinite(parsed.b) || parsed.opacity !== 1) {
    throw new Error(`color: cannot parse ${JSON.stringify(text)}`);
  }
  return parsed.formatHex();
}
