"use client";

import { ScrollScrub, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { BurnCandle } from "./candle-art";

const ticks = Array.from({ length: 45 }, (_, index) => index);

function elapsedLabel(hours: number): string {
  if (hours === 0) return "FIRST LIGHT";
  if (hours >= 45) return "LAST LIGHT";
  return "BURNING";
}

/** Scroll is the flame: a 220 g jar burns down from first light to hour 45. */
export function BurnStudy() {
  return (
    <ScrollScrub className="burn" start="top" end="bottom">
      {(progress) => {
        const p = clamp(progress);
        const hours = Math.round(p * 45);
        const wax = p * 0.76;
        const stretch = 1.08 + Math.sin(p * 19) * 0.07 - p * 0.18;
        const lean = Math.sin(p * 13) * 3.2;
        const size = 0.94 + Math.sin(p * 27) * 0.04 - p * 0.12;
        const barStyle = { transform: `scaleX(${p})`, transformOrigin: "left" } as CSSProperties;

        return (
          <div className="burn__frame">
            <div className="burn__head">
              <span className="eyebrow">WICK / 06 — BURN STUDY</span>
              <span>
                {elapsedLabel(hours)} — {String(hours).padStart(2, "0")} / 45 H
              </span>
            </div>

            <div className="burn__scene">
              <div className="burn__art">
                <BurnCandle wax={wax} stretch={stretch} lean={lean} size={size} />
                <span className="burn__caption">220 G / SOY BLEND / 06</span>
              </div>

              <div className="burn__readout">
                <span className="burn__label">Hours burned</span>
                <div className="burn__hours">
                  {String(hours).padStart(2, "0")}
                  <small>HRS</small>
                </div>
                <div className="burn__ticks" aria-hidden="true">
                  {ticks.map((tick) => (
                    <i className={tick < hours ? "is-lit" : undefined} key={tick} />
                  ))}
                </div>
                <p className="burn__note">
                  The pool reaches the edge by hour four. From there the wax burns evenly
                  to the base — no tunnelling, no wasted scent.
                </p>
              </div>
            </div>

            <div className="burn__foot">
              <span>Trim to 5 mm / draft-free room</span>
              <span>{Math.round(p * 100)}%</span>
            </div>
            <div className="burn__track" aria-hidden="true">
              <span style={barStyle} />
            </div>
          </div>
        );
      }}
    </ScrollScrub>
  );
}
