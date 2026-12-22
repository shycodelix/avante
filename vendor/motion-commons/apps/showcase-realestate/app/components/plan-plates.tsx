"use client";

import { ImageReveal } from "@motion-commons/motion";
import { PlanArt, type PlanKind } from "./plan-art";

const plates: Array<{
  number: string;
  title: string;
  meta: string;
  caption: string;
  kind: PlanKind;
}> = [
  {
    number: "01",
    title: "Site / Kade 14",
    meta: "1:500 / ROTTERDAM",
    caption:
      "Boundary, right of light, and the retained brick spine. Buildable area 612 m². Street edge measured at 42.8 m.",
    kind: "site",
  },
  {
    number: "02",
    title: "Section / Typical floor",
    meta: "1:100 / BUILDING B",
    caption:
      "2.9 m clear height, core against the party wall, cross ventilation through the living room. Levels from ±0.00 to +8.70.",
    kind: "section",
  },
  {
    number: "03",
    title: "Elevation / Street face",
    meta: "1:200 / WEST FACE",
    caption:
      "Six bays kept. Three new openings, each 2.1 m wide, cut only where the survey allows. One entrance, no lobby theatre.",
    kind: "elevation",
  },
];

export function PlanPlates() {
  return (
    <div className="sheets__grid">
      {plates.map((plate) => (
        <article className="sheet" key={plate.number}>
          <div className="sheet__head">
            <span>PLATE {plate.number}</span>
            <span>{plate.meta}</span>
          </div>

          <ImageReveal className="sheet__reveal" direction="up" duration={950}>
            <div className="sheet__paper"><div className="sheet__drawing">
                <PlanArt kind={plate.kind} />
              </div>
              <span className="sheet__stamp">SURVEY / 2025</span>
            </div>
          </ImageReveal>

          <div className="sheet__foot">
            <h3>{plate.title}</h3>
            <p>{plate.caption}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
