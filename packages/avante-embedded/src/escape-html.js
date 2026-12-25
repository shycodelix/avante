/* Pass 38: adapter for the whole vendored MIT escape-html part; no vendor code in MIT source. */
import escapeHtmlString from "../../../vendor/escape-html/index.js";
export const escapeHtml = (value) => escapeHtmlString(String(value ?? ""));
