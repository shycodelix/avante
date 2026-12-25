"use client";

import type { CSSProperties } from "react";
import { useInView } from "../hooks/use-in-view.js";
import { useReducedMotion } from "../hooks/use-reduced-motion.js";
import {
  useScrollProgress,
  type ScrollAnchor,
} from "../hooks/use-scroll-progress.js";
import { clamp } from "../lib/math.js";
import { splitText } from "../lib/effects.js";

type TextTag = "div" | "span" | "h1" | "h2" | "h3" | "p";

export interface TextRevealProps {
  text: string;
  /** Animate whole words or individual characters. Defaults to "words". */
  split?: "words" | "chars";
  /** Animate on entry or scrub with the scroll position. Defaults to "inView". */
  mode?: "inView" | "scroll";
  /** Stagger between units in ms. Defaults to 60. */
  stagger?: number;
  /** Unit duration in ms. Defaults to 700. */
  duration?: number;
  start?: ScrollAnchor;
  end?: ScrollAnchor;
  as?: TextTag;
  className?: string;
  style?: CSSProperties;
}

/** Reveals text one word or character at a time. */
export function TextReveal({
  text,
  split = "words",
  mode = "inView",
  stagger = 60,
  duration = 700,
  start,
  end,
  as: Tag = "div",
  className,
  style,
}: TextRevealProps) {
  const { ref: viewRef, inView } = useInView<HTMLElement>({ threshold: 0 });
  const { ref: scrollRef, progress } = useScrollProgress<HTMLElement>({ start, end });
  const reduced = useReducedMotion();
  const words = splitText(text);
  const ref = mode === "scroll" ? scrollRef : viewRef;

  if (reduced) {
    return (
      <Tag ref={ref} className={className} style={style}>
        {text}
      </Tag>
    );
  }

  const total = Math.max(
    1,
    split === "words"
      ? words.length
      : words.reduce((count, word) => count + word.chars.length, 0),
  );
  const windowSize = 0.35;
  let cursor = 0;

  const unitStyle = (index: number): CSSProperties => {
    if (mode === "scroll") {
      const startAt = (index / total) * (1 - windowSize);
      const local = clamp((progress - startAt) / windowSize);
      return { "--hf-unit-local": local } as CSSProperties;
    }
    return {
      transitionDelay: `${index * stagger}ms`,
      transitionDuration: `${duration}ms`,
    };
  };

  const content = words.map((word, wordIndex) => {
    if (split === "words") {
      const index = cursor++;
      return (
        <span key={wordIndex} className="hf-text__word">
          <span className="hf-text__unit" style={unitStyle(index)}>
            {word.value}
          </span>
        </span>
      );
    }

    return (
      <span key={wordIndex} className="hf-text__word">
        {word.chars.map((char, charIndex) => {
          const index = cursor++;
          return (
            <span key={charIndex} className="hf-text__unit" style={unitStyle(index)}>
              {char}
            </span>
          );
        })}
      </span>
    );
  });

  return (
    <Tag
      ref={ref}
      className={["hf-text", `hf-text--${mode}`, className].filter(Boolean).join(" ")}
      data-state={mode === "scroll" || inView ? "visible" : "hidden"}
      inert={mode !== "scroll" && !inView ? true : undefined}
      style={style}
    >
      <span aria-hidden="true">{content}</span>
      <span className="hf-sr-only">{text}</span>
    </Tag>
  );
}
