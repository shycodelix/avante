/* Pass 43: adapter for the whole vendored MIT slugify part; no vendor code in MIT source. */
import slugifyBase from "../../../vendor/slugify/slugify.js";
export const slugifySlug = (value, options = {}) => slugifyBase(String(value ?? ""), options);
