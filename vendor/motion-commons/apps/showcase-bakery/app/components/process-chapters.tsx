"use client";

import { PinnedSection, useReducedMotion } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const chapters = [
  {
    number: "01",
    name: "MIX",
    lead: "Flour, water, salt. Then time.",
    lines: [
      "Starter refreshed at 18:00 and used the following evening.",
      "78% hydration, brought together by hand — no mixer.",
      "Rest 45 minutes before the first fold.",
    ],
    metric: "78%",
    metricLabel: "HYDRATION",
  },
  {
    number: "02",
    name: "FOLD",
    lead: "Four folds. Thirty minutes apart.",
    lines: [
      "Lift one edge, fold it to the centre, turn the bowl.",
      "Repeat until the dough holds a smooth, taut dome.",
      "Bench temperature held at 24°C through the sequence.",
    ],
    metric: "04",
    metricLabel: "FOLDS / 30 MIN APART",
  },
  {
    number: "03",
    name: "BAKE",
    lead: "The first loaf leaves at 06:30.",
    lines: [
      "Shape at 04:10, proof in bannetons until 05:40.",
      "Steam for 20 minutes, then dry heat to finish the crust.",
      "Six loaves daily. Sold until they are gone.",
    ],
    metric: "06:30",
    metricLabel: "FIRST BAKE",
  },
] as const;

/**
 * Exclusive chapter fades — outgoing copy fully hidden before the next appears.
 * Short pin so every scroll position shows real MIX / FOLD / BAKE content.
 */
export function ProcessChapters() {
  const reduced = useReducedMotion();

  return (
    <PinnedSection
      className="process"
      stageClassName="process__stage"
      length="100vh"
    >
      {(progress) => {
        const p = reduced ? 0.92 : clamp01(progress);
        const count = chapters.length;
        const scaled = p * count;
        const active = Math.min(count - 1, Math.floor(scaled));

        if (reduced) {
          return (
            <div className="process__static">
              <p className="kicker">03 / THE DAY</p>
              {chapters.map((chapter) => (
                <article className="process__static-item" key={chapter.number}>
                  <span className="process__rail-index">{chapter.number}</span>
                  <div>
                    <h3>{chapter.name}</h3>
                    <p>{chapter.lead}</p>
                    <ul className="process__lines">
                      {chapter.lines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          );
        }

        return (
          <div className="process__grid">
            <nav className="process__rail" aria-label="Baking stages">
              <p className="kicker">03 / THE DAY</p>
              {chapters.map((chapter, index) => (
                <span
                  className="process__rail-item"
                  key={chapter.number}
                  data-active={index === active ? "true" : "false"}
                  aria-current={index === active ? "step" : undefined}
                >
                  <span className="process__rail-index">{chapter.number}</span>
                  {chapter.name}
                </span>
              ))}
              <span className="process__rail-line" aria-hidden="true">
                <span style={{ transform: `scaleY(${p})` } as CSSProperties} />
              </span>
            </nav>

            <div className="process__panels">
              {chapters.map((chapter, index) => {
                const t = scaled - index;
                let opacity = 0;
                if (t >= 0 && t <= 1) {
                  if (index === 0 && t < 0.1) opacity = 1;
                  else if (t < 0.12) opacity = t / 0.12;
                  else if (index === count - 1 || t <= 0.88) opacity = 1;
                  else opacity = 1 - (t - 0.88) / 0.12;
                }
                // Hard exclusivity: only the active slot shows. First frame of MIX is full.
                if (index !== active) opacity = 0;
                else opacity = 1;

                const style = {
                  opacity,
                  visibility: opacity > 0.02 ? "visible" : "hidden",
                  transform: `translate3d(0, ${(1 - opacity) * 10}px, 0)`,
                  pointerEvents: opacity > 0.5 ? "auto" : "none",
                } as CSSProperties;

                return (
                  <article className="process__chapter" key={chapter.number} style={style}>
                    <div className="process__chapter-top">
                      <span className="kicker">
                        {chapter.number} / {chapter.name}
                      </span>
                      <div className="process__metric">
                        <span className="process__metric-value">{chapter.metric}</span>
                        <span className="kicker">{chapter.metricLabel}</span>
                      </div>
                    </div>
                    <h3>{chapter.name}</h3>
                    <p className="process__chapter-lead">{chapter.lead}</p>
                    <ul className="process__lines">
                      {chapter.lines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>

            <span className="process__watermark" aria-hidden="true">
              {chapters[active].number}
            </span>
          </div>
        );
      }}
    </PinnedSection>
  );
}
