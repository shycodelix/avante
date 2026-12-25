"use client";

import { ScrollScrub } from "@motion-commons/motion";
import { RouteMapArt } from "./artwork";

const ROUTE_METRES = 1840;

const TICKS = [
  { value: "0 m", place: "Door" },
  { value: "460 m", place: "Quay" },
  { value: "920 m", place: "Park gate" },
  { value: "1380 m", place: "Canal" },
  { value: "1840 m", place: "Home" },
];

export function LeashScene() {
  return (
    <section className="walk" id="walk">
      <div className="wrap">
        <div className="section-head section-head--split">
          <span className="eyebrow">01 / Field test</span>
          <h2 className="section-title">One route, every morning, before a leash ships.</h2>
        </div>
      </div>

      <ScrollScrub className="walk__scrub" start="enter" end="exit">
        {(raw) => {
          const p = Math.min(1, Math.max(0, raw));
          const metres = Math.round(p * ROUTE_METRES);
          const km = (metres / 1000).toFixed(2);
          const percent = p * 100;

          return (
            <div className="wrap walk__stage">
              <div className="walk__top">
                <span className="eyebrow">Leash 01 · urban route, 06:40</span>
                <span className="walk__route">Harbour → Park → Home</span>
              </div>

              <div className="walk__readout">
                <span className="walk__number">{km}</span>
                <span className="walk__unit">km</span>
                <span className="walk__metres">{metres} m walked</span>
              </div>

              <div className="walk__map">
                <RouteMapArt className="walk__map-svg" progress={p} />
              </div>

              <div className="leash" aria-hidden="true">
                <span className="leash__rail" />
                <span className="leash__draw" style={{ transform: `scaleX(${p})` }} />
                <span className="leash__handle" />
                <span className="leash__clip" style={{ left: `${percent}%` }} />
              </div>

              <div className="walk__ticks" aria-hidden="true">
                {TICKS.map((tick) => (
                  <span className="walk__tick" key={tick.value}>
                    <span className="walk__tick-value">{tick.value}</span>
                    <span className="walk__tick-place">{tick.place}</span>
                  </span>
                ))}
              </div>

              <p className="walk__caption">
                A sample has to clock the full 1.84 km without slip at the clasp before the webbing is
                cut for production.
              </p>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
