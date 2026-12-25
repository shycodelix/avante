/* Pass 40: adapter for the whole vendored MIT escape-string-regexp part; no vendor code in MIT source. */
import escapeStringRegexpBase from "../../../vendor/escape-string-regexp/index.js";
export const escapeStringRegexp = (value) => escapeStringRegexpBase(String(value ?? ""));
