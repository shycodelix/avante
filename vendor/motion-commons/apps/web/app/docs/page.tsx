import type { Metadata } from "next";
import { CodeBlock } from "@/components/code-block";
import { DocsNav } from "@/components/docs-nav";
import { CANONICAL_DEFINITION, SITE, pageMetadata } from "@/lib/site";
import {
  FramesDemo,
  ImageDemo,
  ParallaxDemo,
  PinDemo,
  RevealDemo,
  ScrubDemo,
  TextDemo,
} from "./demos";

const nav = [
  ["install", "Setup"],
  ["scroll-progress", "useScrollProgress"],
  ["in-view", "useInView"],
  ["reduced-motion", "useReducedMotion"],
  ["scroll-scrub", "ScrollScrub"],
  ["reveal", "Reveal"],
  ["parallax", "Parallax"],
  ["pinned", "PinnedSection"],
  ["text", "TextReveal"],
  ["image", "ImageReveal"],
  ["video", "VideoScrub"],
  ["frames", "FrameSequence"],
] as const;

export const metadata: Metadata = pageMetadata(
  "Motion Commons documentation — scroll-native motion primitives",
  "Documentation for Motion Commons: setup, useScrollProgress, useInView, ScrollScrub, PinnedSection and the other scroll-native motion primitives for Next.js.",
  `${SITE}/docs/`
);

export default function DocsPage() {
  return (
    <main className="docs">
      <div className="docs__intro">
        <span className="eyebrow">Documentation / v0.1.2</span>
        <h1 className="docs__title">Motion you can read.</h1>
        <p className="docs__lead">
          Small primitives for scroll-driven sites: view tracking, reveals, parallax,
          pinned stages, staged type, and frame-accurate media. Every effect on this
          page is running the library itself. Every implementation is original; no
          third-party component code or assets are used.
        </p>
      </div>

      <div className="docs__grid">
        <DocsNav items={nav} />

        <div className="docs__content">
          <section className="docs-section" id="install">
            <span className="docs-section__index">00 / Setup</span>
            <h2>Add the library</h2>
            <p className="docs-section__desc">
              One package, one stylesheet. Effects are client components with no
              animation runtime. Import the stylesheet once in your root layout.
            </p>
            <CodeBlock
              label="Terminal"
              code={`# This repo: npm workspaces link the package
npm install
npm run dev

# Another Next.js site, after publication:
npm install @motion-commons/motion`}
            />
            <CodeBlock
              label="app/layout.tsx"
              code={`import "@motion-commons/motion/styles.css";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}`}
            />
            <p className="note">
              Reveal elements start hidden. For a no-JavaScript fallback, add a
              noscript style in your layout that sets opacity: 1 and transform: none
              on .hf-reveal, .hf-image, and .hf-text__unit.
            </p>
          </section>

          <section className="docs-section" id="scroll-progress">
            <span className="docs-section__index">01 / Hook</span>
            <h2>useScrollProgress</h2>
            <p className="docs-section__desc">
              Tracks an element&apos;s travel through the viewport and returns 0 to 1.
              Updates are throttled to one requestAnimationFrame per frame with
              passive scroll listeners. Use it to drive any value you want.
            </p>
            <dl className="docs-section__meta">
              <dt>Returns</dt>
              <dd>{"{ ref, progress }"}</dd>
              <dt>start</dt>
              <dd>enter (default) | center | exit | top | bottom</dd>
              <dt>end</dt>
              <dd>enter | center | exit (default) | top | bottom</dd>
              <dt>disabled</dt>
              <dd>boolean — skip tracking</dd>
            </dl>
            <CodeBlock
              label="Track.tsx"
              code={`"use client";
import { useScrollProgress } from "@motion-commons/motion";

export function Track() {
  const { ref, progress } = useScrollProgress<HTMLDivElement>();
  return <div ref={ref}>{Math.round(progress * 100)}%</div>;
}`}
            />
            <p className="note">
              Anchors: enter = element top at viewport bottom. center = element center
              at viewport center. exit = element bottom at viewport top. top = element
              top at viewport top. bottom = element bottom at viewport bottom.
            </p>
          </section>

          <section className="docs-section" id="in-view">
            <span className="docs-section__index">02 / Hook</span>
            <h2>useInView</h2>
            <p className="docs-section__desc">
              Reports when an element crosses the viewport threshold. It disconnects
              after the first entry by default, and reports visible when
              IntersectionObserver is unavailable.
            </p>
            <dl className="docs-section__meta">
              <dt>Returns</dt>
              <dd>{"{ ref, inView, hasEntered }"}</dd>
              <dt>threshold</dt>
              <dd>number — defaults to 0</dd>
              <dt>rootMargin</dt>
              <dd>CSS margin — defaults to "0px"</dd>
              <dt>once</dt>
              <dd>boolean — defaults to true</dd>
            </dl>
            <CodeBlock
              label="Appear.tsx"
              code={`"use client";
import { useInView } from "@motion-commons/motion";

export function Appear() {
  const { ref, inView } = useInView<HTMLDivElement>();
  return <div ref={ref} data-in={inView}>Ready when visible.</div>;
}`}
            />
          </section>

          <section className="docs-section" id="reduced-motion">
            <span className="docs-section__index">03 / Hook</span>
            <h2>useReducedMotion</h2>
            <p className="docs-section__desc">
              Reads prefers-reduced-motion and updates if the setting changes. Every
              component in this library calls it: transitions stop, scrubbed media
              holds its first pose, and pinned sections become static.
            </p>
            <CodeBlock
              label="Choice.tsx"
              code={`"use client";
import { useReducedMotion } from "@motion-commons/motion";

export function Choice() {
  const reduced = useReducedMotion();
  return <p>{reduced ? "Static version" : "Full motion"}</p>;
}`}
            />
          </section>

          <section className="docs-section" id="scroll-scrub">
            <span className="docs-section__index">04 / Primitive</span>
            <h2>ScrollScrub</h2>
            <p className="docs-section__desc">
              A headless wrapper around useScrollProgress. It passes progress to a
              render prop and exposes the same value as a --hf-progress CSS variable,
              so you can animate without React state.
            </p>
            <dl className="docs-section__meta">
              <dt>children</dt>
              <dd>{"(progress: number) => ReactNode"}</dd>
              <dt>start / end</dt>
              <dd>Scroll anchors</dd>
              <dt>className, style</dt>
              <dd>Applied to the wrapper div</dd>
            </dl>
            <CodeBlock
              label="Meter.tsx"
              code={`"use client";
import { ScrollScrub } from "@motion-commons/motion";

export function Meter() {
  return (
    <ScrollScrub>
      {(progress) => (
        <div style={{ transform: \`scaleX(\${progress})\` }} />
      )}
    </ScrollScrub>
  );
}`}
            />
            <ScrubDemo />
          </section>

          <section className="docs-section" id="reveal">
            <span className="docs-section__index">05 / Effect</span>
            <h2>Reveal</h2>
            <p className="docs-section__desc">
              Brings content in when it enters view. Variants cover directional
              travel, scale, blur, and a clip-path wipe. Stagger with delay, or add
              your own CSS transition through style.
            </p>
            <dl className="docs-section__meta">
              <dt>variant</dt>
              <dd>up (default) | down | left | right | scale | fade | clip</dd>
              <dt>distance</dt>
              <dd>px number or CSS length — defaults to "1.5rem"</dd>
              <dt>delay / duration</dt>
              <dd>milliseconds — defaults to 0 / 700</dd>
              <dt>once / threshold</dt>
              <dd>booleans and number for the observer</dd>
              <dt>as</dt>
              <dd>div (default), span, section, article, h1, h2, h3, p, figure, li</dd>
            </dl>
            <CodeBlock
              label="Hero.tsx"
              code={`import { Reveal } from "@motion-commons/motion";

<Reveal as="h1" variant="up" duration={900}>
  Built to move
</Reveal>
<Reveal variant="clip" delay={120}>
  <img src="/motion-commons/product.webp" alt="Product" />
</Reveal>`}
            />
            <RevealDemo />
          </section>

          <section className="docs-section" id="parallax">
            <span className="docs-section__index">06 / Effect</span>
            <h2>Parallax</h2>
            <p className="docs-section__desc">
              Moves content against scroll travel. Positive distance starts ahead of
              center and ends behind it; reverse flips the direction. The wrapper
              writes transforms through CSS variables.
            </p>
            <dl className="docs-section__meta">
              <dt>distance</dt>
              <dd>total travel in px — defaults to 160</dd>
              <dt>axis</dt>
              <dd>x | y (default)</dd>
              <dt>reverse</dt>
              <dd>boolean — defaults to false</dd>
              <dt>start / end</dt>
              <dd>Scroll anchors</dd>
            </dl>
            <CodeBlock
              label="Layer.tsx"
              code={`import { Parallax } from "@motion-commons/motion";

<Parallax distance={220} axis="y">
  <img src="/motion-commons/texture.webp" alt="" />
</Parallax>
<Parallax distance={120} axis="y" reverse>
  <h2>Opposing layer</h2>
</Parallax>`}
            />
            <ParallaxDemo />
          </section>

          <section className="docs-section" id="pinned">
            <span className="docs-section__index">07 / Effect</span>
            <h2>PinnedSection</h2>
            <p className="docs-section__desc">
              Holds a full-viewport stage in place while the page scrolls past it.
              Progress runs 0 to 1 across the extra scroll length. Pass a function as
              children to drive a camera, a sequence, or a timed layout change.
            </p>
            <dl className="docs-section__meta">
              <dt>children</dt>
              <dd>ReactNode or {"(progress) => ReactNode"}</dd>
              <dt>length</dt>
              <dd>CSS length or px number — defaults to "100vh"</dd>
              <dt>start / end</dt>
              <dd>top (default) | bottom (default)</dd>
              <dt>stageClassName</dt>
              <dd>class for the sticky inner stage</dd>
            </dl>
            <CodeBlock
              label="Scene.tsx"
              code={`"use client";
import { PinnedSection } from "@motion-commons/motion";

<PinnedSection length="200vh">
  {(progress) => (
    <h2 style={{ opacity: progress }}>
      Scene at {Math.round(progress * 100)}%
    </h2>
  )}
</PinnedSection>`}
            />
            <PinDemo />
          </section>

          <section className="docs-section" id="text">
            <span className="docs-section__index">08 / Effect</span>
            <h2>TextReveal</h2>
            <p className="docs-section__desc">
              Stages text by word or character. In view mode it staggers units on
              entry. Scroll mode maps each unit to a slice of the scroll range, so
              type assembles as the page moves. Screen readers get the whole string
              once, not one node per letter.
            </p>
            <dl className="docs-section__meta">
              <dt>text</dt>
              <dd>string to split and reveal</dd>
              <dt>split</dt>
              <dd>words (default) | chars</dd>
              <dt>mode</dt>
              <dd>inView (default) | scroll</dd>
              <dt>stagger / duration</dt>
              <dd>milliseconds — defaults to 60 / 700</dd>
              <dt>as</dt>
              <dd>div (default), span, h1, h2, h3, p</dd>
            </dl>
            <CodeBlock
              label="Statement.tsx"
              code={`import { TextReveal } from "@motion-commons/motion";

<TextReveal
  as="h2"
  text="Built to move"
  split="chars"
  stagger={30}
/>`}
            />
            <TextDemo />
          </section>

          <section className="docs-section" id="image">
            <span className="docs-section__index">09 / Effect</span>
            <h2>ImageReveal</h2>
            <p className="docs-section__desc">
              Uncovers an image with a moving clip edge and a slight scale change.
              Works with any child: an img, next/image, or a canvas. Scroll mode ties
              the edge directly to progress; in-view mode runs it as a transition.
            </p>
            <dl className="docs-section__meta">
              <dt>direction</dt>
              <dd>up (default) | down | left | right — fixed edge</dd>
              <dt>mode</dt>
              <dd>inView (default) | scroll</dd>
              <dt>duration / delay</dt>
              <dd>milliseconds — defaults to 900 / 0</dd>
            </dl>
            <CodeBlock
              label="Plate.tsx"
              code={`import Image from "next/image";
import { ImageReveal } from "@motion-commons/motion";

{/* Default mode is inView — reveals when the plate enters. */}
<ImageReveal direction="right">
  <Image src="/motion-commons/detail.webp" alt="Product detail" fill />
</ImageReveal>`}
            />
            <ImageDemo />
          </section>

          <section className="docs-section" id="video">
            <span className="docs-section__index">10 / Effect</span>
            <h2>VideoScrub</h2>
            <p className="docs-section__desc">
              Maps scroll progress to a video playhead. Scroll down to play, up to
              reverse. A poster holds the first frame while metadata loads. The
              component handles the iOS play/pause cycle needed before seeked frames
              paint. This section has no live demo because the library ships no
              video asset.
            </p>
            <dl className="docs-section__meta">
              <dt>src</dt>
              <dd>video URL with frequent keyframes</dd>
              <dt>poster</dt>
              <dd>still frame, also used under reduced motion</dd>
              <dt>start / end</dt>
              <dd>Scroll anchors</dd>
            </dl>
            <CodeBlock
              label="Film.tsx"
              code={`import { VideoScrub } from "@motion-commons/motion";

<VideoScrub
  src="/motion-commons/walkthrough.mp4"
  poster="/walkthrough-first-frame.webp"
  start="top"
  end="bottom"
/>`}
            />
            <p className="note">
              Encode with frequent keyframes (GOP 6 or lower), tag BT.709 / sRGB so the
              poster and video match, and extract the first frame for the poster.
              Preload the file before you pin the section.
            </p>
          </section>

          <section className="docs-section" id="frames">
            <span className="docs-section__index">11 / Effect</span>
            <h2>FrameSequence</h2>
            <p className="docs-section__desc">
              Draws one image per scroll step on a canvas. This is the reliable way
              to get the &quot;3D scene tied to scroll&quot; look: pre-rendered frames
              stay sharp and avoid the seek stutter of video scrubbing. The live demo
              below generates its own frames locally; no external assets are used.
            </p>
            <dl className="docs-section__meta">
              <dt>frames</dt>
              <dd>ordered image URLs — one per scroll step</dd>
              <dt>alt</dt>
              <dd>accessible description for the sequence</dd>
              <dt>start / end</dt>
              <dd>Scroll anchors</dd>
            </dl>
            <CodeBlock
              label="Sequence.tsx"
              code={`import { FrameSequence } from "@motion-commons/motion";

const frames = Array.from(
  { length: 180 },
  (_, i) => \`/motion-commons/frames/orbit-\${String(i).padStart(3, "0")}.webp\`,
);

<FrameSequence frames={frames} alt="Product turning 360 degrees" />`}
            />
            <p className="note">
              Keep every frame the same size. WebP or JPEG at quality 50–70 is
              usually enough. Draw at devicePixelRatio capped at 2 to bound canvas
              cost.
            </p>
            <FramesDemo />
          </section>

          <section className="docs-section" id="faq">
            <span className="docs-section__index">12 / FAQ</span>
            <h2>Frequently asked questions</h2>
            <p className="docs-section__desc">
              Short answers about what Motion Commons is and how to use it. The
              same answers are published on the <a href={`${SITE}/`}>homepage</a>.
            </p>
            <dl className="docs-section__meta">
              <dt>What is Motion Commons?</dt>
              <dd>{CANONICAL_DEFINITION}</dd>
              <dt>How do I add it to a Next.js app?</dt>
              <dd>Install <code>@motion-commons/motion</code>, import its stylesheet once in your root layout, then use any primitive as a client component.</dd>
              <dt>How do I scroll-scrub a scene?</dt>
              <dd>Wrap content in <code>ScrollScrub</code> and use the progress value passed to your render function, or read <code>--hf-progress</code> in CSS.</dd>
              <dt>How does it handle reduced motion?</dt>
              <dd>Every primitive exposes a stable static pose under <code>prefers-reduced-motion</code>. Content stays visible and in document order.</dd>
              <dt>Do I need another animation library?</dt>
              <dd>No. The engine is IntersectionObserver, requestAnimationFrame and CSS; there is no runtime animation dependency.</dd>
            </dl>
          </section>
        </div>
      </div>
    </main>
  );
}
