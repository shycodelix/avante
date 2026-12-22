"use client";

import type { CSSProperties } from "react";
import { PinnedSection } from "@motion-commons/motion";

const phases = [
  {
    key: "WARM-UP",
    start: 0,
    end: 10,
    window: "00:00 — 10:00",
    title: "Open the joints.",
    detail:
      "Ten minutes to raise the temperature. Joint prep first, then loaded sled walks, then the bar. Nothing here is a test.",
    items: ["6 min joint prep", "3 min sled walks", "1 min bar ramp"],
  },
  {
    key: "WORK",
    start: 10,
    end: 35,
    window: "10:00 — 35:00",
    title: "Eight stations. One round at a time.",
    detail:
      "Twenty-five minutes on the floor. Loads go up every round; a coach checks depth before you leave the station.",
    items: ["12 working reps per station", "60 seconds to move", "Loads go up each round"],
  },
  {
    key: "CONDITIONING",
    start: 35,
    end: 45,
    window: "35:00 — 45:00",
    title: "Leave it on the floor.",
    detail:
      "The last ten minutes are for the rower, the carries, and a hard stop at the clock. The next session starts where this one ends.",
    items: ["5 min row intervals", "3 min carry circuit", "2 min breathing reset"],
  },
] as const;

/** Outgoing clears first; incoming takes the frame with no blank beat. */
function swapStyle(isActive: boolean): CSSProperties {
  return {
    opacity: isActive ? 1 : 0,
    pointerEvents: isActive ? "auto" : "none",
    transition: isActive
      ? "opacity 140ms ease 40ms"
      : "opacity 60ms linear 0ms",
  };
}

export function SetSequence() {
  return (
    <section className="sets" id="sets" aria-label="The forty-five minute session">
      <PinnedSection
        className="sets__pin"
        stageClassName="sets__stage"
        length="20vh"
        start="top"
        end="bottom"
      >
        {(progress) => {
          const p = Math.min(1, Math.max(0, progress));
          // Running session clock — starts mid warm-up, never a dead 00:00.
          const totalSeconds = Math.round(180 + p * (45 * 60 - 180));
          const minutes = Math.floor(totalSeconds / 60);
          const seconds = totalSeconds % 60;
          const elapsedMin = totalSeconds / 60;

          let phaseIndex = phases.length - 1;
          for (let index = 0; index < phases.length; index += 1) {
            if (elapsedMin < phases[index].end) {
              phaseIndex = index;
              break;
            }
          }
          const phase = phases[phaseIndex];

          return (
            <div className="sets__inner">
              <div className="sets__head">
                <span className="eyebrow">03 / The session</span>
                <span className="eyebrow">45:00 / 8 stations / 6 coaches</span>
              </div>

              <div className="sets__body">
                <div className="sets__clock">
                  <span className="sets__clock-key">{phase.key} · SESSION CLOCK</span>
                  <div
                    className="sets__time"
                    role="timer"
                    aria-label={`Elapsed ${String(minutes).padStart(2, "0")} minutes ${String(seconds).padStart(2, "0")} seconds of 45:00`}
                  >
                    <span>{String(minutes).padStart(2, "0")}</span>
                    <i>:</i>
                    <span>{String(seconds).padStart(2, "0")}</span>
                  </div>
                  <span className="sets__clock-total">ELAPSED / 45:00</span>
                  <div className="sets__ticks" aria-hidden="true">
                    {Array.from({ length: 9 }, (_, tick) => (
                      <span
                        key={tick}
                        className={p >= (tick + 1) / 9 ? "is-on" : ""}
                      />
                    ))}
                  </div>
                </div>

                <div className="sets__detail">
                  <div className="sets__copy-stack">
                    {phases.map((entry, index) => (
                      <div
                        key={entry.key}
                        className="sets__copy"
                        style={swapStyle(index === phaseIndex)}
                        aria-hidden={index !== phaseIndex}
                      >
                        <span className="sets__window">{entry.window}</span>
                        <h2>{entry.title}</h2>
                        <p>{entry.detail}</p>
                        <ul className="sets__items">
                          {entry.items.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  <div className="sets__phases">
                    {phases.map((entry, index) => (
                      <div
                        key={entry.key}
                        className="sets__phase"
                        data-active={index === phaseIndex}
                      >
                        <span className="sets__phase-no">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="sets__phase-key">{entry.key}</span>
                        <span className="sets__phase-window">{entry.window}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <span className="hf-sr-only" aria-live="polite">
                {phase.key}: {phase.title}
              </span>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
