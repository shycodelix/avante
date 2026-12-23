/* R-305/R-307: adapter for the whole vendored ISC d3-timer part.
   No vendor code enters Avante's MIT source tree. */
import { now, timer } from "../../../vendor/d3-timer/src/index.js";

export const D3_TIMER = Object.freeze({
  repo: "https://github.com/d3/d3-timer",
  pin: "9791611274aa7ab05f2a1015b27e4a0aa7181284",
  version: "3.0.2",
  licence: "ISC",
  sourcePath: "vendor/d3-timer/src/index.js",
});

/** Elapsed milliseconds from the vendored clock. */
export function nowMs() {
  return now();
}

/**
 * Schedule one timer on the vendored clock. The callback receives elapsed
 * milliseconds. Invalid inputs are rejected instead of coerced.
 */
export function startTimer(callback, delay = 0, time = now()) {
  if (typeof callback !== "function") {
    throw new Error("timer: callback must be a function");
  }
  if (typeof delay !== "number" || !Number.isFinite(delay) || delay < 0) {
    throw new Error("timer: delay must be a non-negative finite number");
  }
  if (typeof time !== "number" || !Number.isFinite(time)) {
    throw new Error("timer: time must be a finite number");
  }
  return timer(callback, delay, time);
}
