"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { CameraBody } from "./camera-art";

export function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero__bar">
        <span className="mark">
          LENS <i className="mark__slash" aria-hidden="true">/</i> 35
        </span>
        <span className="hero__meta">Camera maker — series 35</span>
        <span className="hero__meta">First run of 350</span>
      </div>

      <div className="hero__body">
        <div className="hero__copy">
          <Reveal variant="fade" delay={60}>
            <p className="eyebrow">Object 35 / Full-frame camera</p>
          </Reveal>

          <TextReveal
            as="h1"
            className="hero__title"
            text="LIGHT, HELD STILL."
            split="words"
            stagger={100}
            duration={840}
          />

          <Reveal variant="up" delay={420}>
            <p className="hero__sub">
              A 35 mm sensor, 24 megapixels, and five matched primes on one
              mount. The magnesium body weighs 620 grams. Every part is there
              to put a frame on the sensor and nothing else.
            </p>
          </Reveal>

          <Reveal variant="up" delay={500}>
            <dl className="hero__stats">
              <div>
                <dt>Sensor</dt>
                <dd>35 mm</dd>
              </div>
              <div>
                <dt>Resolution</dt>
                <dd>24 MP</dd>
              </div>
              <div>
                <dt>Primes</dt>
                <dd>05</dd>
              </div>
              <div>
                <dt>Body</dt>
                <dd>620 g</dd>
              </div>
            </dl>
          </Reveal>

          <Reveal variant="up" delay={580}>
            <a className="cta" href="#aperture">
              Open the aperture <span aria-hidden="true">↓</span>
            </a>
          </Reveal>
        </div>

        <div className="hero__graphic">
          <CameraBody />
          <span className="hero__caption">Fig. 35 — Body, mount, glass</span>
        </div>
      </div>

      <div className="hero__foot">
        <span>01 / LENS</span>
        <span>Scroll to stop down</span>
      </div>
    </section>
  );
}
