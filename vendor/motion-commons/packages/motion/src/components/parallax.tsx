"use client";

import type { CSSProperties, ReactNode } from "react";
import { useReducedMotion } from "../hooks/use-reduced-motion.js";
import {
  useScrollProgress,
  type ScrollAnchor,
} from "../hooks/use-scroll-progress.js";

export interface ParallaxProps {
  children: ReactNode;
  /** Total travel in px across the scroll range. Defaults to 160. */
  distance?: number;
  /** Direction of travel. Defaults to "y". */
  axis?: "x" | "y";
  /** Reverse the travel direction. Defaults to false. */
  reverse?: boolean;
  start?: ScrollAnchor;
  end?: ScrollAnchor;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Moves content against the scroll direction. */
export function Parallax({
  children,
  distance = 160,
  axis = "y",
  reverse = false,
  start,
  end,
  disabled,
  className,
  style,
}: ParallaxProps) {
  const { ref, progress } = useScrollProgress<HTMLDivElement>({ start, end, disabled });
  const reduced = useReducedMotion();
  const travel = reduced ? 0 : reverse ? -distance / 2 : distance / 2;
  const offset = (0.5 - progress) * 2 * travel;

  return (
    <div
      ref={ref}
      className={["hf-parallax", className].filter(Boolean).join(" ")}
      style={
        {
          ...style,
          "--hf-px": axis === "x" ? `${offset}px` : "0px",
          "--hf-py": axis === "y" ? `${offset}px` : "0px",
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}
