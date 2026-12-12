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
