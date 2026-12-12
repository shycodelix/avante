/* ---------------------------------------------------------------------------
   The easing set.

   Adapted from `anomalyco/rune` (MIT), `crates/rune-motion/src/spring.rs` and
   `tokens.rs`. A Rune spring is `(response, bounce)` for a unit mass:
   ω = 2π / response, ζ = 1 − bounce — the same shape SwiftUI exposes, and the
   reason their buttons feel like buttons.

   Rune solves the spring in closed form and there is no DOM equivalent, so the
   solution is sampled into a CSS `linear()` easing. The point is that every
   site built on the engine settles on the same curve instead of on a dozen
   hand-picked cubic-beziers.
   --------------------------------------------------------------------------- */

/** Rune's motion tokens, verbatim: name → (response seconds, bounce). */
export const SPRINGS = Object.freeze({
  instant: Object.freeze({ response: 0.1, bounce: 0 }),
  snap: Object.freeze({ response: 0.25, bounce: 0 }),
  settle: Object.freeze({ response: 0.3, bounce: 0 }),
  glide: Object.freeze({ response: 0.32, bounce: 0 }),
  reflow: Object.freeze({ response: 0.4, bounce: 0 }),
  morph: Object.freeze({ response: 0.3, bounce: 0.16 }),
  pop: Object.freeze({ response: 0.25, bounce: 0.15 }),
  drift: Object.freeze({ response: 0.85, bounce: 0 }),
  camera: Object.freeze({ response: 1.2, bounce: 0 }),
  lead: Object.freeze({ response: 0.2, bounce: 0 }),
});

const TAU = Math.PI * 2;

/** Unit-mass angular frequency and damping ratio for a token. */
export function springOf(spring) {
  const response = Math.max(0.01, Number(spring?.response) || 0.3);
  const bounce = Math.min(0.9, Math.max(0, Number(spring?.bounce) || 0));
  return { omega: TAU / response, zeta: 1 - bounce };
}

/** The step response at `t` seconds: 0 to 1, a little past 1 when underdamped. */
export function springValue(spring, t) {
  const { omega, zeta } = springOf(spring);
  const at = Math.max(0, Number(t) || 0);
  if (at === 0) return 0;
  if (zeta < 0.999) {
    const damped = omega * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * omega * at) * (Math.cos(damped * at) + ((zeta * omega) / damped) * Math.sin(damped * at));
  }
  if (zeta <= 1.001) {
    // Critically damped: the case every `bounce: 0` token lands on.
    return 1 - Math.exp(-omega * at) * (1 + omega * at);
  }
  const over = omega * Math.sqrt(zeta * zeta - 1);
  return 1 - Math.exp(-zeta * omega * at) * (Math.cosh(over * at) + ((zeta * omega) / over) * Math.sinh(over * at));
}

/** How long a spring takes to be within a thousandth of its target, in ms. */
export function springDuration(spring, { step = 0.001, cap = 2 } = {}) {
  for (let t = step; t <= cap; t += step) {
    if (Math.abs(1 - springValue(spring, t)) < 0.001) return Math.round(t * 1000);
  }
  return Math.round(cap * 1000);
}

/**
 * A CSS `linear()` easing that follows the spring. `samples` is the number of
 * stops; 24 is smooth at a 60 Hz eyeball and still a short string.
 */
export function linearEasing(spring, samples = 24) {
  const duration = springDuration(spring) / 1000;
  const stops = [];
  for (let index = 0; index <= samples; index += 1) {
    const t = (duration * index) / samples;
    const value = index === samples ? 1 : springValue(spring, t);
    stops.push(String(Math.round(value * 1000) / 1000));
  }
  return `linear(${stops.join(", ")})`;
}

/** Everything a CSS transition or animation needs for one token. */
export function springCss(spring, samples = 24) {
  return { ms: springDuration(spring), easing: linearEasing(spring, samples) };
}

/** Every token, resolved once, so a stylesheet and a script cannot disagree. */
export function springTokens(samples = 24) {
  return Object.fromEntries(
    Object.entries(SPRINGS).map(([name, spring]) => [name, springCss(spring, samples)])
  );
}

/** Surfaces do not arrive and leave on the same curve: an exit is the faster half. */
export function springPair(enter, exit) {
  return Object.freeze({ enter, exit });
}

/**
 * A spring as a GSAP tween: GSAP takes the sampled easing as a function and a
 * duration in seconds, and wants progress 0..1, so the function maps back onto
 * the spring's own clock.
 */
export function gsapSpring(spring, samples = 24) {
  const ms = springDuration(spring);
  const duration = ms / 1000;
  return {
    duration,
    ease: (progress) => springValue(spring, Math.max(0, Math.min(1, progress)) * duration),
    css: { duration: `${ms}ms`, easing: linearEasing(spring, samples) },
  };
}

/** Rune's pairing table: the enter and the exit of each named token. */
export const SPRING_PAIRS = Object.freeze({
  instant: springPair({ response: 0.1, bounce: 0 }, { response: 0.1, bounce: 0 }),
  snap: springPair({ response: 0.25, bounce: 0 }, { response: 0.2, bounce: 0 }),
  settle: springPair({ response: 0.3, bounce: 0 }, { response: 0.24, bounce: 0 }),
  reflow: springPair({ response: 0.4, bounce: 0 }, { response: 0.32, bounce: 0 }),
  glide: springPair({ response: 0.32, bounce: 0 }, { response: 0.26, bounce: 0 }),
  morph: springPair({ response: 0.3, bounce: 0.16 }, { response: 0.27, bounce: 0.08 }),
  pop: springPair({ response: 0.25, bounce: 0.15 }, { response: 0.2, bounce: 0.05 }),
  drift: springPair({ response: 0.85, bounce: 0 }, { response: 0.6, bounce: 0 }),
});

/* ---------------------------------------------------------------------------
   The four scales. A surface picks one and multiplies every duration by it, so
   "Low" is not a second animation system — it is the same system, slower or
   faster, and `prefers-reduced-motion` is scale 0 with the transition removed.
   --------------------------------------------------------------------------- */

/** The scale ids, in the order the settings window lists them. */
export const SCALES = Object.freeze(["low", "balanced", "high", "ultra"]);

/** Duration and stagger multipliers per scale. `none` is the reduced state. */
export const SCALE_FACTORS = Object.freeze({
  none: Object.freeze({ duration: 0, stagger: 0, distance: 0 }),
  low: Object.freeze({ duration: 0.7, stagger: 0.6, distance: 0.6 }),
  balanced: Object.freeze({ duration: 1, stagger: 1, distance: 1 }),
  high: Object.freeze({ duration: 1.15, stagger: 1.3, distance: 1.35 }),
  ultra: Object.freeze({ duration: 1.3, stagger: 1.6, distance: 1.7 }),
});

/**
 * A token's CSS for a scale: the same curve, scaled, or removed at `none`.
 *
 * Policy: motion plays for everyone at the picked scale. There is no
 * reduced-motion downgrade and no auto-lowered scale in this module; the
 * `none`/zero entries above are kept only as data for callers that already
 * read them, and nothing here returns them on the visitor's behalf.
 */
export function scaledSpring(name, scale = "balanced", samples = 24) {
  const spring = SPRINGS[name] || SPRINGS.settle;
  const factor = SCALE_FACTORS[scale] || SCALE_FACTORS.balanced;
  if (!factor.duration) return { ms: 0, easing: "linear", duration: "0ms" };
  const css = springCss(spring, samples);
  const ms = Math.round(css.ms * factor.duration);
  return { ms, easing: css.easing, duration: `${ms}ms` };
}


/* ---------------------------------------------------------------------------
   The reference curves, verbatim.

   Read from yanxinzhang.com's bundles on 2026-12-12 (see
   `packages/avante-editorial/REFERENCE-TOKENS.md`): the CSS has no
   cubic-bezier at all, and the JS spring configs carry three curve arrays and
   durations of 200 / 400 / 500 / 800 ms, every spring at bounce 0 except one
   at 0.2. These are copied, not approximated — a surface that wants the
   reference's settling reads them from here.
   --------------------------------------------------------------------------- */

/** The three measured curve arrays, as CSS cubic-bezier. */
export const REFERENCE_EASE = Object.freeze({
  out: "cubic-bezier(0.25, 0.1, 0.35, 1)",
  inOut: "cubic-bezier(0.44, 0, 0.56, 1)",
  snap: "cubic-bezier(0.4, 0, 0.1, 1)",
});

/** The measured durations, in ms: the only four the reference uses. */
export const REFERENCE_DURATIONS = Object.freeze({
  fast: 200,
  base: 400,
  slow: 500,
  long: 800,
});

/**
 * Motion One / Framer-style spring configs, as measured: `{duration, bounce}`
 * is the only spelling the reference uses, so these are the tokens a surface
 * reads when it wants that settling without a spring solver.
 */
export const REFERENCE_SPRINGS = Object.freeze({
  intro: Object.freeze({ duration: 0.4, bounce: 0, delay: 3.5 }),
  appear: Object.freeze({ duration: 0.4, bounce: 0.2, stiffness: 500, damping: 60 }),
  quick: Object.freeze({ duration: 0.2, bounce: 0 }),
  base: Object.freeze({ duration: 0.4, bounce: 0 }),
  slow: Object.freeze({ duration: 0.5, bounce: 0 }),
  scroll: Object.freeze({ duration: 0.4, bounce: 0, stiffness: 100, damping: 20 }),
  settle800: Object.freeze({ duration: 0.8, bounce: 0.3, stiffness: 100, damping: 10, mass: 1 }),
});
