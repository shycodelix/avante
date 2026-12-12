/* ---------------------------------------------------------------------------
   @avante/motion — the engine's motion layer, in one import.

   A surface that wants the house motion imports this and nothing else: the
   springs, the reveal, the guard and the budget. There is no second copy of any
   of it, and `scripts/check-motion.mjs` fails a commit that hand-rolls one.
   --------------------------------------------------------------------------- */

export {
  REFERENCE_DURATIONS,
  REFERENCE_EASE,
  REFERENCE_SPRINGS,
  SPRINGS,
  SPRING_PAIRS,
  SCALES,
  SCALE_FACTORS,
  scaledSpring,
  springCss,
  springDuration,
  springOf,
  springPair,
  springTokens,
  springValue,
  gsapSpring,
  linearEasing,
} from "./easing.js";

export { REDUCED_MOTION_QUERY, motionAllowed, prefersReduced, revealStyles } from "./guard.js";

export {
  FRAME_BUDGET_MS,
  createFrameSampler,
  factorsFor,
  medianFrameMs,
  pickScale,
  scaleWithinBudget,
} from "./budget.js";

export { Reveal, observeOnce, staggerDelay, staggerStyle, wordMark, wordStyle } from "./reveal.js";

export { FOLLOWER_CSS, routeDelay, routeTransition, sharedTitle, useCursorFollower } from "./follower.js";

/** The stylesheet that makes `Reveal` animate: one file, one place. */
export const REVEAL_CSS = `
.av-reveal [data-reveal] {
  opacity: 0;
  transform: translate3d(0, var(--reveal-distance, 12px), 0);
  transition:
    opacity var(--av-reveal-duration, 420ms) var(--av-reveal-ease, cubic-bezier(0.22, 1, 0.36, 1)),
    transform var(--av-reveal-duration, 420ms) var(--av-reveal-ease, cubic-bezier(0.22, 1, 0.36, 1));
  transition-delay: var(--reveal-delay, 0ms);
  will-change: opacity, transform;
}

.av-reveal[data-shown="yes"] [data-reveal] {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}

/* Reduced motion: settled, not hidden, and no transition to remove. */
@media (prefers-reduced-motion: reduce) {
  .av-reveal [data-reveal],
  .av-reveal[data-shown="yes"] [data-reveal] {
    opacity: 1;
    transform: none;
    transition: none;
  }
}
`;
