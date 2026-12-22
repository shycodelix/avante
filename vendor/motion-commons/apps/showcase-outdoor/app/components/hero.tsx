"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { TerrainArt } from "./terrain-art";

export function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero__top">
        <span className="mark">
          FIELD<span className="mark__slash">/</span>12
        </span>
        <span className="hero__meta">Outdoor kit · Twelve pieces</span>
        <span className="hero__meta hero__meta--end">40 L · 3-season · repairable</span>
      </div>

      <div className="hero__body">
        <div className="hero__copy">
          <p className="eyebrow">The twelve-piece kit · Edition 01</p>
          <h1 className="hero__title">
            <TextReveal
              text="PACK LIGHT."
              split="chars"
              mode="inView"
              stagger={26}
              duration={760}
              as="span"
              className="hero__line"
            />
            <TextReveal
              text="STAY LONG."
              split="chars"
              mode="inView"
              stagger={26}
              duration={760}
              as="span"
              className="hero__line"
            />
          </h1>
          <Reveal variant="up" delay={280}>
            <p className="hero__sub">
              FIELD / 12 is a twelve-piece kit for three seasons outside. A
              40-litre pack, a shelter, a sleep system, and the tools to keep
              all of it working. Every piece is made to be repaired, not
              replaced.
            </p>
          </Reveal>
          <Reveal variant="clip" delay={440}>
            <a className="cta" href="#traverse">
              Follow the ridge <span aria-hidden="true">↓</span>
            </a>
          </Reveal>
        </div>

        <div className="hero__art">
          <TerrainArt className="hero__terrain" />
          <div className="hero__art-rule">
            <span>Fig. 01 — Ridge, valley, camp</span>
            <span>12 pieces · 5.1 kg all in</span>
          </div>
        </div>
      </div>

      <div className="hero__foot">
        <span>01 / 05 — The kit</span>
        <span>Scroll to cross the ground</span>
        <span>00.0 — 12.0 km</span>
      </div>
    </section>
  );
}
