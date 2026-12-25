"use client";

import type { CSSProperties } from "react";
import { clamp, easeOutCubic, PinnedSection } from "@motion-commons/motion";
import { RoomArt } from "./art";

const SCENES = [
  {
    number: "01",
    name: "MORNING",
    summary: "The blinds open to 40%. The kettle goes on. Lights rise to 60%.",
    note:
      "A single command at 07:10. Four devices answer, and the hall lamp waits until the entry sensor sees movement.",
    devices: "05 devices active",
  },
  {
    number: "02",
    name: "EVENING",
    summary: "Lights fall to 20%. Both locks engage. The hall sensor arms.",
    note:
      "At 19:40 the house moves to low light. The living lamp keeps its own dimming curve so the room never jumps.",
    devices: "07 devices active",
  },
  {
    number: "03",
    name: "AWAY",
    summary: "Everything off. The bridge and the two locks stay awake.",
    note:
      "The away scene is a state, not a timer. It holds until a registered phone comes back through the front door.",
    devices: "03 devices active",
  },
];

/* The outgoing layer drops to opacity 0 immediately and stops taking pointer
   events; only then does the incoming layer fade in. No two headlines overlap. */
function swapStyle(isActive: boolean): CSSProperties {
  return {
    opacity: isActive ? 1 : 0,
    pointerEvents: isActive ? "auto" : "none",
    transition: isActive
      ? "opacity 240ms ease 140ms"
      : "opacity 0ms linear 0ms",
  };
}

export function Rooms() {
  return (
    <PinnedSection
      className="rooms"
      stageClassName="rooms__stage"
        length="70vh"
    >
      {(progress) => {
        const p = clamp(progress);
        const active = Math.min(SCENES.length - 1, Math.floor(p * SCENES.length));
        const local = clamp(p * SCENES.length - active);
        const current = SCENES[active] ?? SCENES[0];
        const percent = String(Math.round(p * 100)).padStart(3, "0");
        const clock =
          active === 0
            ? `07:${String(10 + Math.round(local * 45)).padStart(2, "0")}`
            : active === 1
              ? `19:${String(40 + Math.round(local * 19)).padStart(2, "0")}`
              : `22:${String(5 + Math.round(local * 40)).padStart(2, "0")}`;

        return (
          <div className="rooms__inner">
            <div className="rooms__head">
              <span>02 / Three scenes</span>
              <span>Day cycle — {percent}%</span>
            </div>

            <div className="rooms__main">
              <div className="rooms__index rooms__steps">
                {SCENES.map((scene, index) => (
                  <div
                    className="rooms__step"
                    key={scene.number}
                    style={swapStyle(index === active)}
                  >
                    <span className="rooms__big">{scene.number}</span>
                    <span className="rooms__of">/ 03</span>
                    <span className="rooms__clock">
                      {index === active ? clock : index === 0 ? "07:10" : index === 1 ? "19:40" : "22:05"}
                    </span>
                  </div>
                ))}
              </div>

              <div className="rooms__screen">
                {SCENES.map((scene, index) => (
                  <div
                    key={scene.number}
                    className="rooms__scene"
                    aria-hidden={index !== active}
                    style={swapStyle(index === active)}
                  >
                    <RoomArt
                      scene={scene.name}
                      local={index === active ? local : 0}
                    />
                  </div>
                ))}
              </div>

              <div className="rooms__list">
                {SCENES.map((scene, index) => (
                  <div
                    key={scene.number}
                    className={index === active ? "rooms__item is-active" : "rooms__item"}
                  >
                    <span>{scene.number}</span>
                    <span>{scene.name}</span>
                    <span>{scene.devices}</span>
                  </div>
                ))}
                <div className="rooms__track" aria-hidden="true">
                  <span style={{ width: `${easeOutCubic(p) * 100}%` }} />
                </div>
              </div>
            </div>

            <div className="rooms__detail rooms__steps">
              {SCENES.map((scene, index) => (
                <div
                  className="rooms__step"
                  key={scene.number}
                  style={swapStyle(index === active)}
                >
                  <h2>{scene.summary}</h2>
                  <div className="rooms__detail-foot">
                    <p>{scene.note}</p>
                    <span>{scene.name} / LOCAL</span>
                  </div>
                </div>
              ))}
            </div>
            <span className="hf-sr-only" aria-live="polite">
              {current.name}: {current.summary}
            </span>
          </div>
        );
      }}
    </PinnedSection>
  );
}
