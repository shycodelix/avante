"use client";

import { ScrollScrub } from "@motion-commons/motion";

type Cell = {
  col: number;
  row: number;
  kind: "start" | "room" | "path" | "accent" | "exit" | "corridor" | "fill";
  label?: string;
  sector?: string;
};

/* Dense level: quarry basin → hollow tunnels → spire ascent. */
const cells: Cell[] = [
  /* Quarry floor */
  { col: 1, row: 4, kind: "start", label: "IN", sector: "Q" },
  { col: 2, row: 4, kind: "corridor" },
  { col: 3, row: 4, kind: "room", label: "01", sector: "Q" },
  { col: 3, row: 3, kind: "fill", sector: "Q" },
  { col: 3, row: 5, kind: "fill", sector: "Q" },
  { col: 4, row: 4, kind: "corridor" },
  { col: 4, row: 3, kind: "path" },
  { col: 4, row: 5, kind: "path" },
  { col: 5, row: 4, kind: "room", label: "02", sector: "Q" },
  { col: 5, row: 2, kind: "fill", sector: "Q" },
  { col: 5, row: 3, kind: "room", label: "Q3", sector: "Q" },
  { col: 5, row: 5, kind: "path" },
  { col: 5, row: 6, kind: "accent", label: "↓", sector: "H" },
  { col: 6, row: 3, kind: "corridor" },
  { col: 6, row: 4, kind: "fill", sector: "Q" },
  { col: 7, row: 3, kind: "room", label: "Q4", sector: "Q" },
  { col: 7, row: 4, kind: "path" },

  /* Hollow tunnels */
  { col: 4, row: 6, kind: "corridor" },
  { col: 3, row: 6, kind: "room", label: "03", sector: "H" },
  { col: 2, row: 6, kind: "fill", sector: "H" },
  { col: 3, row: 7, kind: "path" },
  { col: 3, row: 8, kind: "room", label: "H2", sector: "H" },
  { col: 4, row: 8, kind: "corridor" },
  { col: 5, row: 8, kind: "fill", sector: "H" },
  { col: 6, row: 6, kind: "corridor" },
  { col: 7, row: 6, kind: "room", label: "04", sector: "H" },
  { col: 7, row: 5, kind: "path" },
  { col: 7, row: 7, kind: "room", label: "H3", sector: "H" },
  { col: 8, row: 6, kind: "corridor" },
  { col: 8, row: 7, kind: "fill", sector: "H" },
  { col: 9, row: 6, kind: "room", label: "05", sector: "H" },
  { col: 9, row: 5, kind: "path" },
  { col: 9, row: 4, kind: "path" },
  { col: 9, row: 7, kind: "room", label: "··", sector: "H" },
  { col: 10, row: 7, kind: "corridor" },
  { col: 11, row: 7, kind: "room", label: "H4", sector: "H" },
  { col: 9, row: 3, kind: "accent", label: "↑", sector: "S" },

  /* Spire ascent */
  { col: 10, row: 3, kind: "corridor" },
  { col: 10, row: 2, kind: "path" },
  { col: 11, row: 3, kind: "room", label: "06", sector: "S" },
  { col: 11, row: 2, kind: "room", label: "S2", sector: "S" },
  { col: 11, row: 1, kind: "fill", sector: "S" },
  { col: 12, row: 2, kind: "corridor" },
  { col: 12, row: 1, kind: "path" },
  { col: 13, row: 2, kind: "room", label: "S3", sector: "S" },
  { col: 13, row: 1, kind: "exit", label: "OUT", sector: "S" },
  { col: 12, row: 3, kind: "fill", sector: "S" },
  { col: 13, row: 3, kind: "path" },
];

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function LevelMap() {
  return (
    <section className="map" id="map">
      <ScrollScrub className="map__scroll">
        {(progress) => {
          const p = clamp01(progress);
          const revealed = Math.min(cells.length, Math.floor(p * cells.length));

          return (
            <div className="map__stage shell">
              <div className="map__head">
                <div>
                  <span className="eyebrow">02 / Level map</span>
                  <h2>Drawn as you descend.</h2>
                </div>
                <p>
                  One run of HOLLOW SIGNAL in {cells.length} nodes. Quarry floor
                  to hollow tunnels to the spire — a single route, doors opening
                  as you go.
                </p>
              </div>

              <div className="map__board">
                <div className="map__legend" aria-hidden="true">
                  <span>
                    <i data-kind="room" /> Room
                  </span>
                  <span>
                    <i data-kind="path" /> Shaft
                  </span>
                  <span>
                    <i data-kind="accent" /> Gate
                  </span>
                  <span className="map__legend-sectors">
                    Q Quarry · H Hollow · S Spire
                  </span>
                </div>

                <div className="map__grid" aria-hidden="true">
                  {cells.map((cell, index) => {
                    const local = clamp01(p * cells.length - index);
                    return (
                      <span
                        key={index}
                        className="map__cell"
                        data-kind={cell.kind}
                        data-label={cell.label}
                        data-sector={cell.sector}
                        style={{
                          gridColumn: cell.col,
                          gridRow: cell.row,
                          opacity: 0.22 + local * 0.78,
                          transform: `scale(${0.78 + local * 0.22})`,
                        }}
                      />
                    );
                  })}
                  <span className="map__scan" style={{ left: `${p * 100}%` }} />
                </div>
              </div>

              <div className="map__foot">
                <span className="eyebrow">
                  TRACE / {String(revealed).padStart(2, "0")} OF {cells.length}{" "}
                  NODES
                </span>
                <div className="map__bar">
                  <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
                </div>
                <span className="eyebrow">SECTOR 01 → 03</span>
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
