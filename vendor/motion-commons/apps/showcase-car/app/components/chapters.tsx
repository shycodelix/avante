"use client";

import { PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { BatteryDiagram, MotorDiagram, NightRoad, PlanDrawing } from "./car-art";

const CHAPTERS = [
  {
    id: "01",
    name: "CITY",
    title: "Torque, instantly.",
    copy: "No wait for a gearbox. Dual motors put 480 hp on both axles from the first metre, then hand it back to regenerative braking when the light turns red.",
    Art: MotorDiagram,
  },
  {
    id: "02",
    name: "COAST",
    title: "Six hundred kilometres. One charge.",
    copy: "A 92 kWh pack and a low, clean floor give the 01 a 620 km WLTP range. The route is the point, not the calculation.",
    Art: BatteryDiagram,
  },
  {
    id: "03",
    name: "NIGHT",
    title: "The quiet arrives.",
    copy: "At speed the cabin holds 37 dB. No engine note to edit out — just tyre, air, and a thin line of light on the road ahead.",
    Art: NightRoad,
  },
] as const;

/**
 * Hard exclusive chapters — outgoing copy fully hidden before the next,
 * backdrop stays drawn so the sticky stage is never empty.
 */
export function Chapters() {
  return (
    <section className="chapters" id="chapters">
      <PinnedSection
        length="75vh"
        className="chapters__pin"
        stageClassName="chapters__stage"
        start="top"
        end="bottom"
      >
        {(progress, reduced) => {
          const p = Math.min(1, Math.max(0, progress));
          const active = Math.min(
            CHAPTERS.length - 1,
            Math.floor(Math.min(p * CHAPTERS.length, CHAPTERS.length - 0.001)),
          );
          const counter = String(Math.max(1, Math.round(p * 100))).padStart(3, "0");

          return (
            <div className="chapters__inner" style={{ "--p": p } as CSSProperties}>
              <div className="chapters__head">
                <span className="eyebrow">03 / 05 — Three roads</span>
                <span className="chapters__counter">{counter} / 100</span>
              </div>

              <div className="chapters__stage-body">
                <div className="chapters__scene">
                  <div className="scene__backdrop" aria-hidden="true">
                    <PlanDrawing />
                  </div>
                  {CHAPTERS.map((chapter, i) => {
                    const Art = chapter.Art;
                    const on = i === active;
                    return (
                      <div
                        className={`art-layer${on ? " is-on" : ""}`}
                        key={chapter.id}
                        aria-hidden={!(reduced || on)}
                        style={{
                          opacity: reduced || on ? 1 : 0,
                          visibility: reduced || on ? "visible" : "hidden",
                        }}
                      >
                        <Art />
                        <span className="scene__name">{chapter.name}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="chapters__copy">
                  <ol className="chapters__list">
                    {CHAPTERS.map((chapter, i) => (
                      <li
                        key={chapter.id}
                        className={i === active ? "is-active" : undefined}
                      >
                        <span className="chapters__num">{chapter.id}</span>
                        <span>{chapter.name}</span>
                      </li>
                    ))}
                  </ol>

                  <div className="chapters__copy-stack">
                    {CHAPTERS.map((chapter, i) => {
                      const on = i === active;
                      return (
                        <div
                          className="copy-layer"
                          key={chapter.id}
                          style={{
                            opacity: reduced || on ? 1 : 0,
                            visibility: reduced || on ? "visible" : "hidden",
                            pointerEvents: reduced || on ? "auto" : "none",
                          }}
                          aria-hidden={!(reduced || on)}
                        >
                          <h2>{chapter.title}</h2>
                          <p>{chapter.copy}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="chapters__foot">
                <span>Dual motor · all-wheel drive · torque vectoring</span>
                <span>0–100 km/h — 3.4 s</span>
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
