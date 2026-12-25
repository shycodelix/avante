/* R-357/R-359: adapter for the whole vendored MIT bezier-easing part.
   No vendor code enters Avante's MIT source tree. */
import bezier from "../../../vendor/bezier-easing/src/index.js";

export const BEZIER_EASING = Object.freeze({
  repo: "https://github.com/gre/bezier-easing",
  pin: "6b423c61f5d7c4464061afc724cd951b7c22cae2",
  version: "3.2.0",
  licence: "MIT",
  sourcePath: "vendor/bezier-easing/src/index.js",
});

/**
 * Build a CSS cubic-bezier easing function.
 * All four control values must be finite; x1 and x2 must lie in [0, 1].
 * The returned function clamps an input outside [0, 1] to 0 or 1.
 */
export function createCubicBezier(x1, y1, x2, y2) {
  const points = [x1, y1, x2, y2];
  if (!points.every((value) => typeof value === "number" && Number.isFinite(value))) {
    throw new Error("bezier-easing: control points must be finite numbers");
  }
  if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) {
    throw new Error("bezier-easing: x control points must be in [0, 1]");
  }
  return bezier(x1, y1, x2, y2);
}
