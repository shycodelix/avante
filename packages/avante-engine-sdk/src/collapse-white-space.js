/* Pass 47: adapter for the whole vendored MIT collapse-white-space part; no vendor code in MIT source. */
import { collapseWhiteSpace } from "../../../vendor/collapse-white-space/index.js";

export const collapseWhitespace = (value, options = { trim: true }) => collapseWhiteSpace(String(value ?? ""), options);
