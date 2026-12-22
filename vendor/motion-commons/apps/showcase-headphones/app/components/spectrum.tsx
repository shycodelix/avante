"use client";

import { clamp, easeOutCubic, ScrollScrub } from "@motion-commons/motion";

const BANDS = [
  { label: "31", level: 42 },
  { label: "63", level: 50 },
  { label: "125", level: 62 },
  { label: "250", level: 56 },
  { label: "500", level: 68 },
  { label: "1k", level: 74 },
  { label: "2k", level: 70 },
  { label: "4k", level: 80 },
  { label: "8k", level: 64 },
  { label: "16k", level: 46 },
];

export function Spectrum() {
  return (
    <section className="spectrum" id="spectrum">
      <ScrollScrub className="spectrum__scrub" start="top" end="bottom">
        {(progress) => {
          const p = clamp(progress);
          /* Start from a visible −02 dB baseline so the chart is never empty. */
          const db = Math.max(2, Math.round(2 + p * 30));
          const readout = `-${String(db).padStart(2, "0")}`;
          const engaged = p > 0.08;

          return (
            <div className="spectrum__stage">
              <div className="spectrum__head">
                <span className="eyebrow">02 / Measured response</span>
                <h2>Silence has a number.</h2>
              </div>

              <div className="spectrum__body">
                <div className="spectrum__readout">
                  <span className="spectrum__db">
                    {readout}
                    <small> dB</small>
                  </span>
                  <span className={engaged ? "spectrum__state is-on" : "spectrum__state"}>
                    {engaged ? "ANC ENGAGED" : "ANC STANDBY"}
                  </span>
                  <p className="spectrum__note">
                    Attenuation is measured at the ear with a sealed cup. The
                    filter is tuned in the chamber, then matched in pairs.
                  </p>
                </div>

                <div className="spectrum__plot" role="img" aria-label="Frequency attenuation chart from 31 Hz to 16 kHz, vertical axis in decibels">
                  <div className="spectrum__yaxis">
                    <span>0 dB</span>
                    <span>−16</span>
                    <span>−32</span>
                    <span className="spectrum__yaxis-unit">ATTEN.</span>
                  </div>
                  <div className="spectrum__chart">
                    {BANDS.map((band, index) => {
                      const local = clamp(0.45 + p * 0.9 - index * 0.03);
                      const height = Math.max(28, band.level * (0.55 + 0.45 * easeOutCubic(local)));
                      return (
                        <div className="spectrum__band" key={band.label}>
                          <span
                            className={local > 0.7 ? "spectrum__bar is-lit" : "spectrum__bar"}
                            style={{ height: `${height}%` }}
                            title={`${band.label} Hz`}
                          />
                          <span className="spectrum__hz">{band.label}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="spectrum__scale">
                    <span>Hz →</span>
                    <span>attenuation at ear (dB)</span>
                    <span>ANC target −32 dB</span>
                  </div>
                </div>
              </div>

              <div className="spectrum__foot">
                <div className="spectrum__labels">
                  <span>31 Hz</span>
                  <span>1 kHz</span>
                  <span>16 kHz</span>
                </div>
                <div className="spectrum__rail" aria-hidden="true">
                  <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
                </div>
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
