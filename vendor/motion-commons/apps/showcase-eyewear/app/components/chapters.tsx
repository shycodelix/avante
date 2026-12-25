"use client";

import { clamp, easeOutCubic, PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { AcetateStudy, FitStudy, LensStudy } from "./frame-art";
import { activeLayer, hardOpacity, layerOpacity } from "./swap";

const CHAPTERS = [
  {
    number: "01",
    title: "ACETATE",
    tag: "9 mm block",
    headline: "Nine millimetres of block acetate, cut and tumbled for 48 hours.",
    fact: "The front keeps its density at the hinge. Edges are polished flat, never lacquered.",
    Art: AcetateStudy,
  },
  {
    number: "02",
    title: "LENS",
    tag: "42 mm / 18 mm",
    headline: "A 42 mm lens sits level in the rim across an 18 mm bridge.",
    fact: "Base curve 6. The optical centre is set 24 mm up from the lower rim.",
    Art: LensStudy,
  },
  {
    number: "03",
    title: "FIT",
    tag: "22 g / 145 mm",
    headline: "The frame weighs 22 grams and carries a 145 mm temple.",
    fact: "Two adjustment points close the temple without pressing on the temple bone.",
    Art: FitStudy,
  },
] as const;

export function Chapters() {
  return (
    <PinnedSection
      className="chapters"
      stageClassName="chapters__stage"
      length="160vh"
    >
      {(progress) => {
        const p = clamp(progress);
        const active = activeLayer(p, CHAPTERS.length);
        const percent = String(Math.round(p * 100)).padStart(3, "0");

        return (
          <div className="chapters__inner">
            <div className="chapters__head">
              <span>03 / Three decisions</span>
              <span>Scroll to advance — {percent}%</span>
            </div>

            <div className="chapters__main">
              <div className="chapters__number" aria-hidden="true">
                <span className="chapters__big">{CHAPTERS[active].number}</span>
                <span className="chapters__of">/ 03</span>
              </div>

              <div className="chapters__steps">
                <ol className="chapters__list">
                  {CHAPTERS.map((chapter, index) => (
                    <li
                      key={chapter.number}
                      className={index === active ? "is-active" : undefined}
                    >
                      <span className="chapters__numcell">{chapter.number}</span>
                      <span className="chapters__name">{chapter.title}</span>
                      <span className="chapters__tag">{chapter.tag}</span>
                    </li>
                  ))}
                </ol>

                <div className="chapters__track" aria-hidden="true">
                  <span
                    className="chapters__fill"
                    style={{ width: `${easeOutCubic(p) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="chapters__body">
              <div className="chapters__art-stack">
                {CHAPTERS.map((chapter, index) => {
                  const opacity = hardOpacity(p, index, CHAPTERS.length);
                  const Art = chapter.Art;
                  return (
                    <div
                      key={chapter.number}
                      className="chapters__art-layer"
                      style={
                        {
                          opacity,
                          visibility: opacity > 0 ? "visible" : "hidden",
                        } as CSSProperties
                      }
                      aria-hidden={opacity === 0}
                    >
                      <Art />
                    </div>
                  );
                })}
              </div>

              <div className="chapters__copy-stack">
                {CHAPTERS.map((chapter, index) => {
                  /* Soft window for copy: fade out fully before the next fades in. */
                  const opacity = layerOpacity(p, index, CHAPTERS.length);
                  return (
                    <div
                      key={chapter.number}
                      className="chapters__detail"
                      style={
                        {
                          opacity,
                          visibility: opacity > 0 ? "visible" : "hidden",
                          pointerEvents: opacity > 0 ? "auto" : "none",
                        } as CSSProperties
                      }
                      aria-hidden={opacity === 0}
                    >
                      <h2>{chapter.headline}</h2>
                      <p>{chapter.fact}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
