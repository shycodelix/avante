"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";
import {
  CreamJar,
  DropperBottle,
  MaskTube,
  PlateRuler,
} from "./skincare-art";

const products = [
  {
    index: "01",
    type: "DROPPER",
    title: "The treatment.",
    copy:
      "Four drops of 10% niacinamide with panthenol, pressed into damp skin. Sixty seconds to absorb before anything else touches it.",
    meta: ["30 ML", "10% NIACINAMIDE", "BATCH 04-A"],
    batch: "BATCH 04-A / FILL 11.04",
    Art: DropperBottle,
  },
  {
    index: "02",
    type: "JAR",
    title: "The seal.",
    copy:
      "A pea-sized layer of 5% panthenol cream. It holds water in the skin without a film. Morning and night, after the serum.",
    meta: ["50 ML", "5% PANTHENOL", "BATCH 04-B"],
    batch: "BATCH 04-B / FILL 11.04",
    Art: CreamJar,
  },
  {
    index: "03",
    type: "TUBE",
    title: "The reset.",
    copy:
      "A ten-minute layer of 2% beta-glucan twice a week. Recommended for the days when skin looks tight or has had too much sun.",
    meta: ["75 ML", "2% BETA-GLUCAN", "BATCH 04-C"],
    batch: "BATCH 04-C / FILL 11.04",
    Art: MaskTube,
  },
];

/** Three drawn product plates, uncovered as they enter the viewport. */
export function RoutinePlates() {
  return (
    <div className="plates">
      {products.map((product, index) => {
        const direction: "up" | "left" = index === 2 ? "left" : "up";

        return (
          <article className="plate" key={product.index}>
            <span className="plate__ghost" aria-hidden="true">
              {product.index}
            </span>

            <ImageReveal
              className="plate__reveal"
              direction={direction}
              duration={900}
              delay={index * 100}
            >
              <div className={`plate__card plate__card--${product.type.toLowerCase()}`}>
                <div className="plate__top">
                  <span>
                    {product.index} / {product.type}
                  </span>
                  <span>SKIN / 04</span>
                </div>

                <div className="plate__art">
                  <product.Art />
                </div>

                <div className="plate__meta">
                  {product.meta.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              </div>
            </ImageReveal>

            <h3 className="plate__title">{product.title}</h3>
            <p className="plate__copy">{product.copy}</p>

            <Parallax className="plate__drift" distance={60} reverse={index === 1}>
              <PlateRuler label={product.batch} />
            </Parallax>
          </article>
        );
      })}
    </div>
  );
}
