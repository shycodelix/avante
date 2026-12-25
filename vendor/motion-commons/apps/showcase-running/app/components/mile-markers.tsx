"use client";

import { PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const markers = [
  {
    mile: "01",
    key: "START",
    title: "Easy out of the gate.",
    pace: "06:10 /KM",
    terrain: "Park path · flat",
    note:
      "The first mile belongs to everyone. Three groups leave the east gate together and split where the path narrows. Hold back; the clock is not going anywhere.",
    facts: ["All three groups together", "Flat park path", "Lead sets the pace"],
  },
  {
    mile: "05",
    key: "MIDDLE",
    title: "The middle holds.",
    pace: "05:25 /KM",
    terrain: "Canal towpath · two turns",
    note:
      "Halfway, the easy group turns home and the tempo group settles in. Water at the footbridge, a headcount at the Canal turn, and nobody dropped without a lead beside them.",
    facts: ["Easy group turns at five", "Water at the footbridge", "Leads count every runner"],
  },
  {
    mile: "10",
    key: "FINISH",
    title: "One straight left.",
    pace: "04:45 /KM",
    terrain: "Hampton Wick straight · flat",
    note:
      "The last mile is a straight line back under the clock. The tempo group holds 04:45, the long group closes the gap, and everyone finishes at the same gate they started from.",
    facts: ["Tempo holds 04:45", "Finish under the clock", "Walk it out together"],
  },
] as const;

const elevations = [38, 46, 42, 55, 50, 34, 40, 58, 62, 48, 44, 36];

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function MileMarkers() {
  return (
    <section className="miles" id="markers" aria-label="Mile markers">
      <PinnedSection
        className="miles__pin"
        stageClassName="miles__stage"
        length="26vh"
        start="top"
        end="bottom"
      >
        {(progress) => {
          const active = progress < 0.34 ? 0 : progress < 0.68 ? 1 : 2;
          const marker = markers[active];
          // Hold the final marker at full contrast until the sticky stage releases.
          const exit = 1;

          return (
            <div className="miles__inner shell" style={{ opacity: exit }}>
              <div className="miles__head">
                <span className="eyebrow">03 / The markers</span>
                <span className="eyebrow">Mile 01 · 05 · 10</span>
              </div>

              <div className="miles__body">
                <div className="miles__scene" aria-hidden="true">
                  <div className="miles__scene-head">
                    <span>ROUTE / 10 KM</span>
                    <span>ELEVATION</span>
                  </div>

                  <div className="miles__map">
                    <div className="miles__spine">
                      <span style={{ transform: `scaleY(${progress})`, transformOrigin: "top" }} />
                    </div>

                    {markers.map((entry, index) => (
                      <div
                        key={entry.mile}
                        className="miles__tick"
                        data-on={progress >= index * 0.34}
                        style={{ top: `${8 + index * 34}%` }}
                      >
                        <span>{entry.mile}</span>
                      </div>
                    ))}

                    <div
                      className="miles__flag hf-cursor-y"
                      style={{ "--hf-cursor": (8 + progress * 68) / 100 } as CSSProperties}
                    >
                      <span />
                    </div>

                    <div className="miles__elevation">
                      {elevations.map((height, index) => (
                        <span
                          key={index}
                          data-on={clamp01(progress * elevations.length - index) > 0}
                          style={{ height: `${height}%` }}
                          title={`KM ${String(index + 1).padStart(2, "0")}`}
                        >
                          <small data-km={String(index + 1).padStart(2, "0")}>
                            {String(index + 1).padStart(2, "0")}
                          </small>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="miles__scene-foot">
                    <span>{marker.terrain}</span>
                    <span>{marker.pace}</span>
                  </div>
                </div>

                <div className="miles__readout">
                  <span className="miles__step">
                    {marker.key} · MILE {marker.mile}
                  </span>
                  <div className="miles__badge" aria-hidden="true">
                    <svg viewBox="0 0 120 120" focusable="false">
                      <circle className="mb-ring" cx="60" cy="60" r="54" />
                      <circle className="mb-inner" cx="60" cy="60" r="44" />
                      {Array.from({ length: 24 }, (_, index) => {
                        const angle = (index * Math.PI) / 12;
                        const inner = index % 6 === 0 ? 46 : 50;
                        return (
                          <path
                            className="mb-tick"
                            key={index}
                            d={`M${60 + Math.cos(angle) * inner} ${60 + Math.sin(angle) * inner} L${60 + Math.cos(angle) * 54} ${60 + Math.sin(angle) * 54}`}
                          />
                        );
                      })}
                      <text className="mb-label" x="60" y="45" textAnchor="middle">MILE</text>
                      <text className="mb-number" x="60" y="86" textAnchor="middle">{marker.mile}</text>
                    </svg>
                  </div>
                  <h2>{marker.title}</h2>
                  <p>{marker.note}</p>
                  <ul className="miles__facts">
                    {marker.facts.map((fact) => (
                      <li key={fact}>{fact}</li>
                    ))}
                  </ul>

                  <div className="miles__meter">
                    <div className="miles__meter-bar">
                      <span style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} />
                    </div>
                    <div className="miles__meter-foot">
                      <span>
                        {String(Math.round(progress * 100)).padStart(3, "0")}% /
                        10 KM
                      </span>
                      <span>03 GROUPS</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
