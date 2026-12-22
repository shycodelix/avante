"use client";

import { ScrollScrub, clamp } from "@motion-commons/motion";

/** A scroll-scrubbed measuring scale: the readout travels from 0.0 to 46.0% ABV. */
export function AbvReadout() {
  return (
    <ScrollScrub className="abv" start="top" end="bottom">
      {(progress) => {
        const p = clamp(progress);
        const abv = p * 46;
        const state =
          p >= 0.999
            ? "CUT COMPLETE — CASK 08"
            : p >= 0.5
              ? "HEART — COLLECT"
              : "FORESHOTS — SET ASIDE";

        return (
          <div className="abv__inner">
            <div className="abv__head">
              <span className="eyebrow">03 / The cut</span>
              <span className="abv__state">{state}</span>
            </div>

            <div className="abv__body">
              <div className="abv__figure">
                <span className="abv__label">ABV AT THE CUT</span>
                <span className="abv__value" aria-label={`${abv.toFixed(1)} percent ABV`}>
                  <strong>{abv.toFixed(1)}</strong>
                  <em>%</em>
                </span>
                <span className="abv__caption">Collected off the still, undiluted</span>
              </div>

              <div className="abv__gauge">
                <div className="abv__ruler" aria-hidden="true">
                  {Array.from({ length: 25 }, (_, index) => (
                    <i key={index} />
                  ))}
                  <span className="abv__needle" style={{ left: `${p * 100}%` }} />
                </div>
                <div className="abv__scale" aria-hidden="true">
                  <span>0</span>
                  <span>23</span>
                  <span>46</span>
                </div>
                <p>
                  We stop the run when the spirit reaches 46% ABV. Nothing is added
                  afterwards — not water, not caramel, not a second cask.
                </p>
                <p className="abv__mark">46% / BOTTLED AT THE CUT</p>
              </div>
            </div>

            <div className="abv__foot">
              <span>WASH 40%</span>
              <span>CUT 46%</span>
              <span>{Math.round(p * 100)}%</span>
            </div>
            <div className="abv__track" aria-hidden="true">
              <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
            </div>
          </div>
        );
      }}
    </ScrollScrub>
  );
}
