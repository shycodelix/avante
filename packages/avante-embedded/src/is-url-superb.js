/* Adapter for the whole MIT is-url-superb part in vendor/is-url-superb. */

import isUrlSuperb from "../../../vendor/is-url-superb/index.js";

/** A well-formed absolute http(s) URL; non-http schemes and malformed text are not links. */
export function isHttpUrl(value) {
  const text = String(value ?? "").trim();
  if (!/^https?:\/\//i.test(text)) return false;
  return isUrlSuperb(text);
}
