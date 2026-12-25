# @motion-commons/motion

Scroll-native motion primitives for Next.js. No animation runtime, no external assets, no copied components.

## Install

```bash
npm install @motion-commons/motion
```

The package is not published yet. Inside this repo it is linked through npm workspaces.

## Setup

```tsx
// app/layout.tsx
import "@motion-commons/motion/styles.css";
```

Import effects from the package root:

```tsx
import { Reveal, Parallax, PinnedSection, TextReveal } from "@motion-commons/motion";
```

## Exports

- Hooks: `useScrollProgress`, `useInView`, `useReducedMotion`
- Utilities: `clamp`, `lerp`, `mapRange`, `progressBetween`, `easeOutCubic`
- Components: `ScrollScrub`, `Reveal`, `Parallax`, `PinnedSection`, `TextReveal`, `ImageReveal`, `VideoScrub`, `FrameSequence`
- Styles: `@motion-commons/motion/styles.css`

All components are client components and safe during server rendering. Every effect respects `prefers-reduced-motion`.

## Behavior notes

- `useScrollProgress` uses one passive scroll listener and one `requestAnimationFrame` callback per element. Anchors are `enter`, `center`, `exit`, `top`, and `bottom`.
- `ScrollScrub` exposes progress both to a render prop and as the `--hf-progress` CSS variable.
- `Reveal`, `TextReveal`, and `ImageReveal` start hidden. Add a noscript style in your layout if the page must work without JavaScript.
- `VideoScrub` needs a video with frequent keyframes plus a first-frame poster. iOS needs the built-in play/pause unlock before seeked frames paint.
- `FrameSequence` draws one loaded image per scroll step, at devicePixelRatio capped at 2.

## Docs

Run `npm run dev` at the repo root and open `http://localhost:3000/docs` for props, code samples, and live demos.

Attribution policy and the technique references live in the [repository README](../../README.md).
