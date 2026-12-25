"use client";

import { ImageReveal, Reveal } from "@motion-commons/motion";

/** Original bench drawings. Every plate is authored as vector geometry. */
function SensorStack() {
  return (
    <svg className="plate-art" viewBox="0 0 400 300" aria-hidden="true">
      <g className="plate-art__grid" aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => (
          <line key={`v${index}`} x1={index * 50} y1="10" x2={index * 50} y2="290" />
        ))}
        {Array.from({ length: 7 }, (_, index) => (
          <line key={`h${index}`} x1="10" y1={index * 50} x2="390" y2={index * 50} />
        ))}
      </g>
      <rect className="plate-art__layer" x="60" y="38" width="280" height="44" />
      <rect className="plate-art__layer plate-art__layer--warm" x="76" y="96" width="248" height="40" />
      <rect className="plate-art__layer" x="92" y="150" width="216" height="92" />
      {Array.from({ length: 12 }, (_, cell) => (
        <rect
          className="plate-art__pixel"
          key={cell}
          x={102 + (cell % 6) * 34}
          y={160 + Math.floor(cell / 6) * 34}
          width="30"
          height="30"
        />
      ))}
      {Array.from({ length: 6 }, (_, pin) => (
        <g key={pin}>
          <line className="plate-art__bond" x1={104 + pin * 34} y1="150" x2={104 + pin * 34} y2="136" />
          <circle className="plate-art__bond-dot" cx={104 + pin * 34} cy="136" r="3" />
        </g>
      ))}
      <rect className="plate-art__ribbon" x="140" y="242" width="120" height="16" />
      <line className="plate-art__measure" x1="60" y1="278" x2="340" y2="278" />
      <line className="plate-art__measure" x1="60" y1="272" x2="60" y2="284" />
      <line className="plate-art__measure" x1="340" y1="272" x2="340" y2="284" />
      <text className="plate-art__label plate-art__label--accent" x="16" y="28">
        35 MM / 24 MP
      </text>
      <text className="plate-art__label" x="200" y="276" textAnchor="middle">
        6000 × 4000 / 14-BIT RAW
      </text>
    </svg>
  );
}

const PRIMES = [
  { focal: "21", radius: 30, y: 128 },
  { focal: "28", radius: 34, y: 120 },
  { focal: "35", radius: 40, y: 112 },
  { focal: "50", radius: 46, y: 102 },
  { focal: "85", radius: 54, y: 90 },
] as const;

function PrimeSet() {
  return (
    <svg className="plate-art" viewBox="0 0 400 300" aria-hidden="true">
      <g className="plate-art__grid" aria-hidden="true">
        <line x1="20" y1="228" x2="380" y2="228" />
        <line x1="20" y1="60" x2="380" y2="60" />
      </g>
      {PRIMES.map((prime, index) => {
        const cx = 52 + index * 72;
        return (
          <g key={prime.focal}>
            <line className="plate-art__axis" x1={cx} y1="30" x2={cx} y2="228" />
            <circle className="plate-art__prime-mount" cx={cx} cy={prime.y} r={prime.radius + 12} />
            <circle className="plate-art__prime-barrel" cx={cx} cy={prime.y} r={prime.radius} />
            <circle className="plate-art__prime-glass" cx={cx} cy={prime.y} r={prime.radius * 0.56} />
            <circle className="plate-art__prime-core" cx={cx} cy={prime.y} r={prime.radius * 0.2} />
            {Array.from({ length: 12 }, (_, tick) => {
              const angle = (tick * Math.PI) / 6;
              return (
                <line
                  key={tick}
                  className="plate-art__prime-tick"
                  x1={cx + Math.cos(angle) * (prime.radius - 7)}
                  y1={prime.y + Math.sin(angle) * (prime.radius - 7)}
                  x2={cx + Math.cos(angle) * prime.radius}
                  y2={prime.y + Math.sin(angle) * prime.radius}
                />
              );
            })}
            <text className="plate-art__focal" x={cx} y="258" textAnchor="middle">
              {prime.focal} MM
            </text>
          </g>
        );
      })}
      <text className="plate-art__label plate-art__label--accent" x="16" y="28">
        05 PRIMES / ONE MOUNT
      </text>
    </svg>
  );
}

function BodyCasting() {
  return (
    <svg className="plate-art" viewBox="0 0 400 300" aria-hidden="true">
      <g className="plate-art__grid" aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => (
          <line key={`v${index}`} x1={index * 50} y1="10" x2={index * 50} y2="290" />
        ))}
      </g>
      <rect className="plate-art__cast-shell" x="52" y="76" width="296" height="170" rx="10" />
      <rect className="plate-art__cast-top" x="86" y="48" width="212" height="34" rx="4" />
      <polygon className="plate-art__cast-prism" points="170,48 226,48 240,22 156,22" />
      <rect className="plate-art__cast-grip" x="52" y="110" width="58" height="136" rx="6" />
      {Array.from({ length: 6 }, (_, rib) => (
        <line
          className="plate-art__cast-rib"
          key={rib}
          x1="62"
          y1={128 + rib * 20}
          x2="100"
          y2={128 + rib * 20}
        />
      ))}
      <circle className="plate-art__cast-bayonet" cx="226" cy="162" r="62" />
      <circle className="plate-art__cast-bayonet-inner" cx="226" cy="162" r="46" />
      {Array.from({ length: 8 }, (_, tab) => {
        const angle = (tab * Math.PI) / 4;
        return (
          <rect
            className="plate-art__cast-tab"
            key={tab}
            x={222 + Math.cos(angle) * 58}
            y={158 + Math.sin(angle) * 58}
            width="8"
            height="8"
          />
        );
      })}
      <rect className="plate-art__cast-battery" x="136" y="198" width="44" height="48" />
      <circle className="plate-art__cast-dial" cx="318" cy="64" r="20" />
      <line className="plate-art__measure" x1="52" y1="268" x2="348" y2="268" />
      <line className="plate-art__measure" x1="52" y1="262" x2="52" y2="274" />
      <line className="plate-art__measure" x1="348" y1="262" x2="348" y2="274" />
      <text className="plate-art__label plate-art__label--accent" x="16" y="28">
        1.4 MM MAGNESIUM WALL
      </text>
      <text className="plate-art__label" x="200" y="266" textAnchor="middle">
        138 × 84 × 62 MM / 620 G
      </text>
    </svg>
  );
}

const PLATES = [
  {
    id: "01",
    name: "Sensor stack",
    caption: "Cover glass, colour filter, then silicon",
    Art: SensorStack,
  },
  {
    id: "02",
    name: "Prime set",
    caption: "Matched in pairs before fitting",
    Art: PrimeSet,
  },
  {
    id: "03",
    name: "Body casting",
    caption: "One casting, no internal brace",
    Art: BodyCasting,
  },
] as const;

export function Plates() {
  return (
    <section className="plates" id="plates"><div className="plates__head">
        <Reveal variant="clip">
          <span className="eyebrow">04 / The make</span>
          <h2>Three plates from the bench.</h2>
          <p>
            The sensor stack, the prime set, and the body casting. These are the
            three decisions that decide what a frame from this camera looks like.
          </p>
        </Reveal>
      </div>

      <div className="plates__grid">
        {PLATES.map((plate, index) => {
          const Art = plate.Art;
          const direction = index === 0 ? "left" : index === 1 ? "up" : "right";
          return (
            <figure className="plate" key={plate.id}>
              <ImageReveal
                className="plate__reveal"
                direction={direction}
                duration={900}
                delay={index * 120}
              >
                <div className="plate__canvas">
                  <span className="plate__label">Plate {plate.id} / {plate.name}</span>
                  <Art />
                  <span className="plate__caption">FIG. {plate.id} / LENS 35</span>
                </div>
              </ImageReveal>
              <figcaption>
                {plate.id} — {plate.caption}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
