/* Adapter for the whole MIT html-escaper part in vendor/html-escaper.
   No vendor code is copied into MIT source. */
import { escape } from "../../../vendor/html-escaper/esm/index.js";

/** Escape &, <, >, double quote and apostrophe with the old HTML map. */
export function escapeHtmlText(value) {
  return escape(String(value ?? ""));
}
