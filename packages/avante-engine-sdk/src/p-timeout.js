/* Adapter for the whole MIT sindresorhus/p-timeout part in vendor/p-timeout.
   No vendor code is copied into MIT source. */
import pTimeoutBase from "../../../vendor/p-timeout/index.js";

/** Reject after milliseconds when the promise does not settle first, keeping the label message. */
export function withTimeout(promise, ms, label) {
  const milliseconds = Math.max(1, Number(ms) || 1);
  return pTimeoutBase(promise, { milliseconds, message: `${label} timed out after ${milliseconds}ms` });
}
