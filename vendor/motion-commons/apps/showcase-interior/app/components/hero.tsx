"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";

export function Hero() {
  return (
    <section className="hero" id="top">
      <header className="hero__bar">
        <a className="mark" href="#top" aria-label="ROOM / 07, home">
          <span className="mark__glyph" aria-hidden="true" />
          <span>ROOM / 07</span>
        </a>
        <span className="hero__meta">Interior studio / Copenhagen</span>
        <span className="hero__meta">07 rooms a year · 2026 portfolio</span>
      </header>

      <div className="hero__body">
        <h1 className="hero__title">
          <TextReveal as="span" className="hero__line" text="ROOMS" split="chars" stagger={52} />
          <TextReveal
            as="span"
            className="hero__line hero__line--indent"
            text="WITH"
            split="chars"
            stagger={52}
          />
          <TextReveal
            as="span"
            className="hero__line hero__line--accent"
            text="WEIGHT."
            split="chars"
            stagger={46}
          />
        </h1>

        <div className="hero__foot">
          <Reveal variant="up" delay={260}>
            <p className="hero__lead">
              ROOM / 07 is an interior studio working in light, timber, and
              proportion. We take seven rooms a year, draw each one in a
              four-week concept, build it with local makers, and publish the
              finished work once — in the 2026 portfolio.
            </p>
          </Reveal>
          <Reveal variant="up" delay={380}>
            <a className="button" href="#assembly">
              See the room assembly <span aria-hidden="true">↘</span>
            </a>
          </Reveal>
        </div>
      </div>

      <div className="hero__cue">
        <span>Scroll / Wall → Floor → Joinery</span>
        <span className="hero__cue-rule" aria-hidden="true" />
        <span>Est. 2019 / 07</span>
      </div>
    </section>
  );
}
