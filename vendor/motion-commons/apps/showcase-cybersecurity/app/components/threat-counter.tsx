"use client";

import { ScrollScrub, clamp, easeOutCubic } from "@motion-commons/motion";

/** Single source of truth for the year-end volume. */
export const SIGNALS_REVIEWED = 12_480_663;

export function ThreatCounter() {
  return (
    <section className="counter" id="numbers" aria-labelledby="counter-title">
      <ScrollScrub className="counter__pin" start="enter" end="exit">
        {(progress) => {
          const p = clamp(progress);
          // Ease then lock to the final value so desktop and mobile end the same.
          const eased = easeOutCubic(p);
          const counted =
            p >= 0.92 ? SIGNALS_REVIEWED : Math.round(SIGNALS_REVIEWED * eased);

          return (
            <div className="counter__inner shell">
              <div className="counter__head">
                <span className="eyebrow">03 / The volume</span>
                <span className="eyebrow">Scroll to count the year</span>
              </div>

              <h2 className="counter__title" id="counter-title">
                Signals reviewed. Quietly.
              </h2>

              <div className="counter__figure" aria-hidden="true">
                {counted.toLocaleString("en-US")}
              </div>
              <p className="hf-sr-only">
                {SIGNALS_REVIEWED.toLocaleString("en-US")} signals reviewed in 2025.
              </p>
              <p className="counter__caption">
                Signals reviewed in 2025 across client estates. The count ends at{" "}
                {SIGNALS_REVIEWED.toLocaleString("en-US")} — one figure, same on every
                screen.
              </p>

              <div className="counter__track" aria-hidden="true">
                <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
