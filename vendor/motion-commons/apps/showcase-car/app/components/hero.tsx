"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { CarSide } from "./car-art";

export function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero__bleed" aria-hidden="true">
        <CarSide />
      </div>

      <div className="hero__top">
        <span className="mark">
          VOLT<span className="mark__slash">/</span>01
        </span>
        <span className="hero__meta">Electric grand tourer · Series 01</span>
        <span className="hero__meta hero__meta--end">Dual motor · 480 hp</span>
      </div>

      <div className="hero__body">
        <div className="hero__copy">
          <p className="eyebrow">One configuration. No options list.</p>
          <TextReveal
            text="SILENCE HAS TEETH."
            split="chars"
            mode="inView"
            stagger={32}
            duration={780}
            as="h1"
            className="hero__title"
          />
          <Reveal variant="up" delay={260} threshold={0.08}>
            <p className="hero__sub">
              VOLT / 01 is a dual-motor electric grand tourer: 480 hp, 620
              kilometres of range, and a chassis tuned for the long way home.
              It makes no sound and asks for no compromise.
            </p>
          </Reveal>
          <Reveal variant="clip" delay={420} threshold={0.08}>
            <a className="cta" href="#drive">
              Read the numbers <span aria-hidden="true">↓</span>
            </a>
          </Reveal>
        </div>

        <div className="hero__art">
          <div className="hero__plate">
            <CarSide />
          </div>
          <div className="hero__art-rule">
            <span>Fig. 01 — Side elevation</span>
            <span>4,892 mm · 1,455 mm · 2,950 mm wheelbase</span>
          </div>
        </div>
      </div>

      <div className="hero__foot">
        <span>01 / 05 — The machine</span>
        <span>Scroll to accelerate</span>
        <span>3.4 · 620 · 18 · 480</span>
      </div>
    </section>
  );
}
