"use client";

import { ImageReveal, Parallax, Reveal } from "@motion-commons/motion";
import { PackArt, RepairArt, ShelterArt } from "./gear-art";

export function Plates() {
  return (
    <section className="story" id="story">
      <Parallax distance={140} className="story__ghost">
        <span aria-hidden="true">FIELD</span>
      </Parallax>

      <div className="story__head">
        <p className="eyebrow">03 / 05 — Three plates from the kit</p>
        <Reveal variant="clip" threshold={0.08}>
          <h2>
            MADE TO
            <br />
            BE KEPT.
          </h2>
        </Reveal>
        <p className="story__intro">
          A pack that carries its weight high, a shelter you can pitch alone,
          and a repair roll that turns a torn panel into a ten-minute job. Twelve
          pieces, each with a reason to be in the bag.
        </p>
      </div>

      <div className="plates">
        <figure className="plate">
          <ImageReveal direction="up" duration={1000} className="plate__reveal">
            <div className="plate__canvas">
              <PackArt />
            </div>
          </ImageReveal>
          <figcaption>
            <span>Plate 01 — Pack</span>
            <span>40 L · 1,280 g</span>
          </figcaption>
        </figure>

        <figure className="plate">
          <ImageReveal direction="right" duration={1000} delay={120} className="plate__reveal">
            <div className="plate__canvas">
              <ShelterArt />
            </div>
          </ImageReveal>
          <figcaption>
            <span>Plate 02 — Shelter</span>
            <span>Two-person · 1,420 g</span>
          </figcaption>
        </figure>

        <figure className="plate">
          <ImageReveal direction="down" duration={1000} delay={240} className="plate__reveal">
            <div className="plate__canvas">
              <RepairArt />
            </div>
          </ImageReveal>
          <figcaption>
            <span>Plate 03 — Repair roll</span>
            <span>Patches · cord · spare buckle</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
