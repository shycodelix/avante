/* packages/motion — the measured easings and the primitives that use them.
   Every timing here is a row of packages/editorial/REFERENCE-TOKENS.md; the
   motion gate rejects anything else. All motion is transform/opacity, and all
   of it passes through one reduced-motion guard: `reduced()` reads the OS
   preference, `motionAllowed(scale)` folds in the desk's Low/Balanced/High/
   Ultra/auto setting, and `guarded()` collapses a primitive to its end state
   when motion is off. */

export const EASINGS = Object.freeze({
  reveal: "cubic-bezier(0.16, 1, 0.3, 1)",
  word: "cubic-bezier(0.22, 1, 0.36, 1)",
  paren: "cubic-bezier(0.4, 0, 0.2, 1)",
  underline: "cubic-bezier(0.65, 0, 0.35, 1)",
  route: "ease-out",
  cursor: "cubic-bezier(0.16, 1, 0.3, 1)",
});

export const DURATIONS = Object.freeze({
  reveal: 600,
  word: 700,
  wordStagger: 45,
  paren: 300,
  underline: 350,
  route: 400,
  cursor: 250,
});

/* Motion scale: Low / Balanced / High / Ultra, plus auto from capability.
   Ultra = no frame cap, full devicePixelRatio, every primitive on. */
export const MOTION_SCALES = Object.freeze(["low", "balanced", "high", "ultra", "auto"]);

export function capabilityScale(env = {}) {
  const dpr = env.devicePixelRatio ?? (typeof window !== "undefined" ? window.devicePixelRatio : 1);
  const cores = env.cores ?? (typeof navigator !== "undefined" ? navigator.hardwareConcurrency : 4);
  if (dpr >= 2 && cores >= 8) return "ultra";
  if (cores >= 4) return "high";
  return "balanced";
}

export function resolveScale(scale, env) {
  if (!MOTION_SCALES.includes(scale)) return capabilityScale(env);
  return scale === "auto" ? capabilityScale(env) : scale;
}

/* The one guard. `scale` is already resolved; `prefersReduced` is the OS flag. */
export function motionAllowed(scale, prefersReduced = false) {
  if (prefersReduced) return false;
  return scale !== "low";
}

export function prefersReducedMotion(win) {
  const w = win || (typeof window !== "undefined" ? window : null);
  return Boolean(w?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
}

/* What a primitive should actually run: off → instant end state. */
export function guarded(scale, prefersReduced, primitive) {
  const allowed = motionAllowed(scale, prefersReduced);
  const spec = PRIMITIVES[primitive] || PRIMITIVES.reveal;
  if (!allowed) return { duration: 1, easing: spec.easing, offsetY: 0, stagger: 0 };
  const factor = scale === "ultra" ? 1 : scale === "high" ? 1 : scale === "balanced" ? 0.75 : 0.5;
  return {
    duration: Math.round(spec.duration * factor),
    easing: spec.easing,
    offsetY: spec.offsetY ?? 14,
    stagger: Math.round((spec.stagger || 0) * factor),
  };
}

export const PRIMITIVES = Object.freeze({
  reveal: Object.freeze({ duration: DURATIONS.reveal, easing: EASINGS.reveal, offsetY: 14 }),
  word: Object.freeze({ duration: DURATIONS.word, easing: EASINGS.word, offsetY: 18, stagger: DURATIONS.wordStagger }),
  paren: Object.freeze({ duration: DURATIONS.paren, easing: EASINGS.paren, offsetY: 0 }),
  underline: Object.freeze({ duration: DURATIONS.underline, easing: EASINGS.underline, offsetY: 0 }),
  route: Object.freeze({ duration: DURATIONS.route, easing: EASINGS.route, offsetY: 8 }),
  cursor: Object.freeze({ duration: DURATIONS.cursor, easing: EASINGS.cursor, offsetY: 0 }),
});

/* One-shot IntersectionObserver reveal: transform + opacity only, never
   height/width/margin/top. Returns a disconnect function. */
export function revealOnView(el, { scale = "high", prefersReduced = false, onIn } = {}) {
  if (!el || typeof IntersectionObserver === "undefined") {
    onIn?.();
    return () => {};
  }
  const spec = guarded(scale, prefersReduced, "reveal");
  el.style.transitionProperty = "transform, opacity";
  el.style.transitionDuration = `${spec.duration}ms`;
  el.style.transitionTimingFunction = spec.easing;
  el.style.opacity = "0";
  el.style.transform = `translateY(${spec.offsetY}px)`;
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      el.style.opacity = "";
      el.style.transform = "";
      onIn?.();
    },
    { threshold: 0.15 },
  );
  io.observe(el);
  return () => io.disconnect();
}

/* Cursor-following preview: transform only, eased by the `cursor` token. */
export function cursorFollower(el, { scale = "high", prefersReduced = false } = {}) {
  if (!el) return () => {};
  const spec = guarded(scale, prefersReduced, "cursor");
  el.style.transitionProperty = "transform";
  el.style.transitionDuration = `${spec.duration}ms`;
  el.style.transitionTimingFunction = spec.easing;
  el.style.willChange = "transform";
  let raf = 0;
  const move = (x, y) => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    });
  };
  return { move, destroy: () => cancelAnimationFrame(raf) };
}
