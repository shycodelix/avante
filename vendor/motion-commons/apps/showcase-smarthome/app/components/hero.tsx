"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { HouseElevation } from "./art";

export function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero__bar">
        <span className="mark">HABITAT</span>
        <span className="hero__meta">Smart home — series 01</span>
        <span className="hero__meta">Twelve devices, one house</span>
      </div>

      <div className="hero__body">
        <div className="hero__copy">
          <Reveal variant="fade" delay={60}>
            <p className="eyebrow">System 01 / Local smart home</p>
          </Reveal>

          <TextReveal
            as="h1"
            className="hero__title"
            text="THE HOUSE KNOWS THE HOUR."
            split="words"
            stagger={90}
            duration={820}
          />

          <Reveal variant="up" delay={420}>
            <p className="hero__sub">
              Twelve devices, three scenes, and a 2.4 GHz Thread mesh that runs
              inside the house. Morning, evening, away — each scene is a set of
              instructions held on the hub, not a request to a server.
            </p>
          </Reveal>

          <Reveal variant="up" delay={500}>
            <dl className="hero__stats">
              <div>
                <dt>Devices</dt>
                <dd>12</dd>
              </div>
              <div>
                <dt>Scenes</dt>
                <dd>03</dd>
              </div>
              <div>
                <dt>Control</dt>
                <dd>Local</dd>
              </div>
              <div>
                <dt>Mesh</dt>
                <dd>2.4 GHz</dd>
              </div>
            </dl>
          </Reveal>

          <Reveal variant="up" delay={580}>
            <a className="cta" href="#scenes">
              Walk through the day <span aria-hidden="true">↓</span>
            </a>
          </Reveal>
        </div>

        <div className="hero__graphic">
          <HouseElevation />
          <span className="hero__caption">
            Fig. 01 — Three rooms, one mesh, twelve devices
          </span>
        </div>
      </div>

      <div className="hero__foot">
        <span>01 / HABITAT</span>
        <span>Scroll to change the light</span>
      </div>
    </section>
  );
}
