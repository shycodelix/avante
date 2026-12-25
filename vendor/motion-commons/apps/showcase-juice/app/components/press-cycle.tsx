"use client";

import { ScrollScrub } from "@motion-commons/motion";
import { PressMachine } from "./press-machine";

function between(value: number, start: number, end: number) {
  return Math.min(1, Math.max(0, (value - start) / (end - start)));
}

function easeOut(value: number) {
  return 1 - Math.pow(1 - value, 3);
}

export function PressCycle() {
  return (
    <section className="press" id="press" aria-labelledby="press-heading">
      <ScrollScrub className="press__scrub" start="top" end="bottom">
        {(progress) => {
          const crush = easeOut(between(progress, 0.16, 0.72));
          const bottle = between(progress, 0.72, 1);
          const drip = between(progress, 0.42, 0.66);
          const bar = 0.4 + 8.4 * crush + 0.4 * bottle;
          const phase =
            progress < 0.16
              ? "01 / LOAD"
              : progress < 0.46
                ? "02 / CRUSH"
                : progress < 0.72
                  ? "03 / HOLD"
                  : "04 / BOTTLE";

          return (
            <div className="press__sticky">
              <div className="press__head">
                <span className="eyebrow">02 / The press</span>
                <h2 id="press-heading">Ninety seconds. Nothing added.</h2>
              </div>

              <PressMachine crush={crush} drip={drip} bottle={bottle} />

              <div className="press__readout">
                <span className="press__readout-label">CYCLE {phase}</span>
                <div className="press__dial">
                  <span className="press__dial-value">{bar.toFixed(1)}</span>
                  <span className="press__dial-unit">BAR</span>
                </div>
                <div className="press__gauge" aria-hidden="true">
                  <span style={{ width: `${(bar / 9.2) * 100}%` }} />
                </div>
                <div className="press__metrics">
                  <div>
                    <span>BASKET</span>
                    <strong>18 KG</strong>
                  </div>
                  <div>
                    <span>YIELD</span>
                    <strong>11 L</strong>
                  </div>
                  <div>
                    <span>ROOM</span>
                    <strong>4°C</strong>
                  </div>
                  <div>
                    <span>CYCLE</span>
                    <strong>01:30</strong>
                  </div>
                </div>
              </div>

              <div className="press__foot">
                <span>SCROLL TO RUN THE PRESS</span>
                <span>18 KG IN / 11 L OUT / PULP COMPOSTED</span>
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
