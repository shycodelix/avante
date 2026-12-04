"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Focus goes back where it came from when an overlay closes.
 *
 * An overlay that takes focus and never returns it drops a keyboard reader at
 * the top of the document, which on a long page means scrolling back to the
 * header. The trigger is passed in rather than read from
 * `document.activeElement`: a dialog's own autofocus runs before this effect,
 * and a Safari click does not focus a button at all.
 */
export function useReturnFocus(open: boolean, trigger: RefObject<HTMLElement | null>): void {
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      return;
    }

    if (!wasOpen.current) return;
    wasOpen.current = false;

    // The overlay unmounts in this commit, so focus lands on the next frame.
    const frame = window.requestAnimationFrame(() => {
      trigger.current?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [open, trigger]);
}
