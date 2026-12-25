"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";
import { TempleInside, TempleOuter, TempleTip } from "./frame-art";

const PLATES = [
  {
    label: "Plate 01 / Outer face",
    caption: "9 mm acetate / brass pin",
    fig: "01 — Hinge set into the front",
    Art: TempleOuter,
    direction: "left" as const,
    delay: 0,
  },
  {
    label: "Plate 02 / Inside face",
    caption: "Steel core / two adjustment points",
    fig: "02 — Core holds the 145 mm length",
    Art: TempleInside,
    direction: "up" as const,
    delay: 120,
  },
  {
    label: "Plate 03 / Tip",
    caption: "Flat end / 22 g complete",
    fig: "03 — Finished against the ear",
    Art: TempleTip,
    direction: "right" as const,
    delay: 240,
  },
];

export function Plates() {
  return (
    <section className="temples" id="temples">
      <Parallax className="temples__ghost" distance={60} axis="y">
        <span aria-hidden="true">02</span>
      </Parallax>

      <div className="temples__head">
        <span className="eyebrow">04 / The temples</span>
        <h2>The part that does the work.</h2>
        <p>
          Three views of one temple: where it folds, what holds its shape, and
          where it meets the ear. The front gets the attention; the temple gets
          the hours.
        </p>
      </div>

      <div className="plates">
        {PLATES.map((plate) => {
          const Art = plate.Art;
          return (
            <figure className="plate" key={plate.label}>
              <ImageReveal
                className="plate__reveal"
                direction={plate.direction}
                duration={900}
                delay={plate.delay}
              >
                <div className="plate__canvas">
                  <div className="art">
                    <span className="art__label">{plate.label}</span>
                    <div className="art__drawing">
                      <Art />
                    </div>
                    <span className="art__caption">{plate.caption}</span>
                  </div>
                </div>
              </ImageReveal>
              <figcaption>{plate.fig}</figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
