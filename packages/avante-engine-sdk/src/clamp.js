/* Pass 48: adapter for the whole vendored MIT clamp part; no vendor code in MIT source. */
import clampBase from "../../../vendor/clamp/index.js";

export const clamp = (value, low, high) => clampBase(value, low, high);
