"use client";

import { ScrollScrub } from "@motion-commons/motion";

const volumes = [38, 52, 44, 61, 55, 72, 66, 81, 74, 92, 88, 104, 96, 118];
const days = ["01", "03", "05", "07", "09", "11", "13", "15", "17", "19", "21", "23", "25", "28"];

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function group(value: number) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function LedgerScrub() {
  return (
    <ScrollScrub className="ledger" start="enter" end="exit">
      {(progress) => {
        const matched = Math.round(progress * 412);
        const cleared = Math.round(progress * 248610);
        const exceptions = 9 - Math.round(progress * 9);
        const liveIndex = Math.min(volumes.length - 1, Math.floor(progress * volumes.length));

        return (
          <div className="ledger__stage">
            <div className="ledger__top">
              <span>Period 02 / 2026 · close in progress</span>
              <span className="ledger__progress">DAY {String(1 + Math.round(progress * 2)).padStart(2, "0")} OF 03</span>
            </div>

            <div className="ledger__readout">
              <div className="ledger__figure">
                <span className="ledger__label">Matched value · GBP</span>
                <strong>£{group(cleared)}</strong>
                <span className="ledger__caption">Across 140 currencies, at the daily close</span>
              </div>
              <div className="ledger__stats">
                <div>
                  <span className="ledger__label">Lines matched</span>
                  <strong>{matched} / 412</strong>
                </div>
                <div>
                  <span className="ledger__label">Exceptions open</span>
                  <strong>{exceptions}</strong>
                </div>
                <div>
                  <span className="ledger__label">Sign-off</span>
                  <strong>{progress >= 0.999 ? "Day 03" : "Pending"}</strong>
                </div>
              </div>
            </div>

            <div
              className="ledger__chart"
              role="img"
              aria-label="Ledger value by day of the month, rising from day one to day twenty-eight"
            >
              {volumes.map((volume, index) => {
                const local = clamp01((progress - index / volumes.length) * 5);
                const height = Math.min(100, volume * (0.14 + 0.72 * local));
                return (
                  <div className="ledger__bar" key={days[index]}>
                    <span
                      className={`ledger__fill${index === liveIndex ? " is-live" : ""}`}
                      style={{ height: `${height}%` }}
                    />
                    <span className="ledger__date">{days[index]}</span>
                  </div>
                );
              })}
            </div>

            <div className="ledger__foot">
              <span>One queue · one reviewer · one signed period</span>
              <span>Reconciled in three working days</span>
            </div>
          </div>
        );
      }}
    </ScrollScrub>
  );
}
