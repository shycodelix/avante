"use client";

import { PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const PHASES = [
  {
    code: "01",
    name: "Hub",
    text: "A box arrives, is scanned, and is sorted to a lane within ninety minutes. It leaves on the next departure, not the next convenient one.",
  },
  {
    code: "02",
    name: "Line",
    text: "One scheduled trunk between two hubs. The trailer is sealed once, carries a single manifest, and is not opened in transit.",
  },
  {
    code: "03",
    name: "Last mile",
    text: "The final hub hands the consignment to a named driver. Delivery is booked to a two-hour slot and scanned at the door.",
  },
];

const TICKS = [9, 18, 27, 36, 45, 54, 63, 72, 81, 90];
const BAYS = [
  { id: "A1", lane: "RTM" },
  { id: "A2", lane: "AMS" },
  { id: "A3", lane: "BRU" },
  { id: "B1", lane: "LYS" },
  { id: "B2", lane: "MIL" },
  { id: "B3", lane: "MUC" },
  { id: "C1", lane: "BRI" },
  { id: "C2", lane: "ROM" },
  { id: "C3", lane: "NAP" },
];

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function Handoff() {
  return (
    <PinnedSection
      className="handoff"
      stageClassName="handoff__stage"
      length="130vh"
      start="top"
      end="bottom"
    >
      {(progress) => {
        const p = clamp01(progress);
        const active = p < 1 / 3 ? 0 : p < 2 / 3 ? 1 : 2;
        const local = Math.min(1, Math.max(0, p * 3 - active));
        const hub = active === 0 ? local : 1;
        const line = active === 1 ? local : active > 1 ? 1 : 0;
        const mile = active === 2 ? local : 0;
        /* Hard cut: only the active phase card body is readable. */
        const cardOpacity = (index: number) => (index === active ? 1 : index < active ? 0.35 : 0.2);

        return (
          <div className="handoff__inner">
            <div className="handoff__head">
              <span className="eyebrow">03 / The hand-offs</span>
              <span className="handoff__legend">Hub / Line / Last mile</span>
            </div>

            <div className="handoff__title-row">
              <h2>
                Three hands.
                <br />
                One manifest.
              </h2>
              <span className="handoff__phase" key={PHASES[active].code}>
                {PHASES[active].name} / {PHASES[active].code}
              </span>
            </div>

            <div className="handoff__scene" aria-hidden="true">
              {active === 0 ? (
                <div className="scene-layer scene-layer--hub scene-layer--in" key="hub">
                  <span className="scene__tag">HUB 04 / LYON / 04:40</span>
                  <div className="hub__bays">
                    {BAYS.map((bay, index) => (
                      <span
                        className={`hub__bay${hub > (index + 1) / 10 ? " is-filled" : ""}`}
                        key={bay.id}
                      >
                        <span className="hub__bay-inner" />
                        <span className="hub__bay-label">
                          <strong>{bay.id}</strong>
                          <em>{bay.lane}</em>
                        </span>
                      </span>
                    ))}
                  </div>
                  <span className="hub__caption">SORT / 09 BAYS / 90 MIN</span>
                </div>
              ) : null}

              {active === 1 ? (
                <div className="scene-layer scene-layer--line scene-layer--in" key="line">
                  <span className="scene__tag">LINE 07 / LYON — MILAN / SEALED</span>
                  <div className="line__manifest" aria-hidden="true">
                    <div className="line__manifest-head">
                      <span>HUB MANIFEST / 04</span>
                      <span>SEAL 8821</span>
                    </div>
                    <div className="line__manifest-grid">
                      {[
                        ["01", "RTM", "04:40", "LOADED"],
                        ["02", "LYS", "09:15", "CROSS-DOCK"],
                        ["03", "MIL", "16:05", "LINE RELEASE"],
                        ["04", "BRI", "18:42", "LAST MILE"],
                      ].map(([n, code, time, note], index) => (
                        <div
                          className={`line__manifest-row${line > (index + 1) / 5 ? " is-on" : ""}`}
                          key={code}
                        >
                          <span>{n}</span>
                          <strong>{code}</strong>
                          <em>{time}</em>
                          <span>{note}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="line__rail">
                    {TICKS.map((left) => (
                      <span className="line__tick" key={left} style={{ left: `${left}%` }} />
                    ))}
                    <span className="line__base" />
                    <span className="line__draw" style={{ transform: `scaleX(${line})` }} />
                    <span className="line__token" style={{ left: `${line * 100}%` }} />
                  </div>
                  <span className="hub__caption">470 KM / ONE TRAILER / ONE MANIFEST</span>
                </div>
              ) : null}

              {active === 2 ? (
                <div className="scene-layer scene-layer--mile scene-layer--in" key="mile">
                  <span className="scene__tag">MILE 03 / BARI / DRIVER 218</span>
                  <div className="mile__grid">
                    {[22, 44, 66, 88].map((left) => (
                      <span className="mile__v" key={`v${left}`} style={{ left: `${left}%` }} />
                    ))}
                    {[28, 56, 84].map((top) => (
                      <span className="mile__h" key={`h${top}`} style={{ top: `${top}%` }} />
                    ))}
                    <span className="mile__drop" style={{ transform: `scaleY(${mile})` }} />
                    <span className="mile__turn" style={{ transform: `scaleX(${mile})` }} />
                    <span className="mile__pin" style={{ opacity: mile }} />
                  </div>
                  <span className="hub__caption">BOOKED SLOT / 16:00 — 18:00 / SCANNED AT DOOR</span>
                </div>
              ) : null}
            </div>

            <div className="handoff__phases">
              {PHASES.map((phase, index) => {
                const state = index === active ? "active" : index < active ? "done" : "idle";

                return (
                  <article
                    className="handoff__phase-card"
                    data-state={state}
                    key={phase.code}
                    style={
                      {
                        "--hf-local": clamp01((p - index / 3) * 3),
                        opacity: cardOpacity(index),
                      } as CSSProperties
                    }
                  >
                    <span className="handoff__phase-code">{phase.code}</span>
                    <h3>{phase.name}</h3>
                    <p style={{ opacity: index === active ? 1 : 0, maxHeight: index === active ? "none" : 0, overflow: "hidden" }}>
                      {phase.text}
                    </p>
                  </article>
                );
              })}
            </div>

            <div className="handoff__foot">
              <span>ROUTE / 01 — Consignment R01-2026-0148</span>
              <span>{String(Math.round(p * 100)).padStart(3, "0")}% through hand-off</span>
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
