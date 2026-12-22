/* ---------------------------------------------------------------------------
   d3-quadtree adapter for deterministic Kanda nearest-point queries.

   d3/d3-quadtree stays whole in `vendor/d3-quadtree` (ISC, pin
   3dcc6fa10198186ad60e7460c56190c37b45863d). This adapter validates points,
   copies them before calling the vendor, and returns a plain point or null.
   No vendor file is copied into MIT source.
   --------------------------------------------------------------------------- */

import { quadtree } from "../../../vendor/d3-quadtree/src/index.js";

export const QUADTREE = Object.freeze({
  repo: "https://github.com/d3/d3-quadtree",
  pin: "3dcc6fa10198186ad60e7460c56190c37b45863d",
  version: "3.0.2",
  licence: "ISC",
  sourcePath: "vendor/d3-quadtree/src/index.js",
});

function point(value, where) {
  if (!Array.isArray(value) || value.length !== 2 || !value.every(Number.isFinite)) {
    throw new Error(`quadtree: ${where} must be a pair of finite numbers`);
  }
  return [value[0], value[1]];
}

/**
 * Find the nearest point to `target`. Each point is `[x, y]`. Input arrays and
 * points are never mutated. `options.maxDistance` limits the search; a
 * negative or non-finite limit is rejected. Returns a new point or null.
 */
export function nearestPoint(points, target, options = {}) {
  if (!Array.isArray(points)) {
    throw new Error("quadtree: points must be an array");
  }
  const center = point(target, "target");
  const maxDistance = options.maxDistance === undefined ? Infinity : options.maxDistance;
  if (typeof maxDistance !== "number" || Number.isNaN(maxDistance) || maxDistance < 0) {
    throw new Error("quadtree: maxDistance must be a non-negative number");
  }
  const copy = points.map((value, index) => point(value, `points[${index}]`));
  if (copy.length === 0) return null;
  const tree = quadtree().x((d) => d[0]).y((d) => d[1]).addAll(copy);
  const found = tree.find(center[0], center[1], maxDistance);
  return found ? [found[0], found[1]] : null;
}
