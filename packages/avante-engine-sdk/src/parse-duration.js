/* Adapter for the whole MIT parse-duration part in vendor/parse-duration.
   No vendor file is copied into this source tree. */
import parse from "../../../vendor/parse-duration/index.js";

/** A human duration as milliseconds, or null when it has no readable duration. */
export function parseDuration(value, format = "ms") {
  const ms = parse(String(value ?? ""), format);
  return Number.isFinite(ms) ? ms : null;
}
