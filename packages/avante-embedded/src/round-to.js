/* Pass 51: adapter for the whole vendored MIT round-to part; no vendor code in MIT source. */
import { roundTo as roundToBase } from "../../../vendor/round-to/index.js";

export const roundTo = (value, precision = 0) => roundToBase(Number(value), precision);
