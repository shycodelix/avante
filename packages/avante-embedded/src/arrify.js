/* Adapter for the whole MIT arrify part in vendor/arrify. */

import arrify from "../../../vendor/arrify/index.js";

/** A list for any value: arrays stay, iterables spread, scalars wrap, null and undefined are empty. */
export function asArray(value) {
  return arrify(value);
}
