/* R-413/R-415: adapter for the whole vendored MIT dequal part.
   No vendor code enters Avante's MIT source tree. */
import { dequal } from "../../../vendor/dequal/src/index.js";

export const DEQUAL = Object.freeze({
  repo: "https://github.com/lukeed/dequal",
  pin: "37c21f675c1f538f2d4b63ebf19a161411e7a5fd",
  version: "2.0.3",
  licence: "MIT",
  sourcePath: "vendor/dequal/src/index.js",
});

/** Structural equality for plain objects, arrays, maps, sets, dates and typed views. */
export function deepEqual(a, b) {
  return dequal(a, b);
}
