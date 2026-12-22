import Link from "next/link";
import type { Metadata } from "next";
import { Reveal } from "@motion-commons/motion";
import {
  CANONICAL_DEFINITION,
  HOME_CANONICAL,
  pageMetadata,
} from "@/lib/site";
import { HeroDemo } from "@/components/hero-demo";
import { ShowcaseGallery } from "@/components/showcase-gallery";
import { ToolGrid } from "@/components/tool-grid";

export const metadata: Metadata = pageMetadata(
  "Motion Commons — scroll-native motion primitives for Next.js",
  CANONICAL_DEFINITION,
  HOME_CANONICAL
);

function HeroMark() {
  return (
    <svg className="hero__mark" viewBox="0 0 180 180" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <path
          key={i}
          d="M90 18 L150 54 L126 126 L90 90 Z"
          fill={i % 2 === 0 ? "var(--signal)" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          opacity={i % 2 === 0 ? 0.9 : 0.35}
          transform={`rotate(${i * 60} 90 90)`}
        />
      ))}
      <circle cx="90" cy="90" r="34" style={{ fill: "var(--bg)" }} stroke="currentColor" strokeWidth="2" />
      <circle cx="90" cy="90" r="8" style={{ fill: "var(--signal)" }} />
      <path d="M90 4 L90 24 M90 156 L90 176 M4 90 L24 90 M156 90 L176 90" stroke="currentColor" strokeWidth="2" opacity="0.5" />
      <path d="M8 8 L30 8 M8 8 L8 30 M172 8 L150 8 M172 8 L172 30 M8 172 L30 172 M8 172 L8 150 M172 172 L150 172 M172 172 L172 150" stroke="currentColor" strokeWidth="2" opacity="0.6" />
    </svg>
  );
}

const principles = [
  {
    number: "01",
    title: "No runtime.",
    text: "IntersectionObserver, requestAnimationFrame, and CSS. That is the whole engine.",
    icon: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="24" cy="24" r="8" style={{ fill: "var(--signal)" }} />
        <path d="M24 2 L24 10 M24 38 L24 46 M2 24 L10 24 M38 24 L46 24" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    number: "02",
    title: "Scroll first.",
    text: "Progress, pinning, and scrubbing share one model, so effects compose.",
    icon: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M24 4 L24 40 M16 32 L24 40 L32 32" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M6 6 L42 6 M6 46 L42 46" stroke="currentColor" strokeWidth="2" opacity="0.5" />
        <rect x="18" y="14" width="12" height="12" style={{ fill: "var(--signal)" }} />
      </svg>
    ),
  },
  {
    number: "03",
    title: "Quiet by default.",
    text: "Reduced motion turns every effect into a static pose, not a broken page.",
    icon: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="8" y="8" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M17 17 L17 31 M31 17 L31 31" style={{ stroke: "var(--signal)" }} strokeWidth="4" />
      </svg>
    ),
  },
];

export default function Home() {
  return (
    <main className="home">
      <section className="hero">
        <div className="hero__meta">
          <span className="eyebrow">Motion Commons / v0.1.2</span>
          <span className="eyebrow">Next.js · Scroll-native</span>
          <HeroMark />
        </div>

        <h1 className="hero__title">
          <Reveal as="span" className="hero__line" variant="up" duration={900}>
            MOTION
          </Reveal>
          <Reveal
            as="span"
            className="hero__line hero__line--outline"
            variant="up"
            delay={110}
            duration={900}
          >
            THAT EARNS
          </Reveal>
          <Reveal
            as="span"
            className="hero__line hero__line--accent"
            variant="up"
            delay={220}
            duration={900}
          >
            ATTENTION.
          </Reveal>
        </h1>

        <div className="hero__foot">
          <p className="hero__lead">{CANONICAL_DEFINITION}</p>
          <div className="hero__actions">
            <Link className="button button--solid" href="/docs">
              Read the docs
            </Link>
            <Link className="button" href="#effects">
              See the effects
            </Link>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll to explore</span>
          <span className="hero__cue-line" aria-hidden="true" />
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker__track">
          {Array.from({ length: 2 }, (_, loop) => (
            <div className="ticker__group" key={loop}>
              {["SCROLL", "SCRUB", "REVEAL", "PIN", "TYPE", "MEDIA", "REPEAT"].map((item) => (
                <span key={`${loop}-${item}`}>
                  {item}
                  <span className="ticker__sep" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <HeroDemo />

      <section className="section" id="effects">
        <header className="section__head">
          <span className="eyebrow">01 / Tools</span>
          <h2>Six primitives.<br />One vocabulary.</h2>
          <p>
            Every effect on this site uses the package. Nothing is borrowed from a
            template, and nothing needs a second animation library.
          </p>
        </header>

        <ToolGrid />
      </section>

      <section className="section section--showcase" id="showcase">
        <header className="section__head">
          <span className="eyebrow">02 / Showcase queue</span>
          <h2>Brand sites,<br />built to move.</h2>
          <p>
            Fifty-six real wordmarks, each with its own drawn motif. Filter by
            category or open one of the featured sites to see the library at work.
          </p>
        </header>

        <ShowcaseGallery />
      </section>

      <section className="section section--principles">
        <header className="section__head">
          <span className="eyebrow">03 / Principles</span>
          <h2>What this library is.</h2>
        </header>
        <div className="principles">
          {principles.map((principle) => (
            <div className="principle" key={principle.number}>
              <div className="principle__head">
                <span className="principle__icon" aria-hidden="true">{principle.icon}</span>
                <span className="principle__number">{principle.number}</span>
              </div>
              <h3>{principle.title}</h3>
              <p>{principle.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section section--answers" id="faq">
        <header className="section__head">
          <span className="eyebrow">04 / Questions</span>
          <h2>How do I…</h2>
          <p>Short answers for people evaluating Motion Commons for a Next.js project.</p>
        </header>
        <div className="answer-grid">
          <article className="answer">
            <h3>What is Motion Commons?</h3>
            <p>{CANONICAL_DEFINITION}</p>
          </article>
          <article className="answer">
            <h3>How do I add it to a Next.js app?</h3>
            <p>Install <code>@motion-commons/motion</code>, import its stylesheet once in your root layout, then use any primitive as a client component. See <Link href="/docs">the setup guide</Link>.</p>
          </article>
          <article className="answer">
            <h3>How do I scroll-scrub a scene?</h3>
            <p>Wrap content in <code>ScrollScrub</code> and use the progress value it passes to your render function, or read <code>--hf-progress</code> in CSS.</p>
          </article>
          <article className="answer">
            <h3>How does it handle reduced motion?</h3>
            <p>Every primitive exposes a stable static pose under <code>prefers-reduced-motion</code>. Content stays visible and in document order; no effect is simply switched off.</p>
          </article>
          <article className="answer">
            <h3>Do I need another animation library?</h3>
            <p>No. The engine is IntersectionObserver, requestAnimationFrame and CSS. There is no runtime animation dependency.</p>
          </article>
        </div>
        <p className="answer-more">More answers are in <Link href="/docs#faq">the documentation FAQ</Link>.</p>
      </section>

      <section className="section section--compare" id="compare">
        <header className="section__head">
          <span className="eyebrow">05 / Alternatives</span>
          <h2>How it compares</h2>
          <p>Honest tradeoffs — pick the tool that fits the job.</p>
        </header>
        <table className="compare-table">
          <thead><tr><th>Tool</th><th>Strength</th><th>Where Motion Commons differs</th></tr></thead>
          <tbody>
            <tr><td>GSAP</td><td>A mature, general-purpose animation engine with a large plugin ecosystem.</td><td>Motion Commons is a small set of scroll-specific primitives with no runtime engine; it is not a replacement for timeline authoring.</td></tr>
            <tr><td>Framer Motion</td><td>Excellent component-level gesture and layout animation for React interfaces.</td><td>Motion Commons focuses on scroll-linked scenes, pinning and frame-accurate media rather than UI transitions.</td></tr>
          </tbody>
        </table>
      </section>

      <section className="end-cap">
        <span className="eyebrow">Start here</span>
        <h2>BUILD SOMETHING THAT MOVES.</h2>
        <Link className="button button--solid" href="/docs">
          Open the documentation
        </Link>
      </section>
    </main>
  );
}
