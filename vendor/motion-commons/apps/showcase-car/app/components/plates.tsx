"use client";

import { ImageReveal, Parallax, Reveal } from "@motion-commons/motion";
import { CarFront, CarInterior, CarSide, PlanDrawing } from "./car-art";

export function Plates() {
  return (
    <section className="story" id="story">
      <Parallax distance={180} className="story__ghost">
        <PlanDrawing />
      </Parallax>

      <div className="story__head">
        <p className="eyebrow">04 / 05 — The machine, in three plates</p>
        <Reveal variant="clip" threshold={0.08}>
          <h2>
            FORM FOLLOWS
            <br />
            THE CURRENT.
          </h2>
        </Reveal>
        <p className="story__intro">
          One body, drawn around a battery floor and two motors. Nothing is
          added for effect: the line is short because the wheelbase is long,
          and the face is flat because air is the only thing it has to argue
          with.
        </p>
      </div>

      <div className="plates">
        <figure className="plate">
          <ImageReveal direction="up" className="plate__reveal" duration={1000}>
            <div className="plate__canvas">
              <CarSide />
            </div>
          </ImageReveal>
          <figcaption>
            <span>Plate 01 — Elevation</span>
            <span>Length 4,892 mm · wheelbase 2,950 mm</span>
          </figcaption>
        </figure>

        <figure className="plate">
          <ImageReveal direction="right" className="plate__reveal" duration={1000} delay={120}>
            <div className="plate__canvas">
              <CarFront />
            </div>
          </ImageReveal>
          <figcaption>
            <span>Plate 02 — Face</span>
            <span>Continuous light bar · Cd 0.21</span>
          </figcaption>
        </figure>

        <figure className="plate">
          <ImageReveal direction="up" className="plate__reveal" duration={1000} delay={240}>
            <div className="plate__canvas">
              <CarInterior />
            </div>
          </ImageReveal>
          <figcaption>
            <span>Plate 03 — Cabin</span>
            <span>Single display · 37 dB at 100 km/h</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
