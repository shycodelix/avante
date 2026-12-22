"use client";

import type { CSSProperties, ReactNode } from "react";
import { useInView } from "../hooks/use-in-view.js";
import { useReducedMotion } from "../hooks/use-reduced-motion.js";
import { revealVars, type RevealVariant } from "../lib/effects.js";

type RevealTag = "div" | "span" | "section" | "article" | "h1" | "h2" | "h3" | "p" | "figure" | "li";

export interface RevealProps {
  children: ReactNode;
  /** Direction the content travels from. Defaults to "up". */
  variant?: RevealVariant;
  /** Travel distance in px or any CSS length. Defaults to "1.5rem". */
  distance?: string | number;
  /** Delay before the reveal starts, in ms. */
  delay?: number;
  /** Reveal duration in ms. Defaults to 700. */
  duration?: number;
  /** Reveal only on first entry. Defaults to true. */
  once?: boolean;
  threshold?: number;
  as?: RevealTag;
  className?: string;
  style?: CSSProperties;
}

/** Reveals content when it enters the viewport. */
export function Reveal({
  children,
  variant = "up",
  distance = "1.5rem",
  delay = 0,
  duration = 700,
  once = true,
  threshold = 0,
  as: asTag = "div",
  className,
  style,
}: RevealProps) {
  const { ref, inView } = useInView<HTMLElement>({ threshold, once });
  const reduced = useReducedMotion();
  const Tag = variant === "clip" ? "div" : asTag;
  const classes = ["hf-reveal", variant === "clip" && "hf-reveal--clip", className]
    .filter(Boolean)
    .join(" ");
  const visible = reduced || inView;

  return (
    <Tag
      ref={ref}
      className={classes}
      data-state={visible ? "visible" : "hidden"}
      inert={!visible || undefined}
      aria-hidden={!visible || undefined}
      style={{ ...revealVars(variant, distance, delay, duration), ...style }}
    >
      {/*
        Clip-path must not sit on the observed node (Chromium IntersectionObserver
        treats a fully clipped target as non-intersecting). Apply clip on an inner
        shell for the clip variant only.
      */}
      {variant === "clip" ? <div className="hf-reveal__clip">{children}</div> : children}
    </Tag>
  );
}
