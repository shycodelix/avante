"use client";

import type { CSSProperties } from "react";
import { PinnedSection } from "@motion-commons/motion";
import { ChairStudyArt, PosterStudyArt, SystemStudyArt } from "./illustrations";

const HALLS = [
  {
    number: "01",
    name: "Forms",
    copy: "Chairs, tools and vessels — the objects a hand remembers.",
    count: "68 objects",
    spec: "Bent plywood · cast iron · glazed clay",
    Study: ChairStudyArt,
  },
  {
    number: "02",
    name: "Signs",
    copy: "Type, posters and wayfinding. The moment instruction becomes image.",
    count: "74 objects",
    spec: "Screenprint · enamel · painted steel",
    Study: PosterStudyArt,
  },
  {
    number: "03",
    name: "Systems",
    copy: "Kits, packaging and interfaces. Design as an agreement you never read.",
    count: "78 objects",
    spec: "Board · injection mould · printed grid",
    Study: SystemStudyArt,
  },
] as const;

export function HallWalk() {
  return (
    <section className="walk" id="galleries" aria-label="The three galleries">
      <PinnedSection
        length="130vh"
        className="walk__pin"
        stageClassName="walk__stage"
      >
        {(progress) => {
          const position = progress * (HALLS.length - 1);
          const active = Math.min(HALLS.length - 1, Math.floor(position + 0.001));
          const hall = HALLS[active];
          const local = position - active;
          /* Keep titles fully on-screen: hide bay copy while the bay is sliding. */
          const copySettled = local < 0.08 || active === HALLS.length - 1;
          const trackStyle: CSSProperties = {
            transform: `translate3d(${(-position * 100).toFixed(3)}vw, 0, 0)`,
          };

          return (
            <div className="walk__interior">
              <div className="walk__floor" aria-hidden="true">
                <div className="walk__floor-grid">
                  {Array.from({ length: 13 }, (_, line) => (
                    <span
                      key={`seam-${line}`}
                      className="walk__seam"
                      style={{ left: `${line * 9}%` }}
                    />
                  ))}
                  {Array.from({ length: 5 }, (_, line) => (
                    <span
                      key={`cross-${line}`}
                      className="walk__cross"
                      style={{ top: `${10 + line * 23}%` }}
                    />
                  ))}
                </div>
              </div>

              <div className="walk__ceiling" aria-hidden="true">
                {Array.from({ length: 9 }, (_, light) => (
                  <span
                    key={light}
                    className={
                      light === 4
                        ? "walk__light walk__light--accent"
                        : "walk__light"
                    }
                    style={{
                      left: `${light * 13}%`,
                      transform: `translate3d(${(-progress * 380).toFixed(2)}vw, 0, 0)`,
                    }}
                  />
                ))}
              </div>

              <div className="walk__track" style={trackStyle}>
                {HALLS.map((room, index) => {
                  const Study = room.Study;
                  const showCopy = index === active && copySettled;
                  return (
                    <article
                      className={showCopy ? "walk__bay is-active" : "walk__bay"}
                      key={room.number}
                    >
                      <div className="walk__bay-top">
                        <span className="label">Gallery {room.number} / 03</span>
                        <span className="label walk__bay-spec">{room.spec}</span>
                      </div>
                      <div
                        className="walk__bay-copy"
                        aria-hidden={!showCopy}
                      >
                        <h2 className="walk__bay-title">{room.name}</h2>
                        <p className="walk__bay-line">{room.copy}</p>
                        <span className="label">{room.count}</span>
                      </div>
                      <div className="walk__plinth">
                        <Study />
                        <span className="walk__plinth-label label">
                          Study {room.number} / Archive
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="walk__hud">
                <span className="label walk__hud-side">
                  Walking / Hall {hall.number} of 03
                </span>
                <span className="walk__hud-title" key={hall.number}>
                  {hall.name}
                </span>
                <span className="label walk__hud-side walk__hud-side--end">
                  {hall.count}
                </span>
              </div>
              <div className="walk__rail" aria-hidden="true">
                <span style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} />
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
