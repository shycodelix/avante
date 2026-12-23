/* R-365/R-367: adapter for the whole vendored ISC kdbush part.
   No vendor code enters Avante's MIT source tree. */
import KDBush from "../../../vendor/kdbush/index.js";

export const KDBUSH = Object.freeze({
  repo: "https://github.com/mourner/kdbush",
  pin: "a54aba994dd208665e71875e083407959c5d4617",
  version: "4.1.0",
  licence: "ISC",
  sourcePath: "vendor/kdbush/index.js",
});

function finite(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`kdbush: ${label} must be a finite number`);
  }
  return value;
}

/**
 * Build a static 2D point index from `{x, y}` objects.
 * Input order is preserved: range/within return sorted input indices.
 */
export function createPointIndex(points, nodeSize = 64) {
  if (!Array.isArray(points)) throw new Error("kdbush: points must be an array");
  if (!Number.isInteger(nodeSize) || nodeSize < 2 || nodeSize > 65535) {
    throw new Error("kdbush: nodeSize must be an integer in [2, 65535]");
  }
  const index = new KDBush(points.length, nodeSize);
  for (let slot = 0; slot < points.length; slot += 1) {
    const point = points[slot];
    if (!point || typeof point !== "object") {
      throw new Error(`kdbush: point ${slot} must be an object with finite x and y`);
    }
    index.add(finite(point.x, `point ${slot} x`), finite(point.y, `point ${slot} y`));
  }
  index.finish();
  return Object.freeze({
    size: points.length,
    nodeSize,
    range(minX, minY, maxX, maxY) {
      finite(minX, "minX");
      finite(minY, "minY");
      finite(maxX, "maxX");
      finite(maxY, "maxY");
      if (minX > maxX || minY > maxY) {
        throw new Error("kdbush: range box needs min <= max");
      }
      return index.range(minX, minY, maxX, maxY).slice().sort((a, b) => a - b);
    },
    within(x, y, radius) {
      finite(x, "x");
      finite(y, "y");
      finite(radius, "radius");
      if (radius < 0) throw new Error("kdbush: radius must be >= 0");
      return index.within(x, y, radius).slice().sort((a, b) => a - b);
    },
  });
}
