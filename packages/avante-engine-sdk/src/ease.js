/* R-314/R-316: adapter for the whole vendored BSD-3-Clause d3-ease part.
   No vendor code enters Avante's MIT source tree. */
import { easeCubicInOut } from "../../../vendor/d3-ease/src/index.js";

export const D3_EASE = Object.freeze({
  repo: "https://github.com/d3/d3-ease",
  pin: "4a37057588130cd791ebaaaf079f1a8f9be2b88e",
  version: "3.0.2",
  licence: "BSD-3-Clause",
  sourcePath: "vendor/d3-ease/src/index.js",
});

/** Cubic ease-in-out on a finite progress value; invalid inputs are rejected. */
export function cubicInOut(t) {
  if (typeof t !== "number" || !Number.isFinite(t)) {
    throw new Error("ease: t must be a finite number");
  }
  return easeCubicInOut(t);
}
