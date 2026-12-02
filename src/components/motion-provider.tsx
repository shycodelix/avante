"use client";

import { MotionConfig } from "framer-motion";

/**
 * Framer's shared motion settings.
 *
 * `reducedMotion="user"` makes every dialog, drawer and list transition respect
 * the reader's motion preference in one place, instead of each component checking
 * the media query itself. A reader who asked for less motion gets a quiet fade
 * rather than a slide.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
