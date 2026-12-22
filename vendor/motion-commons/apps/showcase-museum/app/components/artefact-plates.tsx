"use client";

import { ImageReveal, Reveal } from "@motion-commons/motion";
import { ChairStudyArt, PosterStudyArt, SystemStudyArt } from "./illustrations";

const PLATES = [
  {
    id: "I",
    type: "Form",
    glyph: "04",
    caption: "Chair no. 04 · accession 1956.04",
    micro: "BENT PLYWOOD / 1956",
    Study: ChairStudyArt,
    direction: "up" as const,
  },
  {
    id: "II",
    type: "Sign",
    glyph: "Aa",
    caption: "Alphabet poster · accession 1968.09",
    micro: "SCREENPRINT / 1968",
    Study: PosterStudyArt,
    direction: "right" as const,
  },
  {
    id: "III",
    type: "System",
    glyph: "12",
    caption: "Modular kit · accession 1974.12",
    micro: "PACKAGING KIT / 1974",
    Study: SystemStudyArt,
    direction: "up" as const,
  },
] as const;

export function ArtefactPlates() {
  return (
    <section className="plates" id="plates" aria-label="Catalogue plates">
      <div className="plates__head">
        <div>
          <span className="label">02 / Catalogue plates</span>
          <Reveal as="h2" className="section-title" threshold={0.08}>
            Three objects, drawn in type.
          </Reveal>
        </div>
        <Reveal as="p" className="plates__intro" variant="up" delay={120} threshold={0.08}>
          A plate is a way of looking twice. Each one reduces an object to a
          number, a word and a handful of rules — enough to recognise it, not
          enough to finish it.
        </Reveal>
      </div>

      <div className="plates__grid">
        {PLATES.map((plate, index) => {
          const Study = plate.Study;
          return (
            <figure className="plate" key={plate.id}>
              <ImageReveal
                className="plate__window"
                direction={plate.direction}
                mode="scroll"
                start="enter"
                end="center"
                delay={index * 110}
              >
                <div className="plate__art">
                  <span className="plate__glyph" aria-hidden="true">
                    {plate.glyph}
                  </span>
                  <Study />
                  <span className="plate__micro">{plate.micro}</span>
                </div>
              </ImageReveal>
              <figcaption className="plate__caption">
                <span>Plate {plate.id} / {plate.type}</span>
                <span>{plate.caption}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
