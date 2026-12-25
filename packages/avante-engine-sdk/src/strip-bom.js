/* Pass 54: adapter for the whole vendored MIT strip-bom part; no vendor code in MIT source. */
import stripBomBase from "../../../vendor/strip-bom/index.js";

export const stripBom = (value) => stripBomBase(String(value ?? ""));
