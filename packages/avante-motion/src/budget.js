/* ---------------------------------------------------------------------------
   The frame budget.

   The scale a surface animates at is not a taste: it is what the device has
   proved it can hold. `pickScale` answers from a device profile and, when a
   caller has measurements, from the frame times those measurements recorded —
   the same rule the Open World's governor uses, applied to motion.
   --------------------------------------------------------------------------- */

import { SCALES, SCALE_FACTORS } from "./easing.js";

/** The default target: 60 fps holds a 16.67 ms frame, and 14 ms leaves slack. */
export const FRAME_BUDGET_MS = 14;

/** A device profile is the same shape `@avante-engine`'s `device.js` reports. */
export function pickScale({ refresh = 60, cores = 4, memoryGb = 4, mobile = false } = {}) {
  // A phone at 60 is the common case and is fine at balanced; a phone at 120 is
  // not automatically cheaper to animate, so refresh only promotes a desktop.
  if (mobile && refresh < 120) return cores >= 8 ? "balanced" : "low";
  if (refresh >= 120 && cores >= 8) return "ultra";
  if (refresh >= 120) return "high";
  if (cores >= 8 && memoryGb >= 8) return "high";
  return "balanced";
}

/** The midpoint of a list of frame times, in ms. Sorted in place on a copy. */
export function medianFrameMs(samples) {
  const list = (Array.isArray(samples) ? samples : []).filter((value) => Number.isFinite(value) && value > 0);
  if (!list.length) return null;
  const sorted = [...list].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * The scale to run at, from what the frames actually took. `auto` walks down
 * from the profile's choice when the median overruns the budget and never walks
 * up on its own — an animation that climbed back after one good second is the
 * flapping governor this exists to avoid.
 */
export function scaleWithinBudget(profile, samples, { budgetMs = FRAME_BUDGET_MS } = {}) {
  const start = pickScale(profile);
  const median = medianFrameMs(samples);
  if (median === null) return { scale: start, median: null, reason: "no samples yet" };
  const index = SCALES.indexOf(start);
  let scale = start;
  if (median > budgetMs) {
    // One rung down per overrun: the caller feeds it the next window again.
    scale = SCALES[Math.max(0, index - 1)];
    return { scale, median, reason: `${Math.round(median * 10) / 10} ms median over the ${budgetMs} ms budget` };
  }
  return { scale, median, reason: `${Math.round(median * 10) / 10} ms median holds` };
}

/** The multipliers for a scale, defaulting to balanced for an unknown id. */
export function factorsFor(scale) {
  return SCALE_FACTORS[scale] || SCALE_FACTORS.balanced;
}

/**
 * A sampler a surface can pour `performance.now()` deltas into. It keeps the
 * last `window` frames and answers the scale question on demand, so nothing has
 * to hold a rAF loop open just to measure.
 */
export function createFrameSampler({ window: size = 60, budgetMs = FRAME_BUDGET_MS } = {}) {
  const frames = [];
  return {
    /** Record one frame's duration in ms. */
    push(ms) {
      if (!Number.isFinite(ms) || ms <= 0) return;
      frames.push(ms);
      while (frames.length > size) frames.shift();
    },
    get size() {
      return frames.length;
    },
    median() {
      return medianFrameMs(frames);
    },
    /** The scale the last window supports, walked down from `scale`. */
    advise(scale) {
      const median = medianFrameMs(frames);
      if (median === null) return { scale, median: null, reason: "no samples yet" };
      const index = SCALES.indexOf(scale);
      if (index < 0) return { scale: "balanced", median, reason: "unknown scale" };
      if (median > budgetMs && index > 0) {
        return { scale: SCALES[index - 1], median, reason: `${Math.round(median * 10) / 10} ms median over budget` };
      }
      return { scale, median, reason: `${Math.round(median * 10) / 10} ms median holds` };
    },
    reset() {
      frames.length = 0;
    },
  };
}
