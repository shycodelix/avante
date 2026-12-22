"use client";

import { ImageReveal } from "@motion-commons/motion";

/** A tiny engraved garden scene, repeated with a different field for every lot. */
function TinGarden({ variant }: { variant: number }) {
  const hill = [
    "M0 76C40 50 84 56 126 66c42 10 104-20 174-6v50H0Z",
    "M0 84c54-28 96-16 142-22 46-6 92-32 158-16v64H0Z",
    "M0 70c48 8 88-22 136-18 48 4 96 28 164 8v60H0Z",
  ][variant];

  const trees =
    variant === 0
      ? [
          [48, 70],
          [96, 66],
          [148, 72],
          [198, 64],
        ]
      : variant === 1
        ? [
            [70, 72],
            [124, 68],
            [176, 74],
            [230, 70],
          ]
        : [
            [56, 68],
            [110, 74],
            [164, 66],
            [220, 72],
          ];

  return (
    <div className="tin__garden" aria-hidden="true">
      <svg viewBox="0 0 300 110" focusable="false">
        <rect className="tg-frame" x="1" y="1" width="298" height="108" />
        {Array.from({ length: 9 }, (_, i) => (
          <path className="tg-hatch" key={i} d={`M${14 + i * 32} 12h18`} />
        ))}
        <circle className="tg-sun" cx={variant === 1 ? 232 : 54} cy="28" r="12" />
        <path className="tg-hill" d={hill} />
        {trees.map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path
              className={i % 2 === 0 ? "tg-tree" : "tg-tree--dark"}
              d="M0 0l8-18 8 18Z"
            />
            <path className="tg-dim" d="M8 0v10" />
          </g>
        ))}
        {Array.from({ length: 5 }, (_, row) => (
          <g key={row} transform={`translate(0 ${54 + row * 11})`}>
            <path className="tg-row" d="M10 8q10-11 20 0 10-11 20 0 10-11 20 0 10-11 20 0 10-11 20 0 10-11 20 0 10-11 20 0 10-11 20 0 10-11 20 0 10-11 20 0 10-11 20 0" />
          </g>
        ))}
        <path className="tg-dim" d="M286 22v66M281 22h10M281 88h10" />
        <text className="tg-label" x="14" y="101">
          GARDEN STUDY / LOT 0{variant + 1}
        </text>
      </svg>
    </div>
  );
}

const tins = [
  {
    number: "01",
    estate: "CAIRN HILL",
    origin: "DARJEELING / 2,040 M",
    tasting: "Muscatel, green almond, a dry finish.",
    meta: "FIRST FLUSH / PICKED 14 APRIL",
    note: "Fifty grams of loose leaf. Picked on the third week of April and packed six days later.",
  },
  {
    number: "02",
    estate: "SHIRAKAWA",
    origin: "UJI, KYOTO / 120 M",
    tasting: "Savoury, sweet, long. Shaded for twenty-one days.",
    meta: "CEREMONIAL / SHADE-GROWN",
    note: "Thirty grams, sealed in a tin that blocks the light. Enough for fifteen bowls.",
  },
  {
    number: "03",
    estate: "KANDURATA",
    origin: "UVA, SRI LANKA / 1,650 M",
    tasting: "Citrus peel, black pepper, brisk and clean.",
    meta: "SECOND FLUSH / HAND-ROLLED",
    note: "A black tea we drink without milk. The leaf opens to a copper colour at three minutes.",
  },
];

/** Three tin labels built from type and rules, uncovered with a moving clip edge. */
export function TinPlates() {
  return (
    <div className="tins__wrap">
      <div className="tins__grid">
        {tins.map((tin, index) => (
          <article className="tin-plate" key={tin.number}>
            <ImageReveal
              className="tin-plate__reveal"
              direction={index === 1 ? "right" : "up"}
              duration={950}
              delay={index * 110}
            >
              <div className="tin">
                <div className="tin__lid">
                  <span>STEEP / 12</span>
                  <span>{tin.number}</span>
                </div>
                <div className="tin__face">
                  <span className="tin__estate">{tin.estate}</span>
                  <span className="tin__origin">{tin.origin}</span>
                  <TinGarden variant={index} />
                  <span className="tin__rule" aria-hidden="true" />
                  <span className="tin__tasting">{tin.tasting}</span>
                  <span className="tin__meta">{tin.meta}</span>
                </div>
              </div>
            </ImageReveal>

            <div className="tin-plate__caption">
              <span>
                {tin.number} / {tin.estate}
              </span>
              <p>{tin.note}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
