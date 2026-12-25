"use client";

import { PinnedSection, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { JarDiagram } from "./candle-art";

const layers = [
  {
    index: "01",
    name: "WAX",
    label: "SOY BLEND / 220 G",
    detail:
      "A soy blend chosen for a flat melt pool. No paraffin, no dye, no tunnel left down the side of the jar.",
  },
  {
    index: "02",
    name: "WICK",
    label: "COTTON / 5 MM TRIM",
    detail:
      "Cotton, centred by hand and trimmed to five millimetres. The small flame is deliberate — the jar runs cooler and longer.",
  },
  {
    index: "03",
    name: "SCENT",
    label: "8% OIL / SIX FORMULAS",
    detail:
      "Fragrance oil stirred in at 62°C, then rested for ten days. The formula is dosed to read at room temperature, not over a burning wick.",
  },
] as const;

function layerProgress(p: number, index: number): number {
  return clamp((p - index * 0.3) / 0.42);
}

/** A pinned cutaway: wax, wick and scent take the jar one layer at a time. */
export function WaxLayers() {
  return (
    <PinnedSection
      className="layers"
      stageClassName="layers__stage"
      length="38vh"
      start="top"
      end="bottom"
    >
      {(progress, reduced) => {
        const p = clamp(progress);
        const count = layers.length;
        const scaled = p * count;
        const active = Math.min(count - 1, Math.floor(scaled));
        const waxOn = 0.7 + layerProgress(p, 0) * 0.3;
        const wickOn = 0.7 + layerProgress(p, 1) * 0.3;
        const scentOn = 0.7 + layerProgress(p, 2) * 0.3;
        const trackStyle = { transform: `scaleX(${p})`, transformOrigin: "left" } as CSSProperties;

        return (
          <div className="layers__inner">
            <div className="layers__head">
              <span className="eyebrow">WICK / 06 — ANATOMY</span>
              <span>
                LAYER 0{active + 1} / 03 — {layers[active].name}
              </span>
            </div>

            <div className="layers__scene">
              <div className="layers__diagram">
                <JarDiagram waxOn={waxOn} wickOn={wickOn} scentOn={scentOn} active={active} />
              </div>

              <div className="layers__list">
                {layers.map((layer, index) => {
                  const local = layerProgress(p, index);
                  const barStyle = { width: `${local * 100}%` } as CSSProperties;
                  const t = scaled - index;
                  let detailOpacity = 0;
                  if (index === active) {
                    if (index === 0 && t < 0.1) detailOpacity = 1;
                    else if (t < 0.12) detailOpacity = t / 0.12;
                    else if (index === count - 1 || t <= 0.88) detailOpacity = 1;
                    else detailOpacity = 1 - (t - 0.88) / 0.12;
                    detailOpacity = reduced ? 1 : Math.max(detailOpacity, 0.92);
                  }

                  return (
                    <div
                      className={index === active ? "layer is-active" : "layer"}
                      key={layer.index}
                    >
                      <span className="layer__index">{layer.index}</span>
                      <div className="layer__main">
                        <span className="layer__name">{layer.name}</span>
                        <span className="layer__label">{layer.label}</span>
                        <span
                          className="layer__detail"
                          style={
                            {
                              opacity: detailOpacity,
                              visibility: detailOpacity > 0.02 ? "visible" : "hidden",
                              maxHeight: detailOpacity > 0.02 ? "12rem" : 0,
                              overflow: "hidden",
                              transform: `translate3d(0, ${(1 - detailOpacity) * 8}px, 0)`,
                            } as CSSProperties
                          }
                        >
                          {layer.detail}
                        </span>
                      </div>
                      <span className="layer__bar" aria-hidden="true">
                        <span style={barStyle} />
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="layers__foot">
              <span>POURED IN BATCHES OF 120</span>
              <span>{Math.round(p * 100)}%</span>
            </div>
            <div className="layers__track" aria-hidden="true">
              <span style={trackStyle} />
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
