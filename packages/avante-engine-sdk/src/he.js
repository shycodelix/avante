/* Adapter for the whole MIT he part in vendor/he. */

import { decode } from "../../../vendor/he/src/he.mjs";

/** Decode named and numeric HTML character references; unknown references stay literal. */
export function decodeHtmlEntities(value) {
  return decode(String(value ?? ""));
}
