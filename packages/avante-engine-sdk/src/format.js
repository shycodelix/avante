/* ---------------------------------------------------------------------------
   d3-format adapter for deterministic Kanda event number formatting.

   d3/d3-format stays whole in `vendor/d3-format` (ISC, pin
   36eed1a337bac2e38b5b4d70cf7cb127f5de554f). This adapter validates the
   value and specifier, uses the default locale, and returns a plain string.
   No vendor file is copied into MIT source.
   --------------------------------------------------------------------------- */

import { format } from "../../../vendor/d3-format/src/index.js";

export const D3_FORMAT = Object.freeze({
  repo: "https://github.com/d3/d3-format",
  pin: "36eed1a337bac2e38b5b4d70cf7cb127f5de554f",
  version: "3.1.3",
  licence: "ISC",
  sourcePath: "vendor/d3-format/src/index.js",
});

/**
 * Format one finite number with a d3-format specifier using the default
 * locale. The value is never changed and the global default locale is not
 * set. Non-finite values and non-string specifiers are rejected.
 */
export function formatNumber(value, spec = "") {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error("format: value must be a finite number");
  }
  if (typeof spec !== "string") {
    throw new Error("format: spec must be a string");
  }
  return format(spec)(value);
}
