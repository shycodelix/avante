/* Pass 38: adapter for the whole vendored MIT escape-html part.
   No vendor code enters Avante's MIT source tree. */
import escapeHtmlString from "../../../vendor/escape-html/index.js";

export function escapeHtml(value) {
  return escapeHtmlString(String(value ?? ""));
}
