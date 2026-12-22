import { ImageReveal, Reveal } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { Leaf, type LeafShape, type LeafTone } from "./leaf";

type Sprig = {
  tilt: number;
  length: string;
  size: string;
  tone: LeafTone;
  shape: LeafShape;
};

type Plate = {
  number: string;
  title: string;
  plant: string;
  nursery: string;
  light: string;
  water: string;
  direction: "up" | "right";
  sprigs: Sprig[];
};

const plates: Plate[] = [
  {
    number: "01",
    title: "The sill",
    plant: "Pothos",
    nursery: "Fern Hollow",
    light: "North window",
    water: "Every 10 days",
    direction: "up",
    sprigs: [
      { tilt: -36, length: "52%", size: "clamp(36px, 4vw, 58px)", tone: "accent", shape: "heart" },
      { tilt: -9, length: "70%", size: "clamp(38px, 4.4vw, 64px)", tone: "ink", shape: "oval" },
      { tilt: 25, length: "58%", size: "clamp(34px, 3.8vw, 54px)", tone: "pale", shape: "round" },
    ],
  },
  {
    number: "02",
    title: "The floor",
    plant: "Ficus lyrata",
    nursery: "Yard Gate",
    light: "Two metres from glass",
    water: "Once a week",
    direction: "right",
    sprigs: [
      { tilt: -28, length: "78%", size: "clamp(40px, 4.6vw, 68px)", tone: "ink", shape: "oval" },
      { tilt: 3, length: "92%", size: "clamp(44px, 5vw, 74px)", tone: "accent", shape: "split" },
      { tilt: 33, length: "74%", size: "clamp(38px, 4.4vw, 62px)", tone: "pale", shape: "lance" },
    ],
  },
  {
    number: "03",
    title: "The desk",
    plant: "Sansevieria",
    nursery: "Quarry Green",
    light: "Low, steady light",
    water: "Every 14 days",
    direction: "up",
    sprigs: [
      { tilt: -22, length: "66%", size: "clamp(34px, 3.8vw, 54px)", tone: "pale", shape: "striped" },
      { tilt: 2, length: "84%", size: "clamp(36px, 4.2vw, 60px)", tone: "accent", shape: "striped" },
      { tilt: 27, length: "62%", size: "clamp(32px, 3.6vw, 50px)", tone: "ink", shape: "lance" },
    ],
  },
];

function PlateScene({ plate }: { plate: Plate }) {
  return (
    <div className={`plate__scene plate__scene--${plate.number}`}>
      <span className="plate__index">PLATE {plate.number} / 03</span>
      <div className="plate__background" aria-hidden="true">
        <span className="plate__windowframe" />
        <span className="plate__lightmark" />
        {[0, 1, 2, 3, 4].map((line) => (
          <span className="plate__floorline" key={line} style={{ bottom: `${6 + line * 7}%` }} />
        ))}
      </div>
      <div className="plate__pot" aria-hidden="true">
        {plate.sprigs.map((sprig, index) => (
          <span
            className="plate__sprig"
            key={index}
            style={
              {
                "--tilt": `${sprig.tilt}deg`,
                "--counter": `${-sprig.tilt}deg`,
                "--length": sprig.length,
                "--size": sprig.size,
              } as CSSProperties
            }
          >
            <Leaf tone={sprig.tone} shape={sprig.shape} />
          </span>
        ))}
        <span className="plate__potbody" />
      </div>
      <span className="plate__dimension" aria-hidden="true">
        ↕ {plate.number === "02" ? "1.8 M FROM GLASS" : "30 CM POT"}
      </span>
      <span className="plate__stamp">LEAF / 02 · BRISTOL</span>
    </div>
  );
}

export function PotPlates() {
  return (
    <div className="plates">
      {plates.map((plate, index) => (
        <article className="plate" key={plate.number}>
          <ImageReveal
            className="plate__window"
            direction={plate.direction}
            duration={1050}
            delay={index * 90}
          >
            <PlateScene plate={plate} />
          </ImageReveal>
          <Reveal as="div" className="plate__caption" variant="up" delay={index * 80}>
            <span className="plate__caption-title">
              {plate.number} — {plate.title}
            </span>
            <p>{plate.plant}</p>
            <span className="plate__caption-note">
              {plate.nursery} · {plate.light} · {plate.water}
            </span>
          </Reveal>
        </article>
      ))}
    </div>
  );
}
