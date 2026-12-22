"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";
import { FeedDrawing, NibDrawing, SideDrawing } from "./drawings";

export function Plates() {
  return (
    <section className="object" id="object">
      <Parallax className="object__ghost" distance={150} axis="y">
        <span aria-hidden="true">01</span>
      </Parallax>

      <div className="object__head">
        <span className="eyebrow">03 / The object</span>
        <h2>Drawn, then ground.</h2>
        <p>
          Three views of one pen: the side, the nib, and the path ink takes from
          the converter to the page. Every line is measured before it is cut.
        </p>
      </div>

      <div className="plates">
        <figure className="plate">
          <ImageReveal className="plate__reveal" direction="left" duration={900}>
            <div className="plate__canvas">
              <SideDrawing />
            </div>
          </ImageReveal>
          <figcaption>
            <span>01</span> Cast acrylic body, brass threads
          </figcaption>
        </figure>

        <figure className="plate">
          <ImageReveal
            className="plate__reveal"
            direction="up"
            duration={900}
            delay={120}
          >
            <div className="plate__canvas">
              <NibDrawing />
            </div>
          </ImageReveal>
          <figcaption>
            <span>02</span> Twenty-one millimetres of writing face
          </figcaption>
        </figure>

        <figure className="plate">
          <ImageReveal
            className="plate__reveal"
            direction="right"
            duration={900}
            delay={240}
          >
            <div className="plate__canvas">
              <FeedDrawing />
            </div>
          </ImageReveal>
          <figcaption>
            <span>03</span> Ebonite feed, tuned by hand
          </figcaption>
        </figure>
      </div>

      <div className="object__legend">
        <span>PLATE SERIES / 01 — 03</span>
        <span>LINE WORK / ORIGINAL VECTOR</span>
        <span>DIMENSIONS / MILLIMETRES</span>
      </div>
    </section>
  );
}
