"use client";

import { useEffect, useState } from "react";

/** Show one panel at a time: fade the outgoing layer fully out before the
    incoming layer is mounted visually. No two headlines share the space. */
export function useHardSwap(target: number) {
  const [shown, setShown] = useState(target);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (target === shown) {
      setVisible(true);
      return;
    }
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setShown(target);
      setVisible(true);
      return;
    }
    setVisible(false);
    const id = window.setTimeout(() => {
      setShown(target);
      setVisible(true);
    }, 190);
    return () => window.clearTimeout(id);
  }, [target, shown]);

  return { shown, visible };
}
