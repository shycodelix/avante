"use client";

import { ImageReveal, Reveal } from "@motion-commons/motion";
import {
  BlanketArt,
  SleepSackArt,
  TrouserArt,
  WrapShirtArt,
} from "./baby-illustrations";

const PLATES = [
  {
    no: "01",
    name: "The Wrap Shirt",
    note: "Opens flat at the side. 190 gsm organic interlock, flatlocked seams, shoulder snaps.",
    Art: WrapShirtArt,
    direction: "up" as const,
  },
  {
    no: "02",
    name: "The Footed Trouser",
    note: "Wider gusset, integrated feet, reinforced knees. Organic jersey, 2×2 rib at the ankle.",
    Art: TrouserArt,
    direction: "up" as const,
  },
  {
    no: "03",
    name: "The Sleep Sack",
    note: "2.5 TOG organic cotton fill with a two-way zip for changes that cannot wait.",
    Art: SleepSackArt,
    direction: "up" as const,
  },
  {
    no: "04",
    name: "The Folded Blanket",
    note: "One layer of organic cotton jersey, bound edge, 70 × 90 cm. It gets softer with every wash.",
    Art: BlanketArt,
    direction: "up" as const,
  },
];

export function LayettePlates() {
  return (
    <section className="layette" id="layette">
      <div className="wrap">
        <div className="section-head section-head--split">
          <span className="eyebrow">02 / Layette plates</span>
          <h2 className="section-title">Four pieces, cut from one certified cloth.</h2>
        </div>

        <div className="layette__grid">
          {PLATES.map((plate, index) => {
            const Art = plate.Art;
            return (
              <article className="layette__cell" key={plate.no}>
                <ImageReveal
                  className="plate"
                  direction={plate.direction}
                  duration={1000}
                  delay={(index % 2) * 90}
                >
                  <figure className="plate__inner">
                    <div className="plate__art">
                      <span className="plate__index">
                        {plate.no} / 04
                      </span>
                      <Art />
                    </div>
                  </figure>
                </ImageReveal>
                <Reveal className="plate__meta" delay={120 + index * 40}>
                  <h3>{plate.name}</h3>
                  <p>{plate.note}</p>
                </Reveal>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
