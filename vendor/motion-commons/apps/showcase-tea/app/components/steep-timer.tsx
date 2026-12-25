"use client";

import { ScrollScrub, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const ticks = Array.from({ length: 36 }, (_, index) => index);

const steps = ["RINSE", "HEAT", "STEEP", "POUR"];

function clock(progress: number): string {
  // The dial is never parked on 00:00 while it is on screen.
  const seconds = 18 + Math.round(progress * 162);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function temperature(progress: number): number {
  return Math.round(18 + clamp(progress / 0.3) * 62);
}

function step(progress: number): number {
  if (progress >= 0.94) return 3;
  if (progress >= 0.34) return 2;
  if (progress >= 0.12) return 1;
  return 0;
}

/** Scroll turns the dial: water rises to 80°C, then the leaf steeps for three minutes. */
export function SteepTimer() {
  return (
    <ScrollScrub className="timer" start="top" end="bottom">
      {(progress) => {
        const p = clamp(progress);
        const current = step(p);
        const trackStyle: CSSProperties = { transform: `scaleX(${p})`, transformOrigin: "left" };

        return (
          <div className="timer__frame">
            <div className="timer__head">
              <span className="eyebrow">03 / THE PROTOCOL</span>
              <span className="timer__step">{steps[current]} — 0{current + 1} / 04</span>
            </div>

            <div className="timer__readouts">
              <div className="timer__clock">
                <span className="timer__label">STEEP TIME</span>
                <strong>{clock(p)}</strong>
                <span className="timer__unit">MINUTES : SECONDS</span>
              </div>
              <div className="timer__temp">
                <span className="timer__label">WATER</span>
                <strong>
                  {temperature(p)}
                  <small>°C</small>
                </strong>
                <span className="timer__unit">OFF THE BOIL / RESTED</span>
              </div>
              <p className="timer__note">
                One hundred grams of water to five grams of leaf. Set the timer as the
                water goes on. At three minutes, pour everything — including the leaf.
              </p>
            </div>

            <div className="timer__ticks" aria-hidden="true">
              {ticks.map((tick) => (
                <span className={tick / ticks.length <= p ? "is-lit" : undefined} key={tick} />
              ))}
            </div>

            <div className="timer__steps">
              {steps.map((label, index) => (
                <span className={index === current ? "is-active" : undefined} key={label}>
                  0{index + 1} {label}
                </span>
              ))}
            </div>

            <div className="timer__track" aria-hidden="true">
              <span style={trackStyle} />
            </div>
          </div>
        );
      }}
    </ScrollScrub>
  );
}
