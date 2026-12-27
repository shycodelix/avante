/* Adapter for the whole MIT regex-escape part in vendor/regex-escape.
   No vendor code is copied into MIT source. */
import escape from "../../../vendor/regex-escape/lib/index.js";

/** Escape regex metacharacters so a value matches literally in new RegExp(). */
export function escapeRegexText(value) {
  return escape(String(value ?? ""));
}
