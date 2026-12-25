import { ImageReveal, Reveal } from "@motion-commons/motion";
import { BottleArt } from "./bottle-art";

type Tone = "orange" | "paper" | "ink";

type Bottle = {
  number: string;
  name: string;
  kind: "citrus" | "ginger" | "green";
  subtitle: string;
  note: string;
  tone: Tone;
  direction: "up" | "left" | "right";
};

const bottles: Bottle[] = [
  {
    number: "01",
    name: "CITRUS",
    kind: "citrus",
    subtitle: "ORANGE · LEMON · GINGER",
    note: "The one we reach for before the coffee is ready.",
    tone: "orange",
    direction: "up",
  },
  {
    number: "02",
    name: "GINGER",
    kind: "ginger",
    subtitle: "APPLE · GINGER · LEMON",
    note: "A slow heat that stays after the bottle is empty.",
    tone: "paper",
    direction: "left",
  },
  {
    number: "03",
    name: "GREEN",
    kind: "green",
    subtitle: "APPLE · CUCUMBER · LIME",
    note: "The least sweet thing we make, on purpose.",
    tone: "ink",
    direction: "right",
  },
];

export function BottlePlates() {
  return (
    <div className="bottles">
      {bottles.map((bottle, index) => (
        <article className="bottle-plate" key={bottle.number}>
          <ImageReveal
            className="bottle-plate__window"
            direction={bottle.direction}
            duration={1000}
            delay={index * 80}
          >
            <div className="bottle-plate__scene">
              <BottleArt
                number={bottle.number}
                name={bottle.name}
                subtitle={bottle.subtitle}
                kind={bottle.kind}
                tone={bottle.tone}
              />
            </div>
          </ImageReveal>
          <Reveal as="div" className="bottle-plate__caption" variant="up" delay={index * 90}>
            <span className="bottle-plate__title">
              {bottle.number} — {bottle.name}
            </span>
            <p>{bottle.subtitle}</p>
            <span>{bottle.note}</span>
          </Reveal>
        </article>
      ))}
    </div>
  );
}
