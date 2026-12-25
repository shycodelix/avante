"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { FrameFront } from "./frame-art";

export function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero__top">
        <a className="mark" href="#top" aria-label="FRAME / 02, home">
          FRAME <i className="mark__slash" aria-hidden="true">/</i> 02
        </a>
        <span className="hero__meta">Eyewear — collection 02</span>
        <span className="hero__meta">Cut in runs of 600</span>
      </div>

      <div className="hero__body">
        <div className="hero__copy">
          <Reveal variant="fade" delay={60}>
            <p className="eyebrow">Object 02 / Acetate eyewear</p>
          </Reveal>

          <TextReveal
            as="h1"
            className="hero__title"
            text="Built around the eye."
            split="words"
            stagger={90}
            duration={820}
          />

          <Reveal variant="up" delay={420}>
            <p className="hero__sub">
              A front cut from 9 mm acetate block, ground to 42 mm lenses, and
              finished at 22 grams. Nothing is added to make it look like more.
            </p>
          </Reveal>

          <Reveal variant="up" delay={560}>
            <a className="cta" href="#angles">
              See it from three sides <span aria-hidden="true">↓</span>
            </a>
          </Reveal>
        </div>

        <div className="hero__graphic">
          <div className="hero__drawing">
            <FrameFront />
          </div>
          <span className="hero__graphic-label">Fig. 01 — Front elevation</span>
        </div>
      </div>

      <div className="hero__foot">
        <span>01 / FRAME</span>
        <span>Scroll to turn the frame</span>
      </div>
    </section>
  );
}
