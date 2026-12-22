"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";
import { BottleArt, CutMark, type BottleVariant } from "./art";

const expressions: {
  code: string;
  name: string;
  style: string;
  tag: string;
  strength: string;
  extra: string;
  line: string;
}[] = [
  {
    code: "01",
    name: "Cask Eight",
    style: "SINGLE CASK / 8 YEARS",
    tag: "FIRST FILL OAK",
    strength: "46% ABV",
    extra: "DRAWN 2025",
    line: "Filled in 2017, drawn in 2025. Eight years of oak and nothing taken out of it.",
  },
  {
    code: "02",
    name: "High Cut",
    style: "HEART OF THE RUN",
    tag: "46% AT THE CUT",
    strength: "NO DILUTION",
    extra: "UNFILTERED",
    line: "The middle of the second run, kept at strength. Warm, dry, and short on the finish.",
  },
  {
    code: "03",
    name: "Still 120",
    style: "SMALL BATCH / 03 A YEAR",
    tag: "120L COPPER STILL",
    strength: "CUT BY NOSE",
    extra: "NUMBERED BY HAND",
    line: "Two charges a week, cut by hand. Only three expressions from this room each year.",
  },
];

/** Three drawn bottles, each uncovered behind a moving clip edge. */
export function BottlePlates() {
  return (
    <div className="bottles">
      {expressions.map((expression, index) => (
        <article className="bottle" key={expression.code}>
          <ImageReveal
            className="bottle__reveal"
            direction={index === 1 ? "left" : "up"}
            duration={950}
            delay={index * 90}
          >
            <div className="bottle-label">
              <div className="bottle-label__top">
                <span>{expression.code} / 03</span>
                <span>DISTIL / 03</span>
              </div>

              <div className="bottle-label__art">
                <BottleArt variant={index as BottleVariant} />
              </div>

              <Parallax
                className="bottle__seal"
                distance={26}
                reverse={index % 2 === 1}
              >
                <CutMark />
              </Parallax>

              <div className="bottle-label__meta">
                <span>{expression.strength}</span>
                <span>{expression.extra}</span>
                <span>{expression.tag}</span>
              </div>
            </div>
          </ImageReveal>

          <h3 className="bottle__title">{expression.name}</h3>
          <p className="bottle__style">{expression.style}</p>
          <p className="bottle__copy">{expression.line}</p>
        </article>
      ))}
    </div>
  );
}
