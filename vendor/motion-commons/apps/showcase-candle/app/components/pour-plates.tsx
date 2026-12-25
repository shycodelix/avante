"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";

/** Original plate drawings: vessel, wax formula and the hand-stamped number. */
function VesselDrawing() {
  return (
    <svg className="plate-art" viewBox="0 0 400 300" aria-hidden="true">
      <g className="plate-art__grid">
        {Array.from({ length: 8 }, (_, index) => (
          <line key={index} x1={index * 56} y1="10" x2={index * 56} y2="290" />
        ))}
      </g>
      <rect className="plate-art__jar" x="118" y="46" width="164" height="214" rx="12" />
      <line className="plate-art__rim" x1="118" y1="46" x2="282" y2="46" />
      <rect className="plate-art__wax" x="126" y="106" width="148" height="146" rx="6" />
      <line className="plate-art__pool" x1="126" y1="106" x2="274" y2="106" />
      <line className="plate-art__wick" x1="200" y1="106" x2="200" y2="82" />
      <path className="plate-art__flame" d="M200 30 C 220 50, 220 70, 200 82 C 180 70, 180 50, 200 30 Z" />
      <text className="plate-art__stamp" x="200" y="198" textAnchor="middle">
        06
      </text>
      <g className="plate-art__measure">
        <line x1="302" y1="46" x2="302" y2="260" />
        <line x1="294" y1="46" x2="310" y2="46" />
        <line x1="294" y1="260" x2="310" y2="260" />
        <line x1="118" y1="278" x2="282" y2="278" />
        <line x1="118" y1="272" x2="118" y2="284" />
        <line x1="282" y1="272" x2="282" y2="284" />
      </g>
      <text className="plate-art__label plate-art__label--accent" x="16" y="28">
        THE VESSEL / IVORY GLASS
      </text>
      <text className="plate-art__label" x="200" y="274" textAnchor="middle">
        Ø 85 MM · 220 G
      </text>
    </svg>
  );
}

const FORMULA = [
  { name: "SOY", height: 132 },
  { name: "OIL", height: 58 },
  { name: "WICK", height: 84 },
  { name: "CURE", height: 168 },
] as const;

function BlendDrawing() {
  return (
    <svg className="plate-art" viewBox="0 0 400 300" aria-hidden="true">
      <g className="plate-art__grid">
        {Array.from({ length: 6 }, (_, index) => (
          <line key={index} x1="20" y1={40 + index * 48} x2="380" y2={40 + index * 48} />
        ))}
      </g>
      <rect className="plate-art__beaker" x="40" y="40" width="320" height="210" rx="4" />
      <line className="plate-art__beaker-rule" x1="40" y1="86" x2="360" y2="86" />
      <line className="plate-art__beaker-rule" x1="40" y1="134" x2="360" y2="134" />
      <line className="plate-art__beaker-rule" x1="40" y1="182" x2="360" y2="182" />
      {FORMULA.map((item, index) => {
        const x = 72 + index * 78;
        return (
          <g key={item.name}>
            <rect className="plate-art__column" x={x} y={250 - item.height} width="48" height={item.height} />
            {Array.from({ length: Math.floor(item.height / 18) }, (_, tick) => (
              <line
                key={tick}
                className="plate-art__column-line"
                x1={x}
                y1={250 - item.height + 12 + tick * 18}
                x2={x + 48}
                y2={250 - item.height + 12 + tick * 18}
              />
            ))}
            <text className="plate-art__formula" x={x + 24} y="272" textAnchor="middle">
              {item.name}
            </text>
          </g>
        );
      })}
      <text className="plate-art__label plate-art__label--accent" x="16" y="28">
        THE BLEND / 8% OIL AT 62°C
      </text>
    </svg>
  );
}

function BatchDrawing() {
  return (
    <svg className="plate-art" viewBox="0 0 400 300" aria-hidden="true">
      <g className="plate-art__grid">
        <line x1="40" y1="40" x2="360" y2="40" />
        <line x1="40" y1="260" x2="360" y2="260" />
      </g>
      <rect className="plate-art__seal" x="92" y="34" width="216" height="232" rx="6" />
      <rect className="plate-art__seal-inner" x="104" y="46" width="192" height="208" />
      {Array.from({ length: 8 }, (_, index) => (
        <circle
          className="plate-art__seal-dot"
          key={index}
          cx={122 + (index % 4) * 52}
          cy={68 + Math.floor(index / 4) * 184}
          r="3"
        />
      ))}
      <text className="plate-art__number" x="200" y="178" textAnchor="middle">
        06
      </text>
      <text className="plate-art__label" x="200" y="222" textAnchor="middle">
        120 JARS / POUR
      </text>
      <text className="plate-art__label plate-art__label--accent" x="16" y="28">
        THE NUMBER / HAND STAMPED
      </text>
    </svg>
  );
}

const plates = [
  {
    index: "01",
    label: "THE VESSEL",
    title: "A jar you keep.",
    copy:
      "Matte ivory glass, 85 millimetres across, with a straight wall that shows the wax level at a glance. When the jar is empty, wash it and keep it on the shelf.",
    meta: ["220 G", "IVORY GLASS", "Ø 85 MM"],
    Art: VesselDrawing,
  },
  {
    index: "02",
    label: "THE BLEND",
    title: "Soy, and nothing else.",
    copy:
      "The wax is a soy blend with no paraffin and no dye. Oil goes in at eight percent while the wax is at 62°C, then the batch is covered and left alone for ten days.",
    meta: ["SOY BLEND", "8% OIL", "CURE 10 DAYS"],
    Art: BlendDrawing,
  },
  {
    index: "03",
    label: "THE NUMBER",
    title: "Stamped, not printed.",
    copy:
      "One hundred and twenty jars make a pour. Each one is marked with its batch number while the wax is soft, so the number belongs to the wax, not to a label.",
    meta: ["BATCH 06", "120 JARS", "HAND MARKED"],
    Art: BatchDrawing,
  },
] as const;

/** Three plates, uncovered as they enter the viewport. */
export function PourPlates() {
  return (
    <div className="plates">
      {plates.map((plate, index) => {
        const Art = plate.Art;
        const direction: "up" | "right" = index === 1 ? "right" : "up";

        return (
          <article className="plate" key={plate.index}>
            <Parallax className="plate__drift" distance={80} reverse={index % 2 === 1}>
              <span aria-hidden="true">{plate.index}</span>
            </Parallax>

            <ImageReveal
              className="plate__reveal"
              direction={direction}
              duration={900}
              delay={index * 90}
            >
              <div className={`plate__card plate__card--${plate.index}`}>
                <div className="plate__top">
                  <span>
                    {plate.index} / {plate.label}
                  </span>
                  <span>WICK / 06</span>
                </div>

                <div className="plate__art">
                  <Art />
                </div>

                <div className="plate__meta">
                  {plate.meta.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              </div>
            </ImageReveal>

            <h3 className="plate__title">{plate.title}</h3>
            <p className="plate__copy">{plate.copy}</p>
          </article>
        );
      })}
    </div>
  );
}
