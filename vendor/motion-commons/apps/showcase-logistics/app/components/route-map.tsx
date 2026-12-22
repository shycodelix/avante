"use client";

import { ScrollScrub } from "@motion-commons/motion";

const TOTAL_KM = 1990;
const TOTAL_HOURS = 27.5;
const LABEL = "R01-2026-0148";

const STOPS = [
  { code: "RTM", city: "Rotterdam", role: "Port / origin", km: 0 },
  { code: "LYS", city: "Lyon", role: "Hub 04 / cross-dock", km: 720 },
  { code: "MIL", city: "Milan", role: "Hub 09 / linehaul", km: 1190 },
  { code: "BRI", city: "Bari", role: "Destination / last mile", km: 1990 },
];

const V_LINES = [8, 20, 32, 44, 56, 68, 80, 92];
const H_LINES = [18, 38, 62, 82];

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function RouteMap() {
  return (
    <div className="route-scrub__outer">
      <ScrollScrub className="route-scrub" start="enter" end="exit">
        {(progress) => {
          const p = clamp01(progress);
          const drawn = clamp01((p - 0.05) / 0.88);
          const km = Math.round(TOTAL_KM * p);
          const minutesLeft = Math.round((1 - p) * TOTAL_HOURS * 60);
          const hours = String(Math.floor(minutesLeft / 60)).padStart(2, "0");
          const minutes = String(minutesLeft % 60).padStart(2, "0");
          const active = STOPS.reduce(
            (current, stop, index) => (p >= stop.km / TOTAL_KM ? index : current),
            0,
          );

          return (
            <div className="route-scrub__stage">
              <div className="map__head">
                <div>
                  <p className="eyebrow">02 / The route</p>
                  <h2>
                    Rotterdam
                    <br />
                    to Bari.
                  </h2>
                </div>
                <p>
                  One consignment, four scan points. Scroll to draw the lane and
                  watch the distance and the remaining time change together.
                </p>
              </div>

              <div className="map__panel">
                <div className="map__grid" aria-hidden="true">
                  {V_LINES.map((left) => (
                    <span className="map__grid-v" key={`v${left}`} style={{ left: `${left}%` }} />
                  ))}
                  {H_LINES.map((top) => (
                    <span className="map__grid-h" key={`h${top}`} style={{ top: `${top}%` }} />
                  ))}
                </div>

                <div className="map__axis" aria-hidden="true">
                  <span className="map__base" />
                  <span className="map__draw" style={{ transform: `scaleX(${drawn})` }} />
                  <span className="map__token" style={{ left: `${drawn * 100}%` }} />

                  {STOPS.map((stop, index) => {
                    const fraction = stop.km / TOTAL_KM;
                    const reached = p >= fraction - 0.005;
                    const branch = clamp01((p - fraction) * 7);
                    const alignment =
                      index === 0
                        ? "translateX(0)"
                        : index === STOPS.length - 1
                          ? "translateX(-100%)"
                          : "translateX(-50%)";

                    return (
                      <span
                        className={`map__node${reached ? " is-reached" : ""}`}
                        key={stop.code}
                        style={{ left: `${fraction * 100}%` }}
                      >
                        <span className="map__branch" style={{ transform: `scaleY(${branch})` }} />
                        <span className="map__dot" />
                        <span className="map__label" style={{ transform: alignment }}>
                          <span className="map__code">{stop.code}</span>
                          <span className="map__city">{stop.city}</span>
                        </span>
                      </span>
                    );
                  })}
                </div>

                <span className="map__panel-tag">Lane 01 / RTM — BRI</span>
              </div>

              <div className="map__readout">
                <div className="readout">
                  <span className="readout__k">Distance covered</span>
                  <span className="readout__v">
                    {String(km).padStart(4, "0")} <small>KM</small>
                  </span>
                </div>
                <div className="readout">
                  <span className="readout__k">ETA remaining</span>
                  <span className="readout__v">
                    {hours}:{minutes} <small>H</small>
                  </span>
                </div>
                <div className="readout">
                  <span className="readout__k">Current scan</span>
                  <span className="readout__v readout__v--text">{STOPS[active].code}</span>
                </div>
                <div className="readout">
                  <span className="readout__k">Consignment</span>
                  <span className="readout__v readout__v--text">{LABEL}</span>
                </div>
              </div>

              <div className="map__foot">
                <span>{STOPS[active].role}</span>
                <span>{String(Math.round(p * 100)).padStart(3, "0")}% of lane</span>
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </div>
  );
}
