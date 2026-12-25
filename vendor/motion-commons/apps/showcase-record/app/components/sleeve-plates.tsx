import { ImageReveal, Parallax, Reveal } from "@motion-commons/motion";
import { SleeveArt, type SleeveKind } from "./sleeve-art";

const sleeves: Array<{
  cat: string;
  title: string;
  artist: string;
  kind: SleeveKind;
  tone: "one" | "two" | "three";
  direction: "up" | "right";
  delay?: number;
}> = [
  {
    cat: "SA—018 / 2026",
    title: "Half Light",
    artist: "Noor & The Shift",
    kind: "half-light",
    tone: "one",
    direction: "up",
  },
  {
    cat: "SA—011 / 2025",
    title: "Low Room",
    artist: "Dusk Transit",
    kind: "low-room",
    tone: "two",
    direction: "right",
    delay: 120,
  },
  {
    cat: "SA—015 / 2026",
    title: "Tape Hiss",
    artist: "Velvet Static",
    kind: "tape-hiss",
    tone: "three",
    direction: "up",
    delay: 240,
  },
];

export function SleevePlates() {
  return (
    <section className="plates" id="sleeves">
      <div className="shell">
        <div className="plates__head">
          <span className="eyebrow">04 / Sleeves</span>
          <Reveal as="h2" className="section-title" variant="up" threshold={0.08}>
            Marks for the crate.
          </Reveal>
          <p>
            Two-colour silkscreen on 300 g board, no photography and no borrowed
            type. One mark per release, printed large enough to find flat in a
            drawer of sleeves.
          </p>
        </div>

        <div className="plates__stage">
          <Parallax className="plates__ghost" distance={160} axis="y" reverse>
            <span aria-hidden="true">018</span>
          </Parallax>

          <div className="plates__grid">
            {sleeves.map((sleeve) => (
              <ImageReveal
                key={sleeve.cat}
                className="plates__wrap"
                direction={sleeve.direction}
                delay={sleeve.delay}
                duration={900}
              >
                <article className={`plate plate--${sleeve.tone}`}>
                  <span className="plate__cat">{sleeve.cat}</span>
                  <div className="plate__art">
                    <SleeveArt kind={sleeve.kind} />
                  </div>
                  <div className="plate__text">
                    <span className="plate__title">{sleeve.title}</span>
                    <span className="plate__artist">{sleeve.artist}</span>
                  </div>
                </article>
              </ImageReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
