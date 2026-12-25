"use client";

import { ScrollScrub, clamp, easeOutCubic, lerp } from "@motion-commons/motion";

const MAX_COLUMNS = 12;

const WEIGHTS = [
  { label: "Light", weight: 300 },
  { label: "Regular", weight: 400 },
  { label: "Medium", weight: 500 },
  { label: "Bold", weight: 700 },
] as const;

const GLYPHS = "Aa Bb Cc 08 12 / —".split(" ");

/** A type specimen and its column grid resolve together as the viewport travels. */
export function SpecimenScrub() {
  return (
    <ScrollScrub className="specimen" start="top" end="bottom">
      {(progress) => {
        const p = clamp(progress);
        const eased = easeOutCubic(p);
        const activeWeight = Math.min(
          WEIGHTS.length - 1,
          Math.floor(eased * WEIGHTS.length)
        );
        /* Hero numeral — readable from entry, not a dim empty-panel ghost. */
        const columns = Math.max(4, Math.round(lerp(4, MAX_COLUMNS, p)));
        const liveCell = Math.min(columns - 1, Math.floor(p * columns));
        const points = Math.round(lerp(96, 384, eased));

        return (
          <div className="specimen__stage" data-columns={columns}>
            <div className="specimen__head">
              <span className="eyebrow">01 / LIVE SPECIMEN — GRID 04 TO 12</span>
              <span className="specimen__counter">
                {String(Math.round(p * 100)).padStart(3, "0")}
              </span>
            </div>

            <div className="specimen__field">
              <div className="specimen__glyph" aria-hidden="true">
                08
              </div>

              <div className="specimen__columns" aria-hidden="true">
                {Array.from({ length: columns }, (_, index) => (
                  <span
                    key={index}
                    className={index === liveCell ? "specimen__cell is-live" : "specimen__cell"}
                    style={{ opacity: lerp(0.45, 1, eased) }}
                  />
                ))}
              </div>

              <div className="specimen__panel" aria-hidden="true">
                <div className="specimen__weights">
                  {WEIGHTS.map((item, index) => (
                    <span
                      key={item.label}
                      className={
                        index === activeWeight
                          ? "specimen__weight is-live"
                          : "specimen__weight"
                      }
                      style={{ fontWeight: item.weight }}
                    >
                      <em>{item.label}</em>
                      <strong>08</strong>
                    </span>
                  ))}
                </div>
                <div className="specimen__glyphs">
                  {GLYPHS.map((glyph) => (
                    <span key={glyph}>{glyph}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="specimen__readout">
              <div className="specimen__metric">
                <span>SIZE</span>
                <strong>{points} PT</strong>
              </div>
              <div className="specimen__metric">
                <span>COLUMNS</span>
                <strong>{String(columns).padStart(2, "0")}</strong>
              </div>
              <div className="specimen__metric">
                <span>WEIGHT</span>
                <strong>{WEIGHTS[activeWeight].label.toUpperCase()}</strong>
              </div>
              <div className="specimen__bar" aria-hidden="true">
                <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
              </div>
            </div>
          </div>
        );
      }}
    </ScrollScrub>
  );
}
