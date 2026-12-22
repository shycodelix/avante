"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { FoldedClothArt } from "./baby-illustrations";

export function Hero() {
  return (
    <section className="hero" id="top">
      <div className="wrap">
        <nav className="hero__nav" aria-label="Primary">
          <span className="wordmark">
            SMALL <span className="wordmark__slash">/</span> 01
          </span>
          <span className="hero__nav-meta">Layette · 0-24 months</span>
          <a className="hero__nav-link" href="#system">
            The 01 system <span aria-hidden="true">↗</span>
          </a>
        </nav>

        <div className="hero__body">
          <div className="hero__copy">
            <p className="eyebrow">Organic cotton, cut for the first two years</p>
            <TextReveal
              as="h1"
              className="hero__title"
              text="The first year, in one size system."
              split="words"
              stagger={68}
              duration={900}
            />
            <Reveal as="p" className="hero__lede" delay={400} duration={900}>
              One fit, three stages. The whole layette is sewn from GOTS-certified organic cotton —
              soft enough for day one, sturdy enough for the child who wears it after.
            </Reveal>
            <Reveal className="hero__actions" delay={540}>
              <a className="cta" href="#system">
                See the 01 system <span aria-hidden="true">→</span>
              </a>
              <a className="textlink" href="#stages">
                Walk the growth stages
              </a>
            </Reveal>
          </div>

          <Reveal className="hero__mark" variant="scale" delay={240} duration={1000}>
            <FoldedClothArt />
          </Reveal>
        </div>

        <div className="hero__foot">
          <span>Knitted and sewn in Porto · GOTS certified</span>
          <span>Scroll to follow the growth ↓</span>
        </div>
      </div>
    </section>
  );
}
