"use client";

import { ImageReveal } from "@motion-commons/motion";
import { CompactSvg, FinishPlateSvg, FormulaSvg } from "./illustrations";

const plates = [
  {
    index: "01",
    type: "THE OBJECT",
    title: "One shell. Every shade.",
    copy:
      "Cast aluminium, a flat mirror and a magnetic seat. The pan lifts out with a press from the back; the shell stays with you for years.",
    meta: ["ALUMINIUM", "MAGNETIC PAN", "4.2 G"],
    art: CompactSvg,
  },
  {
    index: "02",
    type: "THE FORMULA",
    title: "Six jobs, six pans.",
    copy:
      "Sheer, build, matte, satin, glow and cover. Each formula is pressed at its own density, so the pan does what its label says.",
    meta: ["6 FORMULAS", "TALC-FREE BASE", "LOT 02"],
    art: FormulaSvg,
  },
  {
    index: "03",
    type: "THE SURFACE",
    title: "Two ways to catch light.",
    copy:
      "Matte sits flat and dry. Satin holds one low, even reflection. No shimmer, no gloss, no filter required between the two.",
    meta: ["02 FINISHES", "MATTE / SATIN", "NO GLITTER"],
    art: FinishPlateSvg,
  },
] as const;

/** Three vector-drawn plates: the shell, the formulas and the finishes. */
export function CompactPlates() {
  return (
    <div className="plates">
      {plates.map((plate, index) => {
        const direction: "up" | "left" = index === 2 ? "left" : "up";
        const Art = plate.art;

        return (
          <article className="plate" key={plate.index}>
            <ImageReveal
              className="plate__reveal"
              direction={direction}
              duration={950}
              delay={index * 110}
            >
              <div className="plate__card">
                <div className="plate__top">
                  <span>
                    {plate.index} / {plate.type}
                  </span>
                  <span>PIGMENT</span>
                </div>

                <div className="plate__art">
                  <Art />
                </div>

                <div className="plate__meta">
                  {plate.meta.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              </div>
            </ImageReveal>

            <h3 className="plate__title">{plate.title}</h3>
            <p className="plate__copy">{plate.copy}</p>
          </article>
        );
      })}
    </div>
  );
}
