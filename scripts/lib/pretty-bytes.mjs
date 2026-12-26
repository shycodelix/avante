// @ts-check
/* R-532: one adapter over the vendored MIT pretty-bytes part.
   Binary units match the byte / 1024 budget maths used by the wasm checks. */
import prettyBytes from "../../vendor/pretty-bytes/index.js";

/**
 * Format a non-negative byte count with binary units.
 * @param {number} bytes
 * @returns {string}
 */
export function formatBytes(bytes) {
  return prettyBytes(bytes, { binary: true });
}
