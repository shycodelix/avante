/* ---------------------------------------------------------------------------
   d3-polygon adapters for deterministic Kanda polygon measurements.

   d3/d3-polygon stays whole in `vendor/d3-polygon` (ISC, pin
   cde6c67cb8e8638b3f77219c4316f38457937d34). This adapter validates points,
   copies them before calling the vendor, and returns plain numbers or points.
   No vendor file is copied into MIT source.
   --------------------------------------------------------------------------- */

import {
  polygonArea,
  polygonCentroid,
  polygonContains,
  polygonHull,
  polygonLength,
} from "../../../vendor/d3-polygon/src/index.js";

export const POLYGON = Object.freeze({
  repo: "https://github.com/d3/d3-polygon",
  pin: "cde6c67cb8e8638b3f77219c4316f38457937d34",
  version: "3.0.2",
  licence: "ISC",
  sourcePath: "vendor/d3-polygon/src/index.js",
});

function pointOf(value, name) {
  if (!Array.isArray(value) || value.length < 2 || !Number.isFinite(value[0]) || !Number.isFinite(value[1])) {
    throw new Error(`polygon: ${name} must be a finite [x, y] point`);
  }
  return [value[0], value[1]];
}

function ringOf(points, name = "points", min = 3) {
  if (!Array.isArray(points) || points.length < min) {
    throw new Error(`polygon: ${name} must contain at least ${min} points`);
  }
  return points.map((value, index) => pointOf(value, `${name}[${index}]`));
}

/** Signed-area magnitude, perimeter and centroid of a simple ring. */
export function polygonMetrics(points) {
  const copy = ringOf(points);
  const centroid = polygonCentroid(copy);
  return Object.freeze({
    area: Math.abs(polygonArea(copy)),
    length: polygonLength(copy),
    centroid: Object.freeze([centroid[0], centroid[1]]),
  });
}

/** Convex hull points in vendor order; input points are never mutated. */
export function polygonHullOf(points) {
  const copy = ringOf(points, "points", 1);
  return Object.freeze(polygonHull(copy).map(([x, y]) => Object.freeze([x, y])));
}

/** Point-in-ring test for a simple ring. */
export function polygonContainsPoint(points, point) {
  const copy = ringOf(points);
  return polygonContains(copy, pointOf(point, "point"));
}
