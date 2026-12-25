"use client";

import { PinnedSection } from "@motion-commons/motion";

const stations = [
  { no: "01", name: "Sled push", load: "12 m × 4", icon: "sled" },
  { no: "02", name: "Barbell reps", load: "12 reps", icon: "barbell" },
  { no: "03", name: "Kettlebell", load: "16 reps", icon: "kettlebell" },
  { no: "04", name: "Row", load: "250 m", icon: "rower" },
  { no: "05", name: "Rim raise", load: "10 reps", icon: "rim" },
  { no: "06", name: "Box step", load: "12 each", icon: "box" },
  { no: "07", name: "Carry", load: "20 m", icon: "carry" },
  { no: "08", name: "Finisher", load: "10 reps", icon: "clock" },
] as const;

const totalReps = 96;

/** Equipment drawings sized to read as gear, not emoji. */
function StationIcon({ kind }: { kind: (typeof stations)[number]["icon"] }) {
  const common = {
    viewBox: "0 0 64 64",
    className: "station-icon",
    "aria-hidden": true,
  } as const;

  if (kind === "sled") {
    return (
      <svg {...common}>
        <rect className="icon-plate" x="2" y="2" width="60" height="60" rx="3" />
        <path className="icon-body" d="M10 40h42l-5 12H15z" />
        <path className="icon-body" d="M16 40V28h18v12z" />
        <path className="icon-hot" d="M34 28l10-12h8v5h-5l-7 9z" />
        <rect className="icon-hot" x="10" y="50" width="6" height="7" />
        <rect className="icon-hot" x="48" y="50" width="6" height="7" />
        <path className="icon-body" d="M14 28h4v-6h12v6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }
  if (kind === "barbell") {
    return (
      <svg {...common}>
        <rect className="icon-plate" x="2" y="2" width="60" height="60" rx="3" />
        <rect className="icon-body" x="8" y="30" width="48" height="5" rx="1" />
        <rect className="icon-body" x="10" y="20" width="6" height="24" />
        <rect className="icon-body" x="18" y="22" width="5" height="20" />
        <rect className="icon-body" x="41" y="22" width="5" height="20" />
        <rect className="icon-body" x="48" y="20" width="6" height="24" />
        <path className="icon-hot" d="M28 10h8v12h-8z" />
        <circle className="icon-hot" cx="32" cy="32" r="3" />
      </svg>
    );
  }
  if (kind === "kettlebell") {
    return (
      <svg {...common}>
        <rect className="icon-plate" x="2" y="2" width="60" height="60" rx="3" />
        <path
          className="icon-body"
          d="M20 26c0-7 5-11 12-11s12 4 12 11v3h4c3 0 5 2 6 5l3 16c1 5-2 9-7 9H20c-5 0-8-4-7-9l3-16c1-3 3-5 6-5h4z"
        />
        <path className="icon-hot" d="M24 26a8 8 0 0 1 16 0v2H24z" />
        <circle className="icon-hot" cx="32" cy="44" r="4" />
      </svg>
    );
  }
  if (kind === "rower") {
    return (
      <svg {...common}>
        <rect className="icon-plate" x="2" y="2" width="60" height="60" rx="3" />
        <circle className="icon-body" cx="14" cy="40" r="10" />
        <circle className="icon-hot" cx="14" cy="40" r="3.5" />
        <rect className="icon-body" x="22" y="37" width="30" height="5" rx="1" />
        <path className="icon-hot" d="M28 37l8-14h12v4H39l-6 10z" />
        <rect className="icon-body" x="48" y="22" width="4" height="12" />
        <path className="icon-body" d="M10 50h44" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
      </svg>
    );
  }
  if (kind === "rim") {
    return (
      <svg {...common}>
        <rect className="icon-plate" x="2" y="2" width="60" height="60" rx="3" />
        <circle className="icon-body" cx="32" cy="34" r="16" />
        <circle className="icon-plate" cx="32" cy="34" r="9" />
        <rect className="icon-hot" x="22" y="8" width="4" height="12" />
        <rect className="icon-hot" x="38" y="8" width="4" height="12" />
        <rect className="icon-body" x="20" y="8" width="24" height="4" />
        <path className="icon-hot" d="M29 50h6v8h-6z" />
      </svg>
    );
  }
  if (kind === "box") {
    return (
      <svg {...common}>
        <rect className="icon-plate" x="2" y="2" width="60" height="60" rx="3" />
        <path className="icon-body" d="M8 52h48V36H8z" />
        <path className="icon-body" d="M12 36V22h40v14z" />
        <path className="icon-hot" d="M24 22V8h28v14z" />
        <path className="icon-hot" d="M28 4h8v6h-8z" />
        <path className="icon-body" d="M12 36h40M8 52h48" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.35" />
      </svg>
    );
  }
  if (kind === "carry") {
    return (
      <svg {...common}>
        <rect className="icon-plate" x="2" y="2" width="60" height="60" rx="3" />
        <rect className="icon-body" x="8" y="22" width="5" height="18" />
        <rect className="icon-body" x="15" y="22" width="5" height="18" />
        <rect className="icon-body" x="22" y="22" width="5" height="18" />
        <rect className="icon-body" x="8" y="22" width="19" height="4" />
        <rect className="icon-body" x="8" y="36" width="19" height="4" />
        <rect className="icon-body" x="37" y="22" width="5" height="18" />
        <rect className="icon-body" x="44" y="22" width="5" height="18" />
        <rect className="icon-body" x="51" y="22" width="5" height="18" />
        <rect className="icon-body" x="37" y="22" width="19" height="4" />
        <rect className="icon-body" x="37" y="36" width="19" height="4" />
        <rect className="icon-hot" x="26" y="28" width="12" height="5" />
        <path className="icon-hot" d="M28 18h8v6h-8z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect className="icon-plate" x="2" y="2" width="60" height="60" rx="3" />
      <circle className="icon-body" cx="32" cy="34" r="18" />
      <circle className="icon-plate" cx="32" cy="34" r="12" />
      <path className="icon-hot" d="M32 34l10-12h4L34 38h-2z" />
      <circle className="icon-hot" cx="32" cy="34" r="3.5" />
      <rect className="icon-body" x="26" y="6" width="12" height="6" />
    </svg>
  );
}

/** Eight stations count up while the stage is pinned to the viewport. */
export function RepCounter() {
  return (
    <section className="counter" id="reps" aria-label="The rep count">
      <PinnedSection
        className="counter__pin"
        stageClassName="counter__stage"
        length="80vh"
        start="top"
        end="bottom"
      >
        {(progress) => {
          const p = Math.min(1, Math.max(0, progress));
          /* Enter already counting — never show a dead 000 board. */
          const board = Math.min(1, 12 / totalReps + p * (1 - 12 / totalReps));
          const reps = Math.max(12, Math.round(board * totalReps));
          const active = Math.min(
            stations.length - 1,
            Math.max(0, Math.floor(board * stations.length)),
          );

          return (
            <div className="counter__inner">
              <div className="counter__head">
                <div>
                  <span className="eyebrow">02 / The count</span>
                  <h2>Eight stations. Ninety-six reps.</h2>
                </div>
                <p>
                  The board counts the work as you scroll. Each station fills in
                  turn; nothing moves until the station before it is done. That
                  is the whole session in one line.
                </p>
              </div>

              <div className="counter__body">
                <div
                  className="counter__figure"
                  role="img"
                  aria-label={`${reps} of ${totalReps} reps completed`}
                >
                  <span className="counter__digits">
                    {String(reps).padStart(3, "0")}
                  </span>
                  <span className="counter__unit">REPS / 096</span>
                </div>

                <div className="counter__path">
                  <div className="counter__spine" aria-hidden="true">
                    <span style={{ width: `${board * 100}%` }} />
                  </div>

                  <div className="counter__stations">
                    {stations.map((station, index) => {
                      const fill = Math.max(
                        0,
                        Math.min(1, board * stations.length - index),
                      );

                      return (
                        <div
                          key={station.no}
                          className={`counter__station${
                            fill > 0 ? " is-on" : ""
                          }`}
                        >
                          <div className="counter__bar" aria-hidden="true">
                            <span
                              className="counter__bar-fill"
                              style={{ height: `${fill * 100}%` }}
                            />
                            <span className="counter__icon">
                              <StationIcon kind={station.icon} />
                            </span>
                          </div>
                          <span className="counter__no">{station.no}</span>
                          <span className="counter__name">{station.name}</span>
                          <span className="counter__load">{station.load}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div
                    className="counter__marker"
                    style={{ left: `${board * 100}%` }}
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="counter__foot">
                <span className="eyebrow">
                  {String(active + 1).padStart(2, "0")} / 08 ·{" "}
                  {stations[active].name}
                </span>
                <span className="eyebrow">Reps are counted out loud</span>
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
