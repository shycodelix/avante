"use client";

import { PinnedSection, Reveal, TextReveal } from "@motion-commons/motion";
import { HeroPen } from "./drawings";

export function Hero() {
  return (
    <PinnedSection className="hero" stageClassName="hero__stage" length="55vh">
      {(progress, reduced) => (
        <div className="hero__inner">
          <div className="hero__top">
            <span className="mark">
              NIB <i className="mark__slash" aria-hidden="true" /> 01
            </span>
            <span className="hero__meta">Writing instruments — series 01</span>
            <span className="hero__meta">Made in runs of 400</span>
          </div>

          <div className="hero__body">
            <div className="hero__copy">
              <Reveal variant="fade" delay={80}>
                <p className="eyebrow">Fountain pen — object 01</p>
              </Reveal>

              <TextReveal
                as="h1"
                className="hero__title"
                text="THE WEIGHT OF A GOOD LINE."
                split="words"
                stagger={85}
                duration={760}
              />

              <Reveal variant="up" delay={420}>
                <p className="hero__sub">
                  A cartridge-converter pen with a 14k gold nib, a cast-acrylic
                  body, and a feed tuned to put ink down evenly from the first
                  stroke.
                </p>
              </Reveal>

              <Reveal variant="up" delay={560}>
                <a className="cta" href="#spec">
                  See the specification <span aria-hidden="true">↓</span>
                </a>
              </Reveal>
            </div>

            <div className="hero__art">
              <HeroPen progress={reduced ? 1 : progress} />
            </div>
          </div>

          <div className="hero__foot">
            <span>01 / NIB</span>
            <span className="hero__scroll">
              Scroll to uncap — lift {String(Math.round(progress * 100)).padStart(3, "0")}%
              <i style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} aria-hidden="true" />
            </span>
          </div>
        </div>
      )}
    </PinnedSection>
  );
}
