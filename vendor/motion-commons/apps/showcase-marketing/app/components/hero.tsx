"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { BrandPlate } from "./brand-plate";

export function Hero() {
  return (
    <section className="hero" id="top">
      <header className="hero__top">
        <a className="mark" href="#top" aria-label="FIELDWORK, home">
          FIELDWORK
          <i className="mark__square" aria-hidden="true" />
        </a>
        <span className="hero__meta">Brand systems / campaigns / motion</span>
        <span className="hero__meta">Six studios — 12 markets</span>
      </header>

      <div className="hero__body">
        <div className="hero__copy">
          <Reveal variant="fade" delay={60}>
            <p className="eyebrow">Independent brand practice — est. 2014</p>
          </Reveal>

          <h1 className="hero__title">
            <TextReveal
              as="span"
              className="hero__line"
              text="BRANDS"
              split="chars"
              stagger={38}
              duration={720}
            />
            <TextReveal
              as="span"
              className="hero__line"
              text="BUILT TO"
              split="chars"
              stagger={32}
              duration={720}
            />
            <TextReveal
              as="span"
              className="hero__line hero__line--accent"
              text="MOVE."
              split="chars"
              stagger={48}
              duration={780}
            />
          </h1>

          <Reveal variant="up" delay={380}>
            <p className="hero__sub">
              We build identity systems, launch campaigns, and the motion rules
              that hold them together across twelve markets.
            </p>
          </Reveal>

          <Reveal variant="up" delay={500}>
            <a className="cta" href="#work">
              See the work <span aria-hidden="true">↓</span>
            </a>
          </Reveal>
        </div>

        <Reveal className="hero__plate" variant="up" delay={220}>
          <figure>
            <BrandPlate />
            <figcaption>System plate 01 — grid, type, timed band</figcaption>
          </figure>
        </Reveal>
      </div>

      <div className="hero__foot">
        <span>01 / FIELDWORK</span>
        <span>Scroll to advance engagements</span>
      </div>
    </section>
  );
}
