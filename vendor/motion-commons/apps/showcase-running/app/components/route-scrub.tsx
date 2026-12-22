"use client";

import { ScrollScrub } from "@motion-commons/motion";

const checkpoints = [
  { label: "PARK GATE", x: 14, y: 28, at: 0, align: "start" as const },
  { label: "CANAL TURN", x: 50, y: 28, at: 0.34, align: "middle" as const },
  { label: "FOOTBRIDGE", x: 50, y: 70, at: 0.64, align: "middle" as const },
  { label: "EAST GATE", x: 86, y: 70, at: 1, align: "end" as const },
] as const;

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

function clock(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(
    total % 60,
  ).padStart(2, "0")}`;
}

export function RouteScrub() {
  return (
    <section className="route" id="route" aria-label="The ten kilometre route">
      <ScrollScrub className="route__scroll" start="top" end="bottom">
        {(progress) => {
          const paceSeconds = 390 - progress * 105;
          const distance = (progress * 10).toFixed(1);
          const leg1 = clamp01(progress / 0.34);
          const leg2 = clamp01((progress - 0.34) / 0.3);
          const leg3 = clamp01((progress - 0.64) / 0.36);

          let runnerX = 14 + leg1 * 36;
          let runnerY = 28;
          if (progress > 0.34 && progress <= 0.64) {
            runnerX = 50;
            runnerY = 28 + leg2 * 42;
          } else if (progress > 0.64) {
            runnerX = 50 + leg3 * 36;
            runnerY = 70;
          }

          return (
            <div className="route__inner shell">
              <div className="route__head">
                <span className="eyebrow">02 / The route</span>
                <h2>The line draws itself.</h2>
                <p>
                  Ten kilometres from the park gate to the east gate. Scroll to
                  run it: the pace drops from an easy 06:30 to a tempo 04:45,
                  and each checkpoint turns on as you reach it.
                </p>
              </div>

              <div className="route__body">
                <div
                  className="route__map"
                  role="img"
                  aria-label={`Route ${distance} of 10 kilometres complete, pace ${clock(
                    paceSeconds,
                  )} per kilometre`}
                >
                  <div className="route__grid" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>

                  <div className="route__path" aria-hidden="true">
                    <span
                      className="route__leg route__leg--one"
                      style={{ transform: `scaleX(${leg1})` }}
                    />
                    <span
                      className="route__leg route__leg--two"
                      style={{ transform: `scaleY(${leg2})` }}
                    />
                    <span
                      className="route__leg route__leg--three"
                      style={{ transform: `scaleX(${leg3})` }}
                    />
                  </div>

                  {checkpoints.map((checkpoint) => (
                    <div
                      key={checkpoint.label}
                      className="route__checkpoint"
                      data-align={checkpoint.align}
                      data-on={progress >= checkpoint.at}
                      style={{
                        left: `${checkpoint.x}%`,
                        top: `${checkpoint.y}%`,
                      }}
                    >
                      <span className="route__dot" />
                      <span className="route__place">{checkpoint.label}</span>
                    </div>
                  ))}

                  <div
                    className="route__runner"
                    aria-hidden="true"
                    style={{ left: `${runnerX}%`, top: `${runnerY}%` }}
                  />
                </div>

                <div className="route__pace">
                  <span className="eyebrow">Pace / per kilometre</span>
                  <div className="route__digits">
                    {clock(paceSeconds)}
                    <span>/KM</span>
                  </div>

                  <div className="route__distance">
                    <span>{distance}</span>
                    <span>/ 10.0 KM</span>
                  </div>

                  <div className="route__splits">
                    <div>
                      <span>1 KM</span>
                      <strong>{clock(paceSeconds)}</strong>
                    </div>
                    <div>
                      <span>5 KM</span>
                      <strong>{clock(paceSeconds * 5)}</strong>
                    </div>
                    <div>
                      <span>10 KM</span>
                      <strong>{clock(paceSeconds * 10)}</strong>
                    </div>
                  </div>

                  <p>
                    Splits are recalculated from the pace you are holding at
                    this point on the line. The clock does not wait.
                  </p>
                </div>
              </div>

              <div className="route__foot">
                <span>06:30 START · EAST GATE</span>
                <span>{String(Math.round(progress * 100)).padStart(3, "0")}% / ROUTE</span>
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
