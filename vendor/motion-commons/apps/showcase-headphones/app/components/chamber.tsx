"use client";

import { clamp, easeOutCubic, PinnedSection } from "@motion-commons/motion";
import { ChamberLayerArt } from "./headphone-art";

const LAYERS = [
  {
    number: "01",
    title: "SHELL",
    tag: "1.2 mm aluminium",
    headline: "A folded aluminium shell carries the driver without bracing.",
    fact: "One seam, no internal paint, and no resonant brace inside the cup.",
  },
  {
    number: "02",
    title: "DAMPER",
    tag: "Sealed chamber",
    headline: "A sealed rear chamber keeps the 9 mm driver in control.",
    fact: "There is no port. Decay is 14 ms at 1 kHz, measured at the pad.",
  },
  {
    number: "03",
    title: "PAD",
    tag: "18 mm foam",
    headline: "The pad seals at the temple and leaves the ear unpressed.",
    fact: "Flat leather face over memory foam, replaceable without tools.",
  },
];

export function Chamber() {
  return (
    <PinnedSection
      className="chamber"
      stageClassName="chamber__stage"
      length="165vh"
    >
      {(progress) => {
        const p = clamp(progress);
        const active = Math.min(LAYERS.length - 1, Math.floor(p * LAYERS.length));
        const local = clamp(p * LAYERS.length - active);
        const current = LAYERS[active] ?? LAYERS[0];
        const percent = String(Math.round(p * 100)).padStart(3, "0");
        /* Hold the outgoing line at 0 until the next chapter is ready. */
        const detailOpacity = local < 0.1 ? local / 0.1 : local > 0.9 && active < LAYERS.length - 1 ? (1 - local) / 0.1 : 1;

        return (
          <div className="chamber__inner">
            <div className="chamber__head">
              <span>03 / Chamber layers</span>
              <span>Scroll to open — {percent}%</span>
            </div>

            <div className="chamber__cards" aria-hidden="true">
              {LAYERS.map((layer, index) => {
                const on = index === active;
                return (
                  <div
                    key={layer.number}
                    className={on ? "chamber__card is-active" : "chamber__card"}
                  >
                    <div className="chamber__card-top">
                      <span>{layer.number}</span>
                      <span>{layer.title}</span>
                      <span>{layer.tag}</span>
                    </div>
                    <ChamberLayerArt layer={index as 0 | 1 | 2} />
                  </div>
                );
              })}
            </div>

            <div
              className="chamber__detail"
              key={current.number}
              style={{
                opacity: detailOpacity,
                visibility: detailOpacity > 0.02 ? "visible" : "hidden",
              }}
            >
              <h2>{current.headline}</h2>
              <p>{current.fact}</p>
            </div>

            <div className="chamber__track" aria-hidden="true">
              <span className="chamber__fill" style={{ width: `${easeOutCubic(p) * 100}%` }} />
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
