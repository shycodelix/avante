/* ---------------------------------------------------------------------------
   Avante Engine — motion, as a scale rather than a habit.

   Every duration, curve and stagger in the product comes from here. A component
   that types `transition: 0.3s ease` is a component that will disagree with the
   next one, so the lint fails it and this module is the way out.

   The idea is the one Transitions.dev sells, written from scratch: a small set
   of named movements, each with a reason. No snippet from that library is
   copied — its licence allows use in a product but not redistribution, and it
   is not on our allowed list, so we took the shape and wrote the values.
   --------------------------------------------------------------------------- */

import { MOTION } from "./tokens.js";

export const DURATION = MOTION.duration;
export const EASING = MOTION.easing;
export const STAGGER = MOTION.stagger;

/** The properties that are cheap to animate. Anything else is a layout thrash. */
export const SAFE_PROPERTIES = Object.freeze(["transform", "opacity", "color", "background-color", "border-color", "box-shadow", "filter"]);

/**
 * A transition string from tokens: `transition("transform", "base", "standard")`
 * → `transform 180ms cubic-bezier(0.2, 0, 0, 1)`.
 */
export function transition(property = "transform", duration = "base", easing = "standard", delay = 0) {
  if (!(duration in DURATION)) throw new Error(`motion: no duration "${duration}"`);
  if (!(easing in EASING)) throw new Error(`motion: no easing "${easing}"`);
  const head = `${property} ${DURATION[duration]}ms ${EASING[easing]}`;
  return delay ? `${head} ${delay}ms` : head;
}

/** A stagger delay for the nth item of a list: `staggerDelay(3)` → 120. */
export function staggerDelay(index, step = "base") {
  if (!(step in STAGGER)) throw new Error(`motion: no stagger "${step}"`);
  return Math.max(0, Math.floor(index)) * STAGGER[step];
}

/**
 * The reduced-motion rule, as a value a component can branch on. The caller
 * passes the media query result, so this module stays free of the DOM.
 */
export function reduced(prefersReducedMotion) {
  return prefersReducedMotion
    ? { duration: DURATION.instant, easing: EASING.standard, transition: "none" }
    : { duration: DURATION.base, easing: EASING.standard, transition: transition("transform", "base", "standard") };
}

/** True when a transition string names a property that is safe to animate. */
export function isSafeTransition(value) {
  const property = String(value).trim().split(/\s+/)[0];
  return SAFE_PROPERTIES.includes(property);
}
