/* R-373/R-375: adapter for the whole vendored ISC point-geometry part.
   No vendor code enters Avante's MIT source tree. */
import Point from "../../../vendor/point-geometry/index.js";

export const POINT_GEOMETRY = Object.freeze({
  repo: "https://github.com/mapbox/point-geometry",
  pin: "6e13572084dd07d5f038e6073985d1bffb2fee7d",
  version: "1.1.0",
  licence: "ISC",
  sourcePath: "vendor/point-geometry/index.js",
});

function finite(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`point-geometry: ${label} must be a finite number`);
  }
  return value;
}

function pointInput(point, label) {
  if (!point || typeof point !== "object") {
    throw new Error(`point-geometry: ${label} must be an object with finite x and y`);
  }
  return { x: finite(point.x, `${label} x`), y: finite(point.y, `${label} y`) };
}

function plain(point) {
  return Object.freeze({ x: point.x, y: point.y });
}

/** Make a 2D point from finite coordinates. */
export function createPoint(x, y) {
  return new Point(finite(x, "x"), finite(y, "y"));
}

/** Rotate a {x, y} point around the origin; the input object is untouched. */
export function rotatePoint(point, angle) {
  const p = pointInput(point, "point");
  finite(angle, "angle");
  return plain(new Point(p.x, p.y).rotate(angle));
}

/** Add an offset to a {x, y} point; the input object is untouched. */
export function translatePoint(point, dx, dy) {
  const p = pointInput(point, "point");
  finite(dx, "dx");
  finite(dy, "dy");
  return plain(new Point(p.x, p.y).add(new Point(dx, dy)));
}

/** Euclidean distance between two {x, y} points. */
export function distanceBetween(a, b) {
  const pa = pointInput(a, "a");
  const pb = pointInput(b, "b");
  return new Point(pa.x, pa.y).dist(new Point(pb.x, pb.y));
}
