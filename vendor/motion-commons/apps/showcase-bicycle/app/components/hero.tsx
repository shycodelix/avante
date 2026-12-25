"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { BikeSide } from "./bike-art";

export function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero__top">
        <span className="mark">SPOKE</span>
        <span className="hero__meta">Bicycle 01 · One specification</span>
        <span className="hero__meta hero__meta--end">
          6061 aluminium · 11 kg · 22 speeds
        </span>
      </div>

      <div className="hero__body">
        <div className="hero__copy">
          <p className="eyebrow">The 2026 bicycle · Series 01</p>
          <h1 className="hero__title">
            <TextReveal
              text="LESS BIKE."
              split="chars"
              mode="inView"
              stagger={28}
              duration={760}
              as="span"
              className="hero__line"
            />
            <TextReveal
              text="MORE ROAD."
              split="chars"
              mode="inView"
              stagger={28}
              duration={760}
              as="span"
              className="hero__line"
            />
          </h1>
          <Reveal variant="up" delay={280}>
            <p className="hero__sub">
              SPOKE is built around one idea: take away everything that is not
              forward motion. A 6061 aluminium frame, 11 kilograms on the
              scale, 22 speeds, and 2026 geometry that puts you over the front
              wheel where it matters.
            </p>
          </Reveal>
          <Reveal variant="clip" delay={440}>
            <a className="cta" href="#revolution">
              Turn the wheel <span aria-hidden="true">↓</span>
            </a>
          </Reveal>
        </div>

        <div className="hero__art">
          <BikeSide />
          <div className="hero__art-rule">
            <span>Fig. 01 — Side elevation</span>
            <span>6061-T6 · 11 kg · size 54</span>
          </div>
        </div>
      </div>

      <div className="hero__foot">
        <span>01 / 05 — The machine</span>
        <span>Scroll to turn the wheel</span>
        <span>0° — 360°</span>
      </div>
    </section>
  );
}
