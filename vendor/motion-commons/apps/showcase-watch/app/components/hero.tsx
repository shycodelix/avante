"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { DialFront } from "./watch-illustrations";

export function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero__top">
        <span className="mark">MERIDIAN</span>
        <span className="hero__meta">Genève · Series 01 · No. 001–250</span>
        <span className="hero__meta hero__meta--end">Automatic / 39 mm</span>
      </div>

      <div className="hero__body">
        <div className="hero__copy">
          <p className="eyebrow">Calibre M39 — introduced 2019</p>
          <TextReveal
            text="TIME, MADE VISIBLE."
            split="chars"
            mode="inView"
            stagger={34}
            duration={760}
            as="h1"
            className="hero__title"
          />
          <Reveal variant="up" delay={260}>
            <p className="hero__sub">
              An automatic built around one decision: hide nothing. The barrel,
              the escapement, the case — each part finished to be seen, then
              held to a tolerance of two microns.
            </p>
          </Reveal>
          <Reveal variant="clip" delay={420}>
            <a className="cta" href="#movement">
              Open the movement <span aria-hidden="true">↓</span>
            </a>
          </Reveal>
        </div>

        <div className="hero__art">
          <DialFront />
          <span className="hero__art-caption">Fig. 01 — Dial, matte steel grey</span>
        </div>
      </div>

      <div className="hero__foot">
        <span>01 / 04 — The object</span>
        <span>Scroll to disassemble</span>
        <span>39 · 72 · 28,800 · 100</span>
      </div>
    </section>
  );
}
