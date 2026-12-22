"use client";

import { ScrollScrub } from "@motion-commons/motion";
import { ShoeDrawing } from "./shoe-art";

const VIEW_LABELS: Record<ReturnType<typeof shoeView>, string> = {
  lateral: "LATERAL / OUTSIDE",
  threeQuarter: "FRONT THREE-QUARTER",
  toe: "TOE / FOREFOOT",
  heel: "HEEL / REAR",
  medial: "MEDIAL / INSIDE",
};

function shoeView(angle: number): "lateral" | "threeQuarter" | "toe" | "heel" | "medial" {
  if (angle < 30 || angle >= 330) return "lateral";
  if (angle < 75) return "threeQuarter";
  if (angle < 120) return "toe";
  if (angle < 165) return "medial";
  if (angle < 240) return "heel";
  if (angle < 300) return "threeQuarter";
  return "toe";
}

export function Turntable() {
  return (
    <section className="turntable" id="turntable">
      <ScrollScrub className="turntable__scroll" start="top" end="bottom">
        {(progress) => {
          /* First readable angle on entry — never a stuck 000° widget. */
          const angle = Math.min(359, Math.round(24 + progress * 335));
          const view = shoeView(angle);
          const tilt = Math.sin((angle * Math.PI) / 180) * 8;

          return (
            <div className="turntable__stage">
              <div className="turntable__head shell">
                <div>
                  <span className="eyebrow">02 / Turntable</span>
                  <h2>One shoe. 360°.</h2>
                </div>
                <p>
                  Turn the GW/01. The lugged outsole wraps a recycled upper, and
                  the profile reads differently from every quarter.
                </p>
              </div>

              <div className="turntable__scene">
                <div className="turntable__orbit" aria-hidden="true">
                  <span
                    style={{
                      transform: `rotate(${angle}deg) translateY(calc(-1 * min(29vw, 240px)))`,
                    }}
                  />
                </div>
                <div
                  className="shoe shoe--flat"
                  style={{ transform: `rotateZ(${tilt}deg)` }}
                  role="img"
                  aria-label={`GW/01 Field Runner at ${angle} degrees, ${VIEW_LABELS[view]} view`}
                >
                  <div className="shoe__face shoe__face--single" key={view}>
                    <ShoeDrawing view={view} />
                  </div>
                </div>
                <div className="turntable__floor" aria-hidden="true" />
                <span className="turntable__ghost" aria-hidden="true">
                  {view === "heel" ? "01" : "GW"}
                </span>
              </div>

              <div className="turntable__readout shell">
                <div className="turntable__angle">
                  {String(angle).padStart(3, "0")}
                  <span>°</span>
                </div>
                <div className="turntable__view">{VIEW_LABELS[view]}</div>
                <div className="turntable__rail" aria-hidden="true">
                  <span style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} />
                </div>
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
