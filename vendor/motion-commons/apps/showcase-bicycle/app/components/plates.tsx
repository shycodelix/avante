"use client";

import { ImageReveal, Reveal } from "@motion-commons/motion";

/** Original detail drawings: a TIG joint, a cockpit and a tyre/route profile. */
function JointPlate() {
  return (
    <svg className="plate-art" viewBox="0 0 400 300" aria-hidden="true">
      <g className="plate-art__grid">
        {Array.from({ length: 11 }, (_, index) => (
          <line key={`v${index}`} x1={index * 40} y1="0" x2={index * 40} y2="300" />
        ))}
        {Array.from({ length: 8 }, (_, index) => (
          <line key={`h${index}`} x1="0" y1={index * 40} x2="400" y2={index * 40} />
        ))}
      </g>
      <path className="plate-art__tube" d="M36 260 L206 92 L230 116 L60 284 Z" />
      <path className="plate-art__tube plate-art__tube--dim" d="M206 92 L352 148 L330 172 L184 116 Z" />
      {Array.from({ length: 11 }, (_, index) => (
        <path
          className="plate-art__bead"
          key={index}
          d={`M${184 + index * 14} ${112 - index * 2} q 7 -7, 14 0`}
        />
      ))}
      <g className="plate-art__measure">
        <line x1="36" y1="288" x2="352" y2="288" />
        <line x1="36" y1="282" x2="36" y2="294" />
        <line x1="352" y1="282" x2="352" y2="294" />
      </g>
      <text className="plate-art__label plate-art__label--accent" x="20" y="26">
        TIG WELD / 6061-T6
      </text>
      <text className="plate-art__label" x="20" y="284" textAnchor="start">
        2.4 MM WALL
      </text>
    </svg>
  );
}

function CockpitPlate() {
  return (
    <svg className="plate-art" viewBox="0 0 400 300" aria-hidden="true">
      <g className="plate-art__grid">
        <line x1="200" y1="0" x2="200" y2="300" />
        <line x1="0" y1="150" x2="400" y2="150" />
      </g>
      <path className="plate-art__bar" d="M52 110 Q 200 78, 348 110" />
      <path className="plate-art__bar-drop" d="M52 110 C 30 130, 30 168, 52 184" />
      <path className="plate-art__bar-drop" d="M348 110 C 370 130, 370 168, 348 184" />
      <rect className="plate-art__clamp" x="176" y="96" width="48" height="34" />
      <circle className="plate-art__bolt" cx="186" cy="113" r="4" />
      <circle className="plate-art__bolt" cx="214" cy="113" r="4" />
      {Array.from({ length: 9 }, (_, index) => (
        <line
          className="plate-art__tape"
          key={index}
          x1={62 + index * 9}
          y1={102 - index * 0.6}
          x2={68 + index * 9}
          y2={116 - index * 0.6}
        />
      ))}
      {Array.from({ length: 9 }, (_, index) => (
        <line
          className="plate-art__tape"
          key={`r${index}`}
          x1={330 - index * 9}
          y1={102 - index * 0.6}
          x2={324 - index * 9}
          y2={116 - index * 0.6}
        />
      ))}
      <rect className="plate-art__hood" x="36" y="118" width="26" height="52" />
      <rect className="plate-art__hood" x="338" y="118" width="26" height="52" />
      <g className="plate-art__measure">
        <line x1="52" y1="248" x2="348" y2="248" />
        <line x1="52" y1="242" x2="52" y2="254" />
        <line x1="348" y1="242" x2="348" y2="254" />
        <line x1="176" y1="80" x2="224" y2="80" />
        <line x1="176" y1="74" x2="176" y2="86" />
        <line x1="224" y1="74" x2="224" y2="86" />
      </g>
      <text className="plate-art__label plate-art__label--accent" x="20" y="26">
        COCKPIT / 31.8 MM
      </text>
      <text className="plate-art__label" x="200" y="266" textAnchor="middle">
        400 MM BAR · 90 MM STEM
      </text>
    </svg>
  );
}

function TrailPlate() {
  return (
    <svg className="plate-art" viewBox="0 0 400 300" aria-hidden="true">
      <g className="plate-art__grid">
        {Array.from({ length: 8 }, (_, index) => (
          <line key={`h${index}`} x1="0" y1={index * 42} x2="400" y2={index * 42} />
        ))}
      </g>
      <rect className="plate-art__tyre" x="54" y="46" width="292" height="176" rx="76" />
      <rect className="plate-art__rim" x="82" y="72" width="236" height="124" rx="48" />
      <rect className="plate-art__tube-inner" x="108" y="92" width="184" height="84" rx="34" />
      {Array.from({ length: 14 }, (_, index) => (
        <line
          className="plate-art__tread"
          key={index}
          x1={88 + index * 17}
          y1="46"
          x2={88 + index * 17}
          y2="64"
        />
      ))}
      {Array.from({ length: 14 }, (_, index) => (
        <line
          className="plate-art__tread"
          key={`b${index}`}
          x1={88 + index * 17}
          y1="204"
          x2={88 + index * 17}
          y2="222"
        />
      ))}
      <line className="plate-art__spoke" x1="200" y1="134" x2="200" y2="50" />
      <line className="plate-art__spoke" x1="200" y1="134" x2="152" y2="86" />
      <line className="plate-art__spoke" x1="200" y1="134" x2="248" y2="86" />
      <circle className="plate-art__hub" cx="200" cy="134" r="12" />
      <polyline
        className="plate-art__path"
        points="20,274 90,254 160,262 230,224 300,236 380,190"
      />
      <text className="plate-art__label plate-art__label--accent" x="20" y="26">
        TYRE / 32 MM
      </text>
      <text className="plate-art__label" x="20" y="290">
        700C · ALL ROAD
      </text>
    </svg>
  );
}

const PLATES = [
  {
    id: "01",
    name: "Joint",
    meta: "6061-T6 · hand finished",
    Art: JointPlate,
  },
  {
    id: "02",
    name: "Cockpit",
    meta: "31.8 mm · 90 mm stem",
    Art: CockpitPlate,
  },
  {
    id: "03",
    name: "Trail",
    meta: "700c · 32 mm tyres",
    Art: TrailPlate,
  },
] as const;

export function Plates() {
  return (
    <section className="story" id="story">
      <div className="story__head">
        <p className="eyebrow">04 / 05 — The machine, in three plates</p>
        <Reveal variant="clip">
          <h2>
            NOTHING
            <br />
            ADDED.
          </h2>
        </Reveal>
        <p className="story__intro">
          Three details tell the whole story: a joint that will outlast the
          frame, a cockpit that puts your hands where the steering happens, and
          a tyre that keeps the road legible at speed.
        </p>
      </div>

      <div className="plates">
        {PLATES.map((plate, index) => {
          const Art = plate.Art;
          return (
            <figure className="plate" key={plate.id}>
              <ImageReveal
                direction={index === 1 ? "right" : "up"}
                duration={1000}
                delay={index * 120}
                className="plate__reveal"
              >
                <div className="plate__canvas">
                  <Art />
                </div>
              </ImageReveal>
              <figcaption>
                <span>
                  Plate {plate.id} — {plate.name}
                </span>
                <span>{plate.meta}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
