/* R-536: adapter for the whole vendored MIT quick-lru part; no vendor code in MIT source. */
import QuickLRU from "../../../vendor/quick-lru/index.js";

export const createBoundedCache = (maxSize) => new QuickLRU({ maxSize });
