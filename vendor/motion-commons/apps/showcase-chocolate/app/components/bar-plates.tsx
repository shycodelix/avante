import { ImageReveal, Reveal } from "@motion-commons/motion";
import { Bar } from "./bar";

type Art = "snap" | "conche" | "wrap";

type Plate = {
  number: string;
  title: string;
  copy: string;
  meta: string;
  art: Art;
  direction: "up" | "right";
};

const plates: Plate[] = [
  {
    number: "01",
    title: "The snap",
    copy: "Twelve scored pieces to a bar. Break one and the rest keeps its line.",
    meta: "70% HUILA · 12 PIECES",
    art: "snap",
    direction: "up",
  },
  {
    number: "02",
    title: "The conche",
    copy: "Nine days of slow stirring at low warmth. The sharp edges go; the fruit stays.",
    meta: "9 DAYS · CONTINUOUS STIRRING",
    art: "conche",
    direction: "right",
  },
  {
    number: "03",
    title: "The wrap",
    copy: "Twelve bars to a batch, folded and labelled by hand. When they are gone, we make the next batch.",
    meta: "12 BARS · BATCH NO. 70",
    art: "wrap",
    direction: "up",
  },
];

function ConcheArt() {
  return (
    <svg className="art-svg" viewBox="0 0 200 240" aria-hidden="true">
      <rect width="200" height="240" fill="#1a120e" />
      <ellipse cx="100" cy="178" rx="70" ry="18" fill="none" stroke="#f2e8d8" strokeWidth="1.4" opacity="0.5" />
      <path d="M40 120c0 40 120 40 120 0V78c0-28-120-28-120 0z" fill="none" stroke="#f2e8d8" strokeWidth="1.8" />
      <ellipse cx="70" cy="118" rx="22" ry="34" fill="none" stroke="#c45c26" strokeWidth="2" />
      <ellipse cx="130" cy="118" rx="22" ry="34" fill="none" stroke="#c45c26" strokeWidth="2" />
      <line x1="48" y1="118" x2="152" y2="118" stroke="#f2e8d8" strokeWidth="2.5" />
      <circle cx="100" cy="118" r="8" fill="none" stroke="#f2e8d8" strokeWidth="1.6" />
      <path d="M88 48h24l10 28H78z" fill="#f2e8d8" opacity="0.2" stroke="#f2e8d8" strokeWidth="1.2" />
      <text x="16" y="220" fill="#c45c26" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em" }}>
        9-DAY CONCHE
      </text>
    </svg>
  );
}

function WrapArt() {
  return (
    <svg className="art-svg" viewBox="0 0 200 240" aria-hidden="true">
      <rect width="200" height="240" fill="#1a120e" />
      <rect x="36" y="40" width="128" height="160" fill="#f2e8d8" stroke="#f2e8d8" />
      <rect x="36" y="96" width="128" height="28" fill="#c45c26" />
      <text x="48" y="115" fill="#1a120e" style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "0.14em" }}>
        70 / HUILA
      </text>
      <path d="M36 40h128M36 200h128" stroke="#1a120e" strokeWidth="1" opacity="0.35" />
      {Array.from({ length: 5 }, (_, i) => (
        <line key={i} x1={52 + i * 24} y1="48" x2={52 + i * 24} y2="88" stroke="#1a120e" strokeWidth="0.8" opacity="0.35" />
      ))}
      <text x="44" y="188" fill="#1a120e" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em" }}>
        BATCH NO. 70
      </text>
      <text x="16" y="220" fill="#c45c26" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em" }}>
        HAND FOLDED
      </text>
    </svg>
  );
}

function PlateScene({ plate }: { plate: Plate }) {
  return (
    <div className={`plate__scene plate__scene--${plate.art}`}>
      <span className="plate__index">PLATE {plate.number} / 03</span>
      <div className="plate__art" aria-hidden="true">
        {plate.art === "snap" && (
          <span className="art__snap">
            <Bar />
          </span>
        )}
        {plate.art === "conche" && <ConcheArt />}
        {plate.art === "wrap" && <WrapArt />}
      </div>
      <span className="plate__stamp">CACAO / 70 · HUILA</span>
    </div>
  );
}

export function BarPlates() {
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
            <p>{plate.copy}</p>
            <span className="plate__caption-note">{plate.meta}</span>
          </Reveal>
        </article>
      ))}
    </div>
  );
}
