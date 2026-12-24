/* Pass 52: adapter for the whole vendored MIT pad-start part; no vendor code in MIT source. */
import padStartBase from "../../../vendor/pad-start/index.js";

export const padStart = (value, length, fill = "0") => padStartBase(String(value), length, fill);
