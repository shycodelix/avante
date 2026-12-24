/* Pass 42: adapter for the whole vendored MIT slash part; no vendor code in MIT source. */
import slashBase from "../../../vendor/slash/index.js";
export const slashPath = (value) => slashBase(String(value ?? ""));
