"use client";

import { PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { Produce } from "./css-produce";

const blends = [
  {
    number: "01",
    name: "CITRUS",
    kind: "citrus" as const,
    lead: "Bright, sharp, awake before you are.",
    formula: ["ORANGE 62%", "LEMON 28%", "GINGER 10%"],
    finish: "NO SUGAR · 118 KCAL · 300 ML",
  },
  {
    number: "02",
    name: "GINGER",
    kind: "ginger" as const,
    lead: "Warm at the back. Clean at the front.",
    formula: ["APPLE 58%", "GINGER 24%", "LEMON 18%"],
    finish: "NO SUGAR · 132 KCAL · 300 ML",
  },
  {
    number: "03",
    name: "GREEN",
    kind: "green" as const,
    lead: "Cold, quiet, and slightly bitter.",
    formula: ["APPLE 54%", "CUCUMBER 28%", "LIME 18%"],
    finish: "NO SUGAR · 104 KCAL · 300 ML",
  },
];

/**
 * Three pinned blends. Panels share one grid cell and swap on a hard
 * threshold so outgoing copy is fully hidden before the next blend appears.
 */
export function BlendChapters() {
  return (
    <section className="chapters" id="blends" aria-labelledby="chapters-heading">
      <PinnedSection
        className="chapters__pin"
        stageClassName="chapters__stage"
        length="72vh"
      >
        {(rawProgress) => {
          const progress = Math.min(1, Math.max(0, rawProgress));
          /* First blend is live on entry — no empty plate before the diagram. */
          const active = Math.min(
            blends.length - 1,
            Math.max(0, Math.floor(progress * blends.length)),
          );

          return (
            <div className="chapters__grid">
              <div className="chapters__top">
                <span className="eyebrow">03 / Three blends</span>
                <h2 id="chapters-heading">PICK YOUR PRESS.</h2>
                <ol className="chapters__rail" aria-label="Blends">
                  {blends.map((blend, index) => (
                    <li
                      className={index === active ? "is-active" : undefined}
                      aria-current={index === active ? "step" : undefined}
                      key={blend.number}
                    >
                      {blend.number} {blend.name}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="chapters__panels">
                {blends.map((blend, index) => {
                  const isActive = index === active;
                  const style = {
                    opacity: isActive ? 1 : 0,
                    visibility: isActive ? "visible" : "hidden",
                    pointerEvents: isActive ? "auto" : "none",
                    transform: "none",
                  } as CSSProperties;

                  return (
                    <article
                      className={["chapter__panel", isActive ? "is-active" : ""]
                        .filter(Boolean)
                        .join(" ")}
                      key={blend.number}
                      style={style}
                      aria-hidden={!isActive}
                    >
                      <div className="chapter__copy">
                        <span className="chapter__number">{blend.number} / 03</span>
                        <h3>{blend.name}</h3>
                        <p>{blend.lead}</p>
                        <ul>
                          {blend.formula.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                        <span className="chapter__finish">{blend.finish}</span>
                      </div>
                      <div className="chapter__visual">
                        <Produce kind={blend.kind} className="chapter__produce" />
                        <span className="chapter__caption">COLD-PRESSED AT 4°C</span>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="chapters__foot">
                <span>100% FRUIT · NOTHING CONCENTRATE</span>
                <span aria-hidden="true">SCROLL / 01 → 02 → 03</span>
                <span>48H SHELF LIFE</span>
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
