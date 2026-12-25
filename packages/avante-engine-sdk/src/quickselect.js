/* R-349/R-351: adapter for the whole vendored ISC quickselect part.
   No vendor code enters Avante's MIT source tree. */
import quickselect from "../../../vendor/quickselect/index.js";

export const QUICKSELECT = Object.freeze({
  repo: "https://github.com/mourner/quickselect",
  pin: "c26429fd0a6f7b63b48a269e04748c34e8c0c5f4",
  version: "3.0.0",
  licence: "ISC",
  sourcePath: "vendor/quickselect/index.js",
});

const defaultCompare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Return the k-th smallest item from a copy of the supplied items.
 * The input array order is never changed. k is a zero-based integer index.
 */
export function selectKth(items, k, compare = defaultCompare) {
  if (!Array.isArray(items)) {
    throw new Error("quickselect: items must be an array");
  }
  if (!Number.isInteger(k) || k < 0 || k >= items.length) {
    throw new Error("quickselect: k must be an integer index inside items");
  }
  if (typeof compare !== "function") {
    throw new Error("quickselect: compare must be a function");
  }
  const copy = items.slice();
  quickselect(copy, k, 0, copy.length - 1, compare);
  return copy[k];
}
