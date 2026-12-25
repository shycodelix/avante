"use client";

import { clamp, PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { ProjectArt } from "./project-art";

const ENGAGEMENTS = [
  {
    number: "01",
    client: "MERIDIAN FREIGHT",
    discipline: "Identity system",
    headline: "Forty-one sub-brands, one grid, one voice.",
    detail: "14 weeks / 12 markets / 380 assets",
  },
  {
    number: "02",
    client: "SABLE SPORTS",
    discipline: "Launch campaign",
    headline: "A launch film cut into 240 usable pieces.",
    detail: "Film / retail / paid social — 6 weeks",
  },
  {
    number: "03",
    client: "NORTHLINE BANK",
    discipline: "Motion kit",
    headline: "Eighteen transitions, timed and documented.",
    detail: "4 products / 1 shared motion library",
  },
];

export function Engagements() {
  return (
    <PinnedSection
      className="chapter"
      stageClassName="chapter__stage"
      length="120vh"
    >
      {(progress) => {
        const p = clamp(progress);
        const active = Math.min(
          ENGAGEMENTS.length - 1,
          Math.floor(p * ENGAGEMENTS.length),
        );
        const percent = String(Math.round(p * 100)).padStart(3, "0");
        const current = ENGAGEMENTS[active] ?? ENGAGEMENTS[0];

        return (
          <div className="chapter__inner">
            <div className="chapter__head">
              <span>02 / Selected engagements</span>
              <span>Scroll to advance — {percent}%</span>
            </div>

            <div className="chapter__main">
              <div className="chapter__rail">
                <div className="chapter__index">
                  <span className="chapter__big">{current.number}</span>
                  <span className="chapter__of">/ 03</span>
                  <div className="chapter__meter">
                    <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
                  </div>
                </div>

                <ol className="chapter__list">
                  {ENGAGEMENTS.map((item, index) => (
                    <li
                      key={item.number}
                      className={index === active ? "is-active" : undefined}
                    >
                      <span className="chapter__num">{item.number}</span>
                      <span className="chapter__client">{item.client}</span>
                      <span className="chapter__type">{item.discipline}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="chapter__stage-art" aria-live="polite">
                {ENGAGEMENTS.map((item, index) => {
                  const on = index === active;
                  return (
                    <div
                      key={item.number}
                      className="chapter__art-layer"
                      data-active={on}
                      style={
                        {
                          opacity: on ? 1 : 0,
                          visibility: on ? "visible" : "hidden",
                          pointerEvents: on ? "auto" : "none",
                        } as CSSProperties
                      }
                      aria-hidden={!on}
                    >
                      <ProjectArt index={index} />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="chapter__detail-stack">
              {ENGAGEMENTS.map((item, index) => {
                const on = index === active;
                return (
                  <div
                    key={item.number}
                    className="chapter__detail"
                    data-active={on}
                    style={
                      {
                        opacity: on ? 1 : 0,
                        visibility: on ? "visible" : "hidden",
                        pointerEvents: on ? "auto" : "none",
                      } as CSSProperties
                    }
                    aria-hidden={!on}
                  >
                    <h2>{item.headline}</h2>
                    <p>{item.detail}</p>
                  </div>
                );
              })}
            </div>

            <div className="chapter__ticks" aria-hidden="true">
              {ENGAGEMENTS.map((item, index) => (
                <span
                  key={item.number}
                  className={index <= active ? "is-on" : undefined}
                />
              ))}
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
