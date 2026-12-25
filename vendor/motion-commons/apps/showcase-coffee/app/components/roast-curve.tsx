"use client";

import { ScrollScrub, clamp } from "@motion-commons/motion";

const bars = Array.from({ length: 40 }, (_, index) =>
  Math.round(12 + 74 * Math.pow(index / 39, 0.72)),
);

const stops = [
  { at: 0, temp: 22 },
  { at: 0.22, temp: 112 },
  { at: 0.46, temp: 154 },
  { at: 0.72, temp: 189 },
  { at: 1, temp: 208 },
];

const phases = ["CHARGE", "DRYING", "MAILLARD", "DEVELOPMENT", "DROP"];

function temperature(progress: number): number {
  for (let index = 1; index < stops.length; index += 1) {
    const previous = stops[index - 1];
    const next = stops[index];
    if (progress <= next.at) {
      const local = (progress - previous.at) / (next.at - previous.at);
      return Math.round(previous.temp + (next.temp - previous.temp) * clamp(local));
    }
  }
  return stops[stops.length - 1].temp;
}

function phaseIndex(progress: number): number {
  if (progress >= 0.97) return 4;
  if (progress >= 0.72) return 3;
  if (progress >= 0.46) return 2;
  if (progress >= 0.22) return 1;
  return 0;
}

function elapsed(progress: number): string {
  const seconds = Math.round(progress * 690);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** A stepped curve drawn with solid bars and scrubbed by scroll progress. */
export function RoastCurve() {
  return (
    <ScrollScrub className="roast" start="top" end="bottom">
      {(progress) => {
        const p = clamp(progress);
        const active = phaseIndex(p);

        return (
          <div className="roast__frame">
            <div className="roast__top">
              <span>SLOW BURN / ROAST LOG 04-18</span>
              <span>{elapsed(p)} ELAPSED</span>
            </div>

            <div className="roast__readout">
              <span className="roast__temp">
                {temperature(p)}
                <small>°C</small>
              </span>
              <span className="roast__phase">{phases[active]}</span>
            </div>

            <div className="roast__chart" aria-hidden="true">
              {[25, 50, 75].map((at) => (
                <span className="roast__gridline" key={at} style={{ bottom: `${at}%` }} />
              ))}
              {bars.map((height, index) => (
                <span
                  key={index}
                  className={index / bars.length <= p ? "roast__bar is-lit" : "roast__bar"}
                  style={{ height: `${height}%` }}
                />
              ))}
              <span className="roast__needle" style={{ left: `${p * 100}%` }} />
            </div>

            <div className="roast__axis" aria-label="Elapsed time axis">
              <span>0:00</span>
              <span>3:00</span>
              <span>6:00</span>
              <span>9:00</span>
              <span>11:30</span>
            </div>

            <div className="roast__phases">
              {phases.map((phase, index) => (
                <span key={phase} className={index === active ? "is-active" : undefined}>
                  {`0${index + 1} ${phase}`}
                </span>
              ))}
            </div>

            <div className="roast__track" aria-hidden="true">
              <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
            </div>
          </div>
        );
      }}
    </ScrollScrub>
  );
}
