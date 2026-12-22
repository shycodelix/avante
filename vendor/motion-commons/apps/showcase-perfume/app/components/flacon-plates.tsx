"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";
import { PlateArt, type PlateKind } from "./drawings";

const plates = [
  {
    index: "01",
    label: "THE FLACON",
    title: "Held, not hidden.",
    copy:
      "Fifty millilitres of concentrate in heavy clear glass. The cap is turned from a single block, the sprayer is brass, and the bottle sits flat on a desk.",
    meta: ["50 ML", "CLEAR GLASS", "BATCH 07"],
    art: "bottle" as PlateKind,
  },
  {
    index: "02",
    label: "THE FORMULA",
    title: "Twenty-two percent.",
    copy:
      "Bergamot opens cold and bitter. Iris takes the middle four hours. Cedar and labdanum hold the last eight. One concentration, no lighter version.",
    meta: ["22%", "EAU DE PARFUM", "MACERATED 6 WEEKS"],
    art: "formula" as PlateKind,
  },
  {
    index: "03",
    label: "THE SEAL",
    title: "A number, not a name.",
    copy:
      "Seven runs a year, 200 bottles each. Batch 07 is stamped on the neck and recorded on the card folded inside the box.",
    meta: ["BATCH 07", "200 BOTTLES", "FILLED BY HAND"],
    art: "seal" as PlateKind,
  },
];

/** Three measured product plates, uncovered as they enter the viewport. */
export function FlaconPlates() {
  return (
    <div className="plates">
      {plates.map((plate, index) => {
        const direction: "up" | "right" = index === 1 ? "right" : "up";

        return (
          <article className="plate" key={plate.index}>
            <Parallax className="plate__drift" distance={24} reverse={index % 2 === 1}>
              <span aria-hidden="true">{plate.index}</span>
            </Parallax>

            <ImageReveal
              className="plate__reveal"
              direction={direction}
              duration={950}
              delay={index * 90}
            >
              <div className={`plate__card plate__card--${plate.art}`}>
                <div className="plate__top">
                  <span>
                    {plate.index} / {plate.label}
                  </span>
                  <span>NOIR / 07</span>
                </div>

                <div className="plate__art" aria-hidden="false">
                  <PlateArt kind={plate.art} />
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
