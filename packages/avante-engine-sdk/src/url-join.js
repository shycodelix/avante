/* Adapter for the whole MIT url-join part in vendor/url-join.
   No vendor code is copied into MIT source. */
import urlJoin from "../../../vendor/url-join/lib/url-join.js";

/* url-join treats every '&' as a query separator, including one inside the
   configured base path. Protect the first part's literal ampersands while the
   vendor normalizes the join, then put the exact bytes back so a path like
   /r&d stays /r&d and an existing %26 is untouched. */
const AMP_SENTINEL = "\uE000";

/** Join URL parts with one slash and normalize the result. */
export function joinUrl(...parts) {
  const list = Array.isArray(parts[0]) ? parts[0] : parts;
  if (typeof list[0] !== "string" || !list[0].includes("&")) return urlJoin(...parts);
  let sentinel = AMP_SENTINEL;
  while (list.some((value) => typeof value === "string" && value.includes(sentinel))) sentinel += AMP_SENTINEL;
  const protectedFirst = list[0].replaceAll("&", sentinel);
  const joined = Array.isArray(parts[0])
    ? urlJoin([protectedFirst, ...list.slice(1)])
    : urlJoin(protectedFirst, ...list.slice(1));
  return joined.replaceAll(sentinel, "&");
}
