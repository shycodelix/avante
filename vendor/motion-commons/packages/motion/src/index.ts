/** Public entry point for @motion-commons/motion. */

export { clamp, easeOutCubic, lerp, mapRange, progressBetween } from "./lib/math.js";
export {
  clipInset,
  revealVars,
  splitText,
  type ClipDirection,
  type RevealVariant,
  type TextWord,
} from "./lib/effects.js";

export { useInView, type InViewOptions } from "./hooks/use-in-view.js";
export { useReducedMotion } from "./hooks/use-reduced-motion.js";
export {
  useScrollProgress,
  type ScrollAnchor,
  type ScrollProgressOptions,
} from "./hooks/use-scroll-progress.js";

export { ScrollScrub, type ScrollScrubProps } from "./components/scroll-scrub.js";
export { Reveal, type RevealProps } from "./components/reveal.js";
export { Parallax, type ParallaxProps } from "./components/parallax.js";
export { PinnedSection, type PinnedSectionProps } from "./components/pinned-section.js";
export { TextReveal, type TextRevealProps } from "./components/text-reveal.js";
export { ImageReveal, type ImageRevealProps } from "./components/image-reveal.js";
export { VideoScrub, type VideoScrubProps } from "./components/video-scrub.js";
export { FrameSequence, type FrameSequenceProps } from "./components/frame-sequence.js";

