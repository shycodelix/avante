"use client";

import { PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const BEATS = [
  {
    n: "01",
    name: "Wall",
    text: "The plane goes up first. Lime plaster, sanded back until the corners read sharp enough to cut yourself on.",
  },
  {
    n: "02",
    name: "Floor",
    text: "Narrow oak, laid to the long axis. The joint pattern is set on the drawing before a single board is cut.",
  },
  {
    n: "03",
    name: "Joinery",
    text: "Walnut, oiled and scribed on site. Each cabinet meets the wall it was measured against, not a nominal drawing.",
  },
];

const BOARDS = [12, 24, 36, 48, 60, 72, 84];

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

/** Exclusive detail: outgoing copy fully hidden before the next appears. */
function detailVisibility(scaled: number, index: number) {
  const active = Math.min(2, Math.floor(Math.min(scaled, 2.999)));
  if (index !== active) {
    return { opacity: 0, visibility: "hidden" as const };
  }
  const local = scaled - active;
  const hold = local < 0.1 ? local / 0.1 : local > 0.9 && index < BEATS.length - 1 ? (1 - local) / 0.1 : 1;
  const clamped = Math.min(1, Math.max(0, hold));
  const visible = clamped > 0.04;
  return {
    opacity: visible ? clamped : 0,
    visibility: visible ? ("visible" as const) : ("hidden" as const),
  };
}

export function RoomAssembly() {
  return (
    <PinnedSection
      className="room"
      stageClassName="room__stage"
      length="110vh"
      start="top"
      end="bottom"
    >
      {(progress) => {
        const p = clamp01(progress);
        const scaled = p * 3;
        /* Room shell (wall + floor) is already drawn on entry; joinery builds in. */
        const wall = Math.max(0.82, clamp01(p / 0.26));
        const floor = Math.max(0.72, clamp01((p - 0.08) / 0.28));
        const joinery = clamp01((p - 0.28) / 0.4);
        const light = Math.max(0.35, clamp01((p - 0.55) / 0.35));
        const active = Math.min(2, Math.floor(Math.min(scaled, 2.999)));

        return (
          <div className="room__inner">
            <div className="room__head">
              <span className="eyebrow">02 / The assembly</span>
              <span className="room__legend">Wall / Floor / Joinery · 1:20</span>
            </div>

            <div className="room__title-row">
              <h2>
                A room,
                <br />
                assembled.
              </h2>
              <span className="room__phase">{BEATS[active].name} / 0{active + 1}</span>
            </div>

            <div className="room__scene" aria-hidden="true">
              <div
                className="room__wallside"
                style={{ opacity: wall, transform: `translate3d(${(1 - wall) * -18}px, 0, 0)` }}
              />
              <div
                className="room__wall"
                style={{ opacity: wall, transform: `translate3d(0, ${(1 - wall) * 26}px, 0)` }}
              >
                <span
                  className="room__light"
                  style={{ transform: `scaleY(${light})`, opacity: light }}
                />
              </div>
              <div
                className="room__floor"
                style={{ opacity: floor, transform: `scaleY(${floor})` }}
              >
                {BOARDS.map((left) => (
                  <span className="room__board" key={left} style={{ left: `${left}%` }} />
                ))}
              </div>
              <div
                className="room__joinery"
                style={{
                  opacity: joinery,
                  transform: `translate3d(0, ${(1 - joinery) * 46}px, 0)`,
                }}
              >
                <span className="joinery__top" />
                <span className="joinery__door joinery__door--left" />
                <span className="joinery__door joinery__door--right">
                  <span className="joinery__pull" />
                </span>
                <span className="joinery__plinth" />
              </div>
              <div
                className="room__bench"
                style={{ opacity: joinery, transform: `translate3d(${(1 - joinery) * 24}px, 0, 0)` }}
              />
              <span
                className="room__measure"
                style={{ transform: `scaleX(${wall})` }}
              />
              <span className="room__scene-label">Plane study / 07</span>
              <span className="room__scene-label room__scene-label--right">
                Assembly {String(Math.round(p * 100)).padStart(3, "0")}%
              </span>
            </div>

            <div className="room__beats" role="list">
              {BEATS.map((beat, index) => {
                const state = index === active ? "active" : index < active ? "done" : "idle";
                return (
                  <div
                    className="room__beat-tab"
                    data-state={state}
                    role="listitem"
                    key={beat.n}
                  >
                    <span className="room__beat-n">{beat.n} / {beat.name.toUpperCase()}</span>
                  </div>
                );
              })}
            </div>

            <div className="room__detail">
              {BEATS.map((beat, index) => {
                const { opacity, visibility } = detailVisibility(scaled, index);
                return (
                  <p
                    className="room__detail-copy"
                    key={beat.n}
                    style={{ opacity, visibility } as CSSProperties}
                    aria-hidden={visibility === "hidden"}
                  >
                    {beat.text}
                  </p>
                );
              })}
            </div>

            <div className="room__foot">
              <span>ROOM / 07 — Drawing to build</span>
              <span>{String(Math.round(p * 100)).padStart(3, "0")}% assembled</span>
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
