"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";

export function Hero() {
  return (
    <section className="hero" id="top">
      <header className="hero__bar">
        <a className="mark" href="#top" aria-label="ROUTE / 01, home">
          <span className="mark__glyph" aria-hidden="true" />
          <span>ROUTE / 01</span>
        </a>
        <span className="hero__meta">Freight network / Europe</span>
        <span className="hero__meta">14 hubs · 98% on-time</span>
      </header>

      <div className="hero__body">
        <h1 className="hero__title">
          <TextReveal as="span" className="hero__line" text="FREIGHT" split="chars" stagger={46} />
          <TextReveal
            as="span"
            className="hero__line hero__line--indent"
            text="WITHOUT"
            split="chars"
            stagger={46}
          />
          <TextReveal
            as="span"
            className="hero__line hero__line--accent"
            text="GUESSWORK."
            split="chars"
            stagger={40}
          />
        </h1>

        <div className="hero__foot">
          <Reveal variant="up" delay={260}>
            <p className="hero__lead">
              ROUTE / 01 runs one network, fourteen hubs, and a tracking window
              that stays open for 24 hours. 98% of consignments arrive inside
              the slot we quoted; the other 2% get a reason, not a shrug.
            </p>
          </Reveal>
          <Reveal variant="up" delay={380}>
            <a className="button" href="#route">
              Follow a consignment <span aria-hidden="true">↘</span>
            </a>
          </Reveal>
        </div>
      </div>

      <div className="hero__cue">
        <span>Scroll / Map → Hand-offs → Manifests</span>
        <span className="hero__cue-rule" aria-hidden="true" />
        <span>Linehaul since 2014 / 01</span>
      </div>
    </section>
  );
}
