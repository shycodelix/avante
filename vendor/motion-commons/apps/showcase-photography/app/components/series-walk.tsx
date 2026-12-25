"use client";

import { PinnedSection } from "@motion-commons/motion";
import { SceneArt, type SceneKind } from "./scene-art";

const series: Array<{
  id: string;
  name: string;
  place: string;
  count: string;
  format: string;
  note: string;
  kind: SceneKind;
}> = [
  {
    id: "01",
    name: "LOW TIDE",
    place: "Cascais, Portugal · 2024",
    count: "8 PRINTS",
    format: "6×6 NEGATIVE / 40 × 50 CM",
    note: "Salt flats at first light. Eight frames made over eleven mornings, all printed at the same scale so the horizon lands at the same height on every sheet.",
    kind: "tide",
  },
  {
    id: "02",
    name: "NORTH WINDOW",
    place: "Copenhagen, Denmark · 2025",
    count: "8 PRINTS",
    format: "6×7 NEGATIVE / 60 × 75 CM",
    note: "Rooms measured by the light that enters them. Eight interiors photographed at the same hour across one winter, with no artificial light added.",
    kind: "window",
  },
  {
    id: "03",
    name: "NIGHT TRANSIT",
    place: "Lisbon & Berlin · 2026",
    count: "8 PRINTS",
    format: "35 MM / 40 × 50 CM",
    note: "Last buses, empty platforms, long exposures. Eight frames made between 23:40 and 01:15, printed at full frame with the border left visible.",
    kind: "transit",
  },
];

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function SeriesWalk() {
  return (
    <section className="series" id="series">
      <PinnedSection
        length="135vh"
        className="series__pin"
        stageClassName="series__stage"
      >
        {(progress) => {
          const band = clamp01(progress) * series.length;
          const active = Math.min(series.length - 1, Math.floor(band));
          const current = series[active];
          const local = band - active;
          // Hard cut between chapters so outgoing copy never ghosts over the next.
          const copyOpacity = local < 0.12 ? local / 0.12 : local > 0.88 && active < series.length - 1 ? (1 - local) / 0.12 : 1;

          return (
            <>
              <div className="series__head shell">
                <span className="eyebrow">01 / Three series</span>
                <h2>Light, filed in order.</h2>
              </div>

              <div className="series__body shell">
                <div className="series__frames" aria-hidden="true">
                  {series.map((item, index) => {
                    const visible = index === active;
                    return (
                      <div
                        key={item.id}
                        className={`frame frame--${index + 1}`}
                        style={{
                          opacity: visible ? 1 : 0,
                          transform: visible ? "none" : "translate3d(0, 12px, 0)",
                          zIndex: visible ? 2 : 1,
                          pointerEvents: visible ? "auto" : "none",
                        }}
                      >
                        <div className="frame__mat">
                          <SceneArt kind={item.kind} />
                        </div>
                        <span className="frame__index">{item.id}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="series__copy" style={{ opacity: copyOpacity }}>
                  <span className="series__index">
                    {current.id} / 03 — {current.count}
                  </span>
                  <h3>{current.name}</h3>
                  <p>{current.note}</p>
                  <dl className="series__facts">
                    <div>
                      <dt>Place</dt>
                      <dd>{current.place}</dd>
                    </div>
                    <div>
                      <dt>Format</dt>
                      <dd>{current.format}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="series__foot shell">
                <span className="eyebrow">SCROLL TO ADVANCE THE SERIES</span>
                <div className="series__rail">
                  <span style={{ transform: `scaleX(${clamp01(progress)})`, transformOrigin: "left" }} />
                </div>
                <span className="series__percent">
                  {Math.round(clamp01(progress) * 100)}%
                </span>
              </div>
            </>
          );
        }}
      </PinnedSection>
    </section>
  );
}
