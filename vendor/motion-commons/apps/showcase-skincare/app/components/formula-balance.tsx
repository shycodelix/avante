"use client";

import { ScrollScrub, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const actives = [
  { name: "NIACINAMIDE", target: 10, role: "tone + barrier" },
  { name: "PANTHENOL", target: 5, role: "calm + hold" },
  { name: "BETA-GLUCAN", target: 2, role: "film + comfort" },
  { name: "ZINC PCA", target: 1, role: "oil control" },
];

const phases = ["DISPERSE", "HYDRATE", "BALANCE", "SEAL"];

function phaseIndex(progress: number): number {
  if (progress >= 0.75) return 3;
  if (progress >= 0.5) return 2;
  if (progress >= 0.25) return 1;
  return 0;
}

/** A scroll-controlled formulation dial and live active-percentage panel. */
export function FormulaBalance() {
  return (
    <ScrollScrub className="balance" start="top" end="bottom">
      {(progress) => {
        const p = clamp(progress);
        const step = phaseIndex(p);
        /* Enter mid-dial — never a resting 0 while the gauge is on screen. */
        const index = Math.max(12, Math.round(12 + p * 88));
        const needleP = Math.max(0.12, p);
        const needle: CSSProperties = { transform: `rotate(${-120 + needleP * 240}deg)` };

        return (
          <div className="balance__stage">
            <div className="balance__head">
              <span className="eyebrow">SKIN / 04 — FORMULA BALANCE</span>
              <span className="balance__phase">
                0{step + 1} / {phases[step]}
              </span>
            </div>

            <div className="balance__body">
              <div className="balance__dial-wrap">
                <div className="balance__dial" aria-hidden="true">
                  <span className="balance__ring" />
                  {Array.from({ length: 25 }, (_, index) => (
                    <span
                      className="balance__tick"
                      key={index}
                      style={{ transform: `rotate(${-120 + index * 10}deg)` }}
                    >
                      <i
                        className={
                          index / 24 <= p
                            ? index % 6 === 0
                              ? "balance__tick-bar balance__tick-bar--major is-on"
                              : "balance__tick-bar is-on"
                            : index % 6 === 0
                              ? "balance__tick-bar balance__tick-bar--major"
                              : "balance__tick-bar"
                        }
                      />
                    </span>
                  ))}
                  <span className="balance__scale balance__scale--low">0</span>
                  <span className="balance__scale balance__scale--mid">50</span>
                  <span className="balance__scale balance__scale--high">100</span>
                  <span className="balance__scale-label balance__scale-label--low">DRY</span>
                  <span className="balance__scale-label balance__scale-label--high">SEALED</span>
                  <span className="balance__needle" style={needle} />
                  <span className="balance__hub" />
                </div>

                <div className="balance__readout">
                  <span className="balance__index">{index}</span>
                  <span className="balance__index-unit">BALANCE INDEX / 100</span>
                  <span className="balance__ph">pH 5.2 — HELD CONSTANT</span>
                </div>
              </div>

              <div className="balance__actives">
                <p className="balance__note">
                  Scroll to compound. Four actives enter water in order and settle at a pH
                  of 5.2. Nothing is added for colour or scent.
                </p>

                {actives.map((item) => {
                  const amount = Math.max(item.target * 0.12, item.target * p);

                  return (
                    <div className="active" key={item.name}>
                      <div className="active__row">
                        <span className="active__name">{item.name}</span>
                        <span className="active__role">{item.role}</span>
                        <span className="active__value">{amount.toFixed(1)}%</span>
                      </div>
                      <span className="active__track" aria-hidden="true">
                        <span style={{ width: `${(amount / 10) * 100}%` }} />
                      </span>
                    </div>
                  );
                })}

                <p className="balance__footnote">FRAGRANCE-FREE / 30-DAY SUPPLY / BATCH 04-11</p>
              </div>
            </div>

            <div className="balance__track" aria-hidden="true">
              <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
            </div>
          </div>
        );
      }}
    </ScrollScrub>
  );
}
