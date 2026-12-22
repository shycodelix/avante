"use client";

import { ScrollScrub } from "@motion-commons/motion";
import type { CSSProperties } from "react";

type Keyframe = { at: number; temp: number };

const keyframes: Keyframe[] = [
  { at: 0, temp: 20 },
  { at: 0.18, temp: 31.5 },
  { at: 0.52, temp: 31.5 },
  { at: 0.74, temp: 27 },
  { at: 1, temp: 27 },
];

function tempAt(progress: number) {
  for (let index = 1; index < keyframes.length; index += 1) {
    const previous = keyframes[index - 1];
    const next = keyframes[index];
    if (progress <= next.at) {
      const local = (progress - previous.at) / (next.at - previous.at);
      return previous.temp + (next.temp - previous.temp) * local;
    }
  }
  return keyframes[keyframes.length - 1].temp;
}

function yFor(temp: number) {
  return ((33 - temp) / 14) * 100;
}

function phaseFor(progress: number) {
  if (progress < 0.2) return "WARMING / 20 → 31.5";
  if (progress < 0.55) return "HOLDING / 31.5°C";
  if (progress < 0.78) return "COOLING / 31.5 → 27";
  return "WORKING / 27°C";
}

const samples = Array.from({ length: 49 }, (_, index) => {
  const at = index / 48;
  return { x: at * 100, y: yFor(tempAt(at)) };
});
const upperEdge = samples.map((point) => `${point.x.toFixed(2)}% ${point.y.toFixed(2)}%`);
const lowerEdge = [...samples]
  .reverse()
  .map((point) => `${point.x.toFixed(2)}% ${(point.y + 1.6).toFixed(2)}%`);
const curveShape = `polygon(${[...upperEdge, ...lowerEdge].join(", ")})`;

export function TemperCurve() {
  return (
    <section className="temper" id="temper" aria-labelledby="temper-heading">
      <ScrollScrub className="temper__scrub" start="enter" end="exit">
        {(progress) => {
          const temp = tempAt(progress);
          const y = yFor(temp);
          const markerLeft = Math.min(99, Math.max(1, progress * 100));

          return (
            <div className="temper__grid">
              <div className="temper__head">
                <span className="eyebrow">02 / The temper</span>
                <h2 id="temper-heading">Curve, not guesswork.</h2>
                <p>
                  The batch climbs to thirty-one point five, holds, then falls back to
                  twenty-seven. The line is the method; the number is the bowl in front of
                  us right now.
                </p>
              </div>

              <div className="temper__chart">
                <div className="temper__scale" aria-hidden="true">
                  <span>33°</span>
                  <span>26°</span>
                  <span>19°</span>
                </div>
                <div className="temper__plot">
                  <span className="temper__gridline temper__gridline--top" />
                  <span className="temper__gridline temper__gridline--mid" />
                  <span className="temper__gridline temper__gridline--bottom" />
                  <div
                    className="temper__curve"
                    style={
                      { clipPath: `inset(0 ${((1 - progress) * 100).toFixed(2)}% 0 0)` } as CSSProperties
                    }
                    aria-hidden="true"
                  >
                    <span className="temper__shape" style={{ clipPath: curveShape }} />
                  </div>
                  <span
                    className="temper__cursor temper__needle hf-cursor-x"
                    style={{ "--hf-cursor": progress } as CSSProperties}
                    aria-hidden="true"
                  />
                  <span
                    className="temper__marker"
                    style={{ left: `${markerLeft}%`, top: `${y}%` }}
                    aria-hidden="true"
                  />
                </div>
                <div className="temper__axis" aria-hidden="true">
                  <span>20° / START</span>
                  <span>31.5° / MELT</span>
                  <span>HOLD</span>
                  <span>27° / WORK</span>
                </div>
              </div>

              <div className="temper__readout">
                <span className="temper__readout-label">BOWL TEMPERATURE</span>
                <span className="temper__value">
                  {temp.toFixed(1)}
                  <small>°C</small>
                </span>
                <span className="temper__phase">{phaseFor(progress)}</span>
                <span className="temper__bar">
                  <span style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} />
                </span>
                <span className="temper__readout-note">
                  Held between 26 and 28 until the last bar leaves the mould.
                </span>
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
