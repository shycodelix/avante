"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";
import { BedArt, BowlArt, LeashArt } from "./artwork";

const PLATES = [
  {
    no: "01",
    name: "Field Leash",
    note: "Cotton webbing, padded grip, swivel clasp. Made in 42 sizes.",
    art: "leash",
    direction: "up" as const,
  },
  {
    no: "02",
    name: "Slow Bowl",
    note: "Matt stoneware on a cork ring. Two volumes: 18 cm and 24 cm.",
    art: "bowl",
    direction: "left" as const,
  },
  {
    no: "03",
    name: "Quiet Bed",
    note: "Quilted base, zip-off washable cover, three footprints.",
    art: "bed",
    direction: "up" as const,
  },
] as const;

function PlateArt({ kind }: { kind: (typeof PLATES)[number]["art"] }) {
  if (kind === "leash") return <LeashArt className="plate__svg" />;
  if (kind === "bowl") return <BowlArt className="plate__svg" />;
  return <BedArt className="plate__svg" />;
}

export function Plates() {
  return (
    <section className="plates" id="line">
      <div className="wrap">
        <div className="section-head section-head--split">
          <span className="eyebrow">03 / The 2026 line</span>
          <h2 className="section-title">Three collections, drawn flat and made plain.</h2>
        </div>

        <div className="plates__grid">
          {PLATES.map((plate, index) => (
            <Parallax
              className="plates__cell"
              key={plate.no}
              distance={index === 1 ? 48 : 32}
              reverse={index === 1}
            >
              <ImageReveal
                className="plate"
                direction={plate.direction}
                duration={1000}
                delay={index * 90}
              >
                <figure className="plate__inner">
                  <div className={`plate__art plate__art--${plate.art}`} aria-hidden="true">
                    <span className="plate__index">{plate.no} / 03</span>
                    <PlateArt kind={plate.art} />
                    <span className="plate__seal" />
                  </div>
                  <figcaption className="plate__meta">
                    <h3>{plate.name}</h3>
                    <p>{plate.note}</p>
                  </figcaption>
                </figure>
              </ImageReveal>
            </Parallax>
          ))}
        </div>
      </div>
    </section>
  );
}
