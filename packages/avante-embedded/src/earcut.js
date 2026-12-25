/* ---------------------------------------------------------------------------
   Earcut adapters for deterministic Kanda polygon triangulation.

   mapbox/earcut stays whole in `vendor/earcut` (ISC, pin
   90f0e763296627bc61213999a7595b5ee0492144). This adapter validates the
   caller's ring and holes, copies the arrays before calling the vendor, and
   returns triangle vertex indices. No vendor file is copied into MIT source.
   --------------------------------------------------------------------------- */

import earcut from "../../../vendor/earcut/src/earcut.js";

export const EARCUT = Object.freeze({
  repo: "https://github.com/mapbox/earcut",
  pin: "90f0e763296627bc61213999a7595b5ee0492144",
  version: "3.3.0",
  licence: "ISC",
  sourcePath: "vendor/earcut/src/earcut.js",
});

const listOf = (value, name) => {
  if (value == null) return null;
  if (typeof value === "string" || typeof value[Symbol.iterator] !== "function") {
    throw new TypeError(`earcut: ${name} must be an array or array-like of numbers`);
  }
  const list = Array.from(value, Number);
  if (list.length === 0) throw new Error(`earcut: ${name} must not be empty`);
  return list;
};

/**
 * Triangulate one polygon ring with optional hole start indices.
 * Coordinates are flat numbers in 2D (x, y) or 3D (x, y, z) order.
 */
export function triangulatePolygon(coordinates, holes = null, dimensions = 2) {
  if (!Number.isInteger(dimensions) || dimensions < 2 || dimensions > 3) {
    throw new Error("earcut: dimensions must be 2 or 3");
  }
  const flat = listOf(coordinates, "coordinates");
  if (flat.length % dimensions !== 0) {
    throw new Error(`earcut: coordinates length must be a multiple of ${dimensions}`);
  }
  if (flat.length / dimensions < 3) throw new Error("earcut: a ring needs at least 3 vertices");
  if (flat.some((value) => !Number.isFinite(value))) throw new Error("earcut: coordinates must be finite");
  const vertexCount = flat.length / dimensions;
  let holeList = null;
  if (holes != null) {
    holeList = listOf(holes, "holes");
    let previous = 0;
    for (const index of holeList) {
      if (!Number.isInteger(index) || index <= previous || index >= vertexCount) {
        throw new Error("earcut: hole indices must be increasing integers inside the ring");
      }
      previous = index;
    }
  }
  const result = earcut(flat.slice(), holeList ? holeList.slice() : null, dimensions);
  if (!Array.isArray(result) || result.length % 3 !== 0) {
    throw new Error("earcut: vendor returned a malformed triangle list");
  }
  return result;
}
