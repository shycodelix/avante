"use client";

import { ScrollScrub } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { TelemetryStrip } from "./car-art";

export function Drive() {
  return (
    <section className="drive" id="drive">
      <ScrollScrub className="drive__scrub" start="top" end="bottom">
        {(progress) => {
          const p = Math.min(1, Math.max(0, progress));
          /* Enter on real figures — never a dead 000 board while on screen. */
          const speed = String(Math.round(48 + p * (260 - 48))).padStart(3, "0");
          const range = String(Math.round(180 + p * (620 - 180))).padStart(3, "0");
          const charge = String(Math.round(18 + p * (100 - 18))).padStart(3, "0");

          return (
            <div className="drive__inner" style={{ "--p": p } as CSSProperties}>
              <div className="drive__head">
                <span className="eyebrow">02 / 05 — Live figures</span>
                <span className="drive__head-note">Scrub the page · figures follow the scroll</span>
              </div>

              <div className="drive__readouts">
                <div className="drive__readout drive__readout--speed">
                  <span className="drive__value" aria-live="off">
                    {speed}
                  </span>
                  <span className="drive__unit">km/h</span>
                  <span className="drive__label">Governed top speed — scrub to climb</span>
                </div>
                <div className="drive__readout drive__readout--range">
                  <span className="drive__value">{range}</span>
                  <span className="drive__unit">km</span>
                  <span className="drive__label">WLTP range on one charge</span>
                </div>
                <div className="drive__readout drive__readout--charge">
                  <span className="drive__value">{charge}</span>
                  <span className="drive__unit">%</span>
                  <span className="drive__label">State of charge</span>
                </div>
              </div>

              <div className="drive__telemetry" aria-hidden="true">
                <TelemetryStrip />
                <span className="drive__marker" />
              </div>

              <div className="drive__foot">
                <p>0–100 km/h in 3.4 s. 480 hp on both axles. 620 km between plugs.</p>
                <p>92 kWh usable · 800 V architecture</p>
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
