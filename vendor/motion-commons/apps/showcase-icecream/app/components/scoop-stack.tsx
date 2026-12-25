"use client";

import { PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { Cone } from "./cone";
import { Scoop, type ScoopFlavour } from "./scoop";

const flavours: {
  number: string;
  name: string;
  note: string;
  churn: string;
  flavour: ScoopFlavour;
  ingredients: { label: string; pct: string }[];
  cut: string;
}[] = [
  {
    number: "01",
    name: "MILK & SALT",
    note: "Cream, sea salt, nothing else. The one we judge every batch against.",
    churn: "06:00",
    flavour: "milk",
    ingredients: [
      { label: "WHOLE MILK", pct: "62%" },
      { label: "CREAM", pct: "28%" },
      { label: "SUGAR", pct: "9%" },
      { label: "SEA SALT", pct: "1%" },
    ],
    cut: "Fine crystal · no inclusions",
  },
  {
    number: "02",
    name: "RASPBERRY",
    note: "Sourdough-ripened fruit folded through the base at 18 per cent.",
    churn: "06:00",
    flavour: "raspberry",
    ingredients: [
      { label: "BASE", pct: "72%" },
      { label: "RASPBERRY", pct: "18%" },
      { label: "LEMON", pct: "6%" },
      { label: "SUGAR", pct: "4%" },
    ],
    cut: "Whole fruit · ripened 48h",
  },
  {
    number: "03",
    name: "PISTACHIO",
    note: "Roasted in house, ground to a coarse paste, never a powder.",
    churn: "14:00",
    flavour: "pistachio",
    ingredients: [
      { label: "BASE", pct: "70%" },
      { label: "PISTACHIO", pct: "22%" },
      { label: "HONEY", pct: "5%" },
      { label: "SALT", pct: "3%" },
    ],
    cut: "Coarse paste · visible nut",
  },
  {
    number: "04",
    name: "BUTTERMILK",
    note: "Cultured for a sharp, clean finish that cuts the fat.",
    churn: "14:00",
    flavour: "buttermilk",
    ingredients: [
      { label: "BUTTERMILK", pct: "48%" },
      { label: "CREAM", pct: "34%" },
      { label: "SUGAR", pct: "14%" },
      { label: "CULTURE", pct: "4%" },
    ],
    cut: "Cultured 18h · sharp finish",
  },
  {
    number: "05",
    name: "BITTER CHOCOLATE",
    note: "Seventy-two per cent cacao, ground cold and worked in by hand.",
    churn: "14:00",
    flavour: "chocolate",
    ingredients: [
      { label: "BASE", pct: "58%" },
      { label: "72% CACAO", pct: "32%" },
      { label: "SUGAR", pct: "8%" },
      { label: "SALT", pct: "2%" },
    ],
    cut: "Cold-ground · hand-worked",
  },
];

/** Five filled scoops drop onto the waffle cone; each step shows a cross-section card. */
export function ScoopStack() {
  return (
    <section className="stack" id="scoops" aria-labelledby="stack-title">
      <PinnedSection
        className="stack__pin"
        stageClassName="stack__stage"
        length="72vh"
      >
        {(progress) => {
          const fill = Math.min(4, progress * 4);
          const active = Math.min(4, Math.round(fill));
          const current = flavours[active];
          /* Hard cut: outgoing flavour copy is fully gone before the next arrives. */
          const showCopy = true; // always-visible copy for the static pose

          return (
            <div className="stack__grid">
              <div className="stack__head">
                <span className="eyebrow">02 / The scoop</span>
                <h2 id="stack-title">BUILD A SCOOP.</h2>
                <nav className="stack__rail" aria-label="Five flavours">
                  {flavours.map((flavour, index) => (
                    <span
                      key={flavour.number}
                      className={index === active ? "is-active" : undefined}
                    >
                      {flavour.number} {flavour.name}
                    </span>
                  ))}
                </nav>
              </div>

              <div className="stack__scene" aria-hidden="true">
                <Cone className="stack__cone" clipId="stack-cone-clip" />
                {flavours.map((flavour, index) => {
                  const layer = Math.max(0, Math.min(1, fill - index + 1));
                  /* Compact vertical stack so scoops stay inside the art lane. */
                  const style = {
                    bottom: `${3.2 + index * 1.55}rem`,
                    opacity: layer,
                    transform: `translate3d(-50%, ${(1 - layer) * 5}rem, 0) scale(${0.68 + 0.32 * layer})`,
                  } as CSSProperties;

                  return (
                    <Scoop
                      key={flavour.number}
                      flavour={flavour.flavour}
                      className="stack__layer"
                      style={style}
                    />
                  );
                })}
                <span className="stack__plate" />
              </div>

              <div
                className="stack__readout"
                key={current.number}
                style={{
                  opacity: showCopy ? 1 : 0,
                  visibility: showCopy ? "visible" : "hidden",
                }}
              >
                <span className="stack__count">{current.number} / 05</span>
                <h3>{current.name}</h3>
                <p>{current.note}</p>

                <div className="stack__cut" aria-hidden="true">
                  <div className="stack__cut-art">
                    <svg className="stack__cut-svg" viewBox="0 -8 160 78" role="presentation">
                      <ellipse cx="80" cy="38" rx="42" ry="26" fill={`var(--scoop-${current.flavour}, #fff8ec)`} stroke="var(--ink)" strokeWidth="1.5" />
                      <path d="M38 38 H122" stroke="var(--ink)" strokeWidth="1" strokeDasharray="3 3" opacity="0.55" />
                      <path d="M80 12 V64" stroke="var(--ink)" strokeWidth="1" strokeDasharray="3 3" opacity="0.35" />
                      <text x="8" y="-1" style={{ fontFamily: "var(--font-mono)", fontSize: 8, letterSpacing: "0.08em", fill: "var(--ink)" }}>
                        CROSS-SECTION
                      </text>
                    </svg>
                    <span className="stack__cut-caption">{current.cut.toUpperCase()}</span>
                  </div>
                  <ul className="stack__ingredients">
                    {current.ingredients.map((item) => (
                      <li key={item.label}>
                        <span>{item.label}</span>
                        <span>{item.pct}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <span className="stack__spec">
                  4% BUTTERFAT · CHURNED {current.churn}
                </span>
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
