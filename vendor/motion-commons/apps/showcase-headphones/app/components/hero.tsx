"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { HeadphoneHeroArt } from "./headphone-art";

export function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero__top">
        <span className="mark">
          AURAL <i className="mark__slash" aria-hidden="true">/</i> 9
        </span>
        <span className="hero__meta">Headphones — series 09</span>
        <span className="hero__meta">First run of 900</span>
      </div>

      <div className="hero__body">
        <div className="hero__copy">
          <Reveal variant="fade" delay={60}>
            <p className="eyebrow">Object 09 / Closed-back headphones</p>
          </Reveal>

          <TextReveal
            as="h1"
            className="hero__title"
            text="EVERY DECIBEL EARNED."
            split="words"
            stagger={90}
            duration={820}
          />

          <Reveal variant="up" delay={420}>
            <p className="hero__sub">
              A 9 mm driver in a sealed cup, 40 hours of battery, and active
              cancellation held at -32 dB. 250 grams of aluminium and foam.
              Nothing is there for show.
            </p>
          </Reveal>

          <Reveal variant="up" delay={560}>
            <a className="cta" href="#spectrum">
              Measure the silence <span aria-hidden="true">↓</span>
            </a>
          </Reveal>
        </div>

        <div className="hero__graphic">
          <HeadphoneHeroArt />
        </div>
      </div>

      <div className="hero__foot">
        <span>01 / AURAL</span>
        <span>Scroll to measure</span>
      </div>
    </section>
  );
}
