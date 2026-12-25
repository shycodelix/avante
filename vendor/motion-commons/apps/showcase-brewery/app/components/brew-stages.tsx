"use client";

import { PinnedSection, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const stages = [
  {
    code: "01",
    name: "MASH",
    temp: "65°C",
    time: "60 MIN",
    note: "Crushed pale grain meets 65°C water. Sixty minutes, stirred four times, then the wort runs clear.",
    detail: "Pale / wheat / Munich — 19 kg of grain per batch.",
  },
  {
    code: "02",
    name: "BOIL",
    temp: "100°C",
    time: "60 MIN",
    note: "A full rolling boil. Bittering hops at the start, aroma in the last minute, then a hard chill.",
    detail: "Two hop charges. Nothing added after minute 59.",
  },
  {
    code: "03",
    name: "FERMENT",
    temp: "18°C",
    time: "18 H",
    note: "Eighteen hours at 18°C in one of 24 tanks. The yeast finishes the beer; we only keep it cold.",
    detail: "Gravity 1.050 → 1.010. Cans fill the next morning.",
  },
];

function stageFill(progress: number, index: number): number {
  return clamp((progress - index / stages.length) * stages.length);
}

/** Hard swap: only the active stage is visible — no faded hand-off overlap. */
function stageVisibility(scaled: number, index: number) {
  const active = Math.min(2, Math.floor(Math.min(scaled, 2.999)));
  if (index !== active) {
    return { opacity: 0, visibility: "hidden" as const, local: 0 };
  }
  const local = scaled - active;
  return {
    opacity: 1,
    visibility: "visible" as const,
    local,
  };
}

/** A pinned brewhouse: three detailed vessels fill in sequence as the batch advances. */
export function BrewStages() {
  return (
    <PinnedSection
      className="brew"
      stageClassName="brew__stage"
      length="120vh"
      start="top"
      end="bottom"
    >
      {(progress) => {
        const p = clamp(progress);
        const scaled = p * 3;
        const active = Math.min(2, Math.floor(Math.min(scaled, 2.999)));
        const stage = stages[active];

        return (
          <div className="brew__inner">
            <div className="brew__head">
              <span className="eyebrow">YEAST / 4 — BREW NO. 004</span>
              <span className="brew__phase">STAGE {stage.code} / {stage.name}</span>
            </div>

            <div className="brew__scene">
              <div className="brew__vessels" aria-hidden="true">
                {stages.map((item, index) => (
                  <div
                    className={
                      index === active ? "vessel is-active" : "vessel"
                    }
                    data-active={index === active ? "true" : "false"}
                    key={item.code}
                  >
                    <span className="vessel__dome">
                      <i className="vessel__hatch" />
                      <i className="vessel__valve" />
                    </span>
                    <span className="vessel__lip" />
                    <span className="vessel__body">
                      <span
                        className="vessel__fill"
                        style={{ height: `${stageFill(p, index) * 100}%` }}
                      />
                      <span className="vessel__sight">
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className="vessel__ticks">
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className="vessel__gauge">{item.temp}</span>
                    </span>
                    <span className="vessel__legs">
                      <i />
                      <i />
                    </span>
                    <span className="vessel__label">{item.name}</span>
                    <span className="vessel__pipe">
                      <i className="vessel__flange" />
                    </span>
                  </div>
                ))}
              </div>

              <div className="brew__notes">
                {stages.map((item, index) => {
                  const { opacity, visibility } = stageVisibility(scaled, index);
                  return (
                    <div
                      className="brew__notes-unit"
                      key={item.code}
                      style={{ opacity, visibility } as CSSProperties}
                      aria-hidden={visibility === "hidden"}
                    >
                      <span className="brew__index">{item.code} / 03</span>
                      <h3>{item.name}</h3>
                      <p className="brew__note">{item.note}</p>
                      <p className="brew__detail">{item.detail}</p>
                      <div className="brew__readout">
                        <span>{item.temp}</span>
                        <span>{item.time}</span>
                        <span>{Math.round(p * 100)}%</span>
                      </div>
                      <div className="brew__bar" aria-hidden="true">
                        <span style={{ width: `${stageFill(p, index) * 100}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="brew__foot">
              <span>MASH → BOIL → FERMENT</span>
              <p>18 hours in the tank, then a cold room and a can date on the base.</p>
              <span>{Math.round(p * 100)}%</span>
            </div>
            <div className="brew__track" aria-hidden="true">
              <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
