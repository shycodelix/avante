"use client";

import { ImageReveal, Reveal } from "@motion-commons/motion";
import { ConcaveDrawing, PlyDrawing, WheelDrawing } from "./skate-art";

const plates = [
  {
    index: "01",
    title: "Section",
    caption: "Seven-ply maple",
    Art: PlyDrawing,
    direction: "right" as const,
  },
  {
    index: "02",
    title: "Contact",
    caption: "Hard and small, on purpose",
    Art: WheelDrawing,
    direction: "up" as const,
  },
  {
    index: "03",
    title: "Plan",
    caption: "Medium kick, short nose",
    Art: ConcaveDrawing,
    direction: "left" as const,
  },
];

export function Plates() {
  return (
    <section className="build" id="build">
      <div className="build__head">
        <p className="eyebrow">04 / Construction</p>
        <Reveal variant="clip" threshold={0.08}>
          <h2>NOTHING DECORATIVE.</h2>
        </Reveal>
        <p className="build__intro">
          Seven sheets of maple, one piece of shape. The graphic is printed on
          the top; the strength is in the stack underneath it. Trucks, wheels and
          concave are drawn to the same 8.0 pattern the team rides.
        </p>
      </div>

      <div className="plates">
        {plates.map((plate, i) => (
          <figure className="plate" key={plate.index}>
            <ImageReveal
              direction={plate.direction}
              className="plate__reveal"
              delay={i * 120}
              duration={900}
            >
              <div className="plate__art">
                <plate.Art />
              </div>
            </ImageReveal>
            <figcaption>
              <b>
                {plate.index} / {plate.title}
              </b>
              {plate.caption}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
