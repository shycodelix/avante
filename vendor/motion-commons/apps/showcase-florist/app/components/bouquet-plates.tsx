import { ImageReveal, Reveal } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { Flower, Stem } from "./flower";

type Tone = "paper" | "ink" | "accent" | "outline";

type Sprig = {
  left: string;
  height: string;
  rotate: number;
  size: string;
  tone: Tone;
  petals: number;
};

type Plate = {
  number: string;
  title: string;
  recipe: string;
  note: string;
  direction: "up" | "right";
  sprigs: Sprig[];
};

const plates: Plate[] = [
  {
    number: "01",
    title: "The table",
    recipe: "Ranunculus · hellebore · seeded eucalyptus",
    note: "Low, wide, and cut short enough to see across.",
    direction: "up",
    sprigs: [
      { left: "18%", height: "72%", rotate: -24, size: "34%", tone: "accent", petals: 7 },
      { left: "36%", height: "88%", rotate: -8, size: "32%", tone: "paper", petals: 5 },
      { left: "54%", height: "82%", rotate: 11, size: "30%", tone: "ink", petals: 6 },
      { left: "70%", height: "68%", rotate: 26, size: "28%", tone: "outline", petals: 8 },
    ],
  },
  {
    number: "02",
    title: "The doorway",
    recipe: "Tulip · aster · curly willow",
    note: "Tall enough to greet you before you are inside.",
    direction: "right",
    sprigs: [
      { left: "22%", height: "84%", rotate: -12, size: "28%", tone: "ink", petals: 6 },
      { left: "40%", height: "94%", rotate: -2, size: "32%", tone: "paper", petals: 6 },
      { left: "56%", height: "88%", rotate: 9, size: "28%", tone: "accent", petals: 5 },
      { left: "72%", height: "76%", rotate: 21, size: "26%", tone: "outline", petals: 8 },
    ],
  },
  {
    number: "03",
    title: "The hand",
    recipe: "Aster · ranunculus · ruscus",
    note: "Small, dense, and tied to carry in one hand.",
    direction: "up",
    sprigs: [
      { left: "24%", height: "74%", rotate: -20, size: "32%", tone: "outline", petals: 8 },
      { left: "42%", height: "90%", rotate: -5, size: "36%", tone: "accent", petals: 7 },
      { left: "58%", height: "80%", rotate: 14, size: "34%", tone: "paper", petals: 5 },
      { left: "72%", height: "66%", rotate: 28, size: "28%", tone: "ink", petals: 6 },
    ],
  },
];

function PlateScene({ plate }: { plate: Plate }) {
  return (
    <div className={`plate__scene plate__scene--${plate.number}`}>
      <span className="plate__index">PLATE {plate.number} / 03</span>
      <div className="plate__bouquet" aria-hidden="true">
        {plate.sprigs.map((sprig, index) => (
          <span
            className="plate__sprig"
            key={index}
            style={
              {
                "--left": sprig.left,
                "--height": sprig.height,
                "--rotate": `${sprig.rotate}deg`,
                "--size": sprig.size,
              } as CSSProperties
            }
          >
            <Flower tone={sprig.tone} petals={sprig.petals} />
            <Stem bend={sprig.rotate / 3} leaves={index % 2 === 0} />
          </span>
        ))}
        <span className="plate__wrap" />
      </div>
      <span className="plate__stamp">STEM / 05 · PORTLAND, OR</span>
    </div>
  );
}

export function BouquetPlates() {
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
          <Reveal as="div" className="plate__caption" variant="up" delay={index * 80} threshold={0.08}>
            <span className="plate__caption-title">
              {plate.number} — {plate.title}
            </span>
            <p>{plate.recipe}</p>
            <span className="plate__caption-note">{plate.note}</span>
          </Reveal>
        </article>
      ))}
    </div>
  );
}
