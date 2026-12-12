/* ---------------------------------------------------------------------------
   The reveal, and the stagger index.

   One IntersectionObserver per host, disconnected the moment it fires: a work
   row that has already played does not replay when it scrolls past again, which
   is the difference between a reveal and a twitch. The element is a React
   component here because every surface on the engine is React, and the observer
   is a plain function beside it so a non-React host can use it too.
   --------------------------------------------------------------------------- */

import { useEffect, useRef, useState } from "react";
import { motionAllowed } from "./guard.js";
import { factorsFor } from "./budget.js";

/** The observer, alone: calls `onReveal` once when `node` first comes into view. */
export function observeOnce(node, onReveal, { rootMargin = "-12% 0px -12% 0px", threshold = 0.1 } = {}) {
  if (!node) return () => {};
  if (typeof IntersectionObserver === "undefined") {
    onReveal();
    return () => {};
  }
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        onReveal();
        io.disconnect();
      }
    },
    { rootMargin, threshold }
  );
  io.observe(node);
  return () => io.disconnect();
}

/**
 * The delay for the `index`-th child of a staggered group, in ms. The stagger is
 * capped so the tenth row is not still arriving a second after the first, and
 * scaled by the surface's motion scale.
 */
export function staggerDelay(index, { step = 55, scale = "balanced", cap = 8 } = {}) {
  const factor = factorsFor(scale).stagger;
  const slot = Math.min(Math.max(0, index), cap);
  return Math.round(slot * step * factor);
}

/**
 * A reveal wrapper: a `div` that holds its children at the start style until the
 * group is in view, then plays each child in with `staggerDelay`. `as` lets a
 * caller keep the semantic element. Under reduced motion the children are
 * rendered settled on the first paint — not hidden, not waiting.
 */
export function Reveal({
  as: Tag = "div",
  children,
  scale = "balanced",
  step = 55,
  distance = 12,
  className = "",
  ...rest
}) {
  const host = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!motionAllowed(scale)) {
      setShown(true);
      return undefined;
    }
    return observeOnce(host.current, () => setShown(true));
  }, [scale]);

  const allowed = motionAllowed(scale);
  const style = shown || !allowed
    ? undefined
    : { "--reveal-distance": `${Math.round(distance * factorsFor(scale).distance)}px` };

  return (
    <Tag ref={host} className={`av-reveal ${className}`.trim()} data-shown={shown ? "yes" : "no"} style={style} {...rest}>
      {children}
    </Tag>
  );
}

/** The delay for one child, as a CSS custom property a stylesheet can read. */
export function staggerStyle(index, options) {
  return { "--reveal-i": index, "--reveal-delay": `${staggerDelay(index, options)}ms` };
}

/* ---------------------------------------------------------------------------
   The word rows.

   A broken-word row plays in word by word — on load, and again when it scrolls
   back into view, because a statement the reader left and returned to is read
   again. A word may carry an inline mark (a colon, a parenthetical, an
   asterisk): the mark is its own span with its own smaller offset and a delay
   one step behind its word, which is how the reference floats `(` and `)` next
   to a word instead of setting them inside it. Under reduced motion — or at
   scale `none` — every word is at its final state on the first paint.
   --------------------------------------------------------------------------- */

/**
 * One word of a row: `{ text, mark?, alt? }`. `mark` is the inline punctuation
 * that travels a half-step behind the word; `alt` sets the word in the
 * alternate cut (the italic serif the reference drops into its sentences).
 */
export function wordMark(word) {
  if (typeof word === "string") return { text: word };
  return { text: String(word?.text ?? ""), mark: word?.mark, alt: Boolean(word?.alt) };
}

/**
 * The inline style for the `index`-th word of a row. `--i` is the stagger slot
 * (capped by the scale's stagger factor through `staggerDelay`); a mark reads
 * `--mark-delay` instead, one step later and on a shorter travel.
 */
export function wordStyle(index, { scale = "balanced", step = 55 } = {}) {
  return {
    "--i": index,
    "--word-delay": `${staggerDelay(index, { step, scale })}ms`,
    "--mark-delay": `${staggerDelay(index, { step, scale }) + Math.round(step * 0.5 * factorsFor(scale).stagger)}ms`,
  };
}


