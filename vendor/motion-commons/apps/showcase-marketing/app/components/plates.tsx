"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";
import { CampaignArt, IdentityGridArt, MotionArt } from "./plate-art";

const PLATES = [
  {
    Art: IdentityGridArt,
    caption: "01 — Identity grid / 8 columns, 4 weights",
  },
  {
    Art: CampaignArt,
    caption: "02 — Launch platform / one line, many formats",
  },
  {
    Art: MotionArt,
    caption: "03 — Transition library / shipped as code",
  },
] as const;

export function Plates() {
  return (
    <section className="work" id="work">
      <Parallax className="work__ghost" distance={48} axis="y">
        <span aria-hidden="true">FIELDWORK</span>
      </Parallax>

      <div className="work__head">
        <span className="eyebrow">03 / The output</span>
        <h2>Systems you can hand off.</h2>
        <p>
          Every engagement ends in assets a team can use the next morning:
          rules, files, and timings — not a slide that needs interpreting.
        </p>
      </div>

      <div className="plates">
        {PLATES.map(({ Art, caption }, index) => (
          <figure className="plate" key={caption}>
            <ImageReveal
              className="plate__reveal"
              direction="up"
              duration={900}
              delay={index * 120}
            >
              <div className="plate__canvas">
                <Art />
              </div>
            </ImageReveal>
            <figcaption>{caption}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
