/* Pass 97: adapter for the whole vendored MIT parse-ms part; no vendor code in MIT source. */
import parseMilliseconds from "../../../vendor/parse-ms/index.js";

/** Format elapsed milliseconds for the tool-call timer; carries 60 rounded seconds into minutes. */
export function formatTimer(ms) {
  const raw = Number(ms);
  const total = Math.max(0, Math.round(Number.isFinite(raw) && raw >= 0 ? raw : 0));
  if (total < 1000) return `${total}ms`;
  const seconds = total / 1000;
  if (seconds < 60) return `${seconds.toFixed(seconds < 10 ? 1 : 0)}s`;
  const parts = parseMilliseconds(total);
  let minutes = parts.days * 1440 + parts.hours * 60 + parts.minutes;
  let rest = Math.round(parts.seconds + parts.milliseconds / 1000);
  if (rest === 60) {
    minutes += 1;
    rest = 0;
  }
  return `${minutes}m ${String(rest).padStart(2, "0")}s`;
}
