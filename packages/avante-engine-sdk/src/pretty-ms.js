/* Adapter for the whole MIT pretty-ms part in vendor/pretty-ms.
   No vendor code is copied into MIT source. */
import prettyMilliseconds from "../../../vendor/pretty-ms/index.js";

/** Compact relative duration with the coarse rail style: `8h`, `3d`, `30d`. */
export function compactDuration(milliseconds) {
  return prettyMilliseconds(milliseconds, { compact: true, hideYear: true });
}
