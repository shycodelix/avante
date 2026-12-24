/* Pass 46: adapter for the whole vendored MIT string-truncate part; no vendor code in MIT source. */
import { truncate } from "../../../vendor/string-truncate/index.js";

export const truncateText = (value, length, options = {}) => truncate(String(value ?? ""), length, options);
