/* Pass 53: adapter for the whole vendored MIT is-finite part; no vendor code in MIT source. */
import isFiniteBase from "../../../vendor/is-finite/index.js";

export const isFiniteNumber = (value) => isFiniteBase(value);
