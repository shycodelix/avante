"use client";

import { ScrollScrub } from "@motion-commons/motion";

const tracks = [
  { no: "A1", title: "Half Light", duration: "4:12", seconds: 252 },
  { no: "A2", title: "Cold Read", duration: "3:48", seconds: 228 },
  { no: "A3", title: "Room Tone", duration: "5:02", seconds: 302 },
  { no: "A4", title: "Last Call", duration: "4:33", seconds: 273 },
] as const;

const totalSeconds = tracks.reduce((sum, track) => sum + track.seconds, 0);

function formatTime(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(
    seconds % 60,
  ).padStart(2, "0")}`;
}

export function TrackTimeline() {
  return (
    <section className="tracks shell" id="tracks" aria-label="Side A running order">
      <ScrollScrub className="tracks__scroll" start="top" end="bottom">
        {(progress) => {
          const p = Math.min(1, Math.max(0, progress));
          const elapsed = Math.round(p * totalSeconds);
          let rest = elapsed;
          let activeIndex = 0;

          while (
            activeIndex < tracks.length - 1 &&
            rest >= tracks[activeIndex].seconds
          ) {
            rest -= tracks[activeIndex].seconds;
            activeIndex += 1;
          }

          return (
            <div className="tracks__stage">
              <div className="tracks__inner">
                <div className="tracks__head">
                  <div>
                    <span className="eyebrow">03 / Running order</span>
                    <h2>Side A, start to finish.</h2>
                  </div>
                  <p>
                    Four tracks, {formatTime(totalSeconds)}. The ruler follows the
                    needle; orange marks what has already played. Track A3 is the
                    long one, recorded in a single take with the microphones left
                    open.
                  </p>
                </div>

                <div className="tracks__rail" aria-hidden="true">
                  <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
                </div>

                <div className="tracks__list">
                  {tracks.map((track, index) => {
                    const fill =
                      index < activeIndex
                        ? 1
                        : index === activeIndex
                          ? rest / track.seconds
                          : 0;

                    return (
                      <div
                        key={track.no}
                        className={`tracks__row${
                          index === activeIndex ? " is-active" : ""
                        }`}
                      >
                        <span className="tracks__no">{track.no}</span>
                        <div className="tracks__main">
                          <span className="tracks__title">{track.title}</span>
                          <div className="tracks__wave" aria-hidden="true">
                            {Array.from({ length: 28 }, (_, bar) => {
                              const height = 6 + ((bar * 11 + index * 5) % 15) * 2;
                              return (
                                <span
                                  key={bar}
                                  className={`tracks__bar${
                                    bar < fill * 28 ? " is-played" : ""
                                  }`}
                                  style={{ height: `${height}px` }}
                                />
                              );
                            })}
                          </div>
                        </div>
                        <span className="tracks__time">{track.duration}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="tracks__foot">
                  <span className="eyebrow">Needle position</span>
                  <span className="tracks__elapsed" aria-live="polite">
                    {formatTime(elapsed)}
                  </span>
                  <span className="eyebrow">
                    {String(activeIndex + 1).padStart(2, "0")} / {tracks.length}
                  </span>
                </div>
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
