/* Adapter for the whole MIT url-join part in vendor/url-join.
   No vendor code is copied into MIT source. */
import urlJoin from "../../../vendor/url-join/lib/url-join.js";

/** Join URL parts with one slash and normalize the result. */
export function joinUrl(...parts) {
  return urlJoin(...parts);
}
