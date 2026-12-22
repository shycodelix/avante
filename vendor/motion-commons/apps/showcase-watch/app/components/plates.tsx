"use client";

import { ImageReveal, Parallax, Reveal } from "@motion-commons/motion";
import { CaseProfile, DialBack, DialFront } from "./watch-illustrations";

export function Plates() {
  return (
    <section className="story" id="story">
      <Parallax distance={36} className="story__ghost">
        <span aria-hidden="true">MERIDIAN</span>
      </Parallax>

      <div className="story__head">
        <p className="eyebrow">03 / 04 — The object, in three plates</p>
        <Reveal variant="clip">
          <h2>
            NOTHING HIDDEN.
            <br />
            NOTHING EXTRA.
          </h2>
        </Reveal>
        <p className="story__intro">
          Three views of the same watch. A dial left bare so the eye can read the
          time in a glance; a case cut to sit flat on the wrist; an exhibition
          back that gives the movement the last word.
        </p>
      </div>

      <div className="plates">
        <figure className="plate">
          <ImageReveal direction="up" className="plate__reveal" duration={1000}>
            <div className="plate__canvas">
              <DialFront />
            </div>
          </ImageReveal>
          <figcaption>
            <span>Plate 01 — Dial</span>
            <span>Matte steel grey · applied indices</span>
          </figcaption>
        </figure>

        <figure className="plate">
          <ImageReveal direction="right" className="plate__reveal" duration={1000} delay={120}>
            <div className="plate__canvas">
              <CaseProfile />
            </div>
          </ImageReveal>
          <figcaption>
            <span>Plate 02 — Case</span>
            <span>Brushed 316L · screw-down crown</span>
          </figcaption>
        </figure>

        <figure className="plate">
          <ImageReveal direction="up" className="plate__reveal" duration={1000} delay={240}>
            <div className="plate__canvas">
              <DialBack />
            </div>
          </ImageReveal>
          <figcaption>
            <span>Plate 03 — Caseback</span>
            <span>Sapphire exhibition · Calibre M39</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
