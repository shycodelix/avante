"use client";

import { clamp, easeOutCubic, PinnedSection } from "@motion-commons/motion";
import { BalanceDrawing, FeedDrawing, NibDrawing } from "./drawings";

type Study = "nib" | "feed" | "balance";

const PHASES: {
  number: string;
  title: string;
  note: string;
  study: Study;
  headline: string;
  fact: string;
}[] = [
  {
    number: "01",
    title: "GEOMETRY",
    note: "Nib / 14k gold",
    study: "nib",
    headline: "A 21 mm writing face, ground to a 0.6 mm iridium point.",
    fact: "Shoulders meet the feed at 12°.",
  },
  {
    number: "02",
    title: "FLOW",
    note: "Feed / ebonite",
    study: "feed",
    headline: "A 0.25 mm channel draws ink evenly in both directions.",
    fact: "The breather hole holds the draw on returns.",
  },
  {
    number: "03",
    title: "BALANCE",
    note: "Posted / 27 g",
    study: "balance",
    headline: "The balance point sits 41 mm from the tip.",
    fact: "Directly over the first third of the hand.",
  },
];

function StudyArt({ study }: { study: Study }) {
  if (study === "nib") return <NibDrawing />;
  if (study === "feed") return <FeedDrawing />;
  return <BalanceDrawing />;
}

/** Hard cut: outgoing is fully hidden before the next index becomes active. */
function layerOpacity(index: number, active: number) {
  return index === active ? 1 : 0;
}

export function Phases() {
  return (
    <PinnedSection
      className="phase"
      stageClassName="phase__stage"
      length="130vh"
    >
      {(progress) => {
        const p = clamp(progress);
        const active = Math.min(PHASES.length - 1, Math.floor(p * PHASES.length));
        const current = PHASES[active] ?? PHASES[0];
        const percent = String(Math.round(p * 100)).padStart(3, "0");

        return (
          <div className="phase__inner">
            <div className="phase__head">
              <span>02 / Three decisions</span>
              <span>Scroll to advance — {percent}%</span>
            </div>

            <div className="phase__main">
              <div className="phase__visual">
                {PHASES.map((phase, index) => {
                  const isActive = index === active;
                  return (
                    <div
                      key={phase.number}
                      className={`phase__layer${isActive ? " is-active" : ""}`}
                      aria-hidden={!isActive}
                      style={{
                        opacity: layerOpacity(index, active),
                        visibility: isActive ? "visible" : "hidden",
                        pointerEvents: isActive ? "auto" : "none",
                      }}
                    >
                      <div className="draw-panel phase__panel">
                        <div className="phase__panel-head">
                          <span>
                            FIG. {phase.number} / {phase.title}
                          </span>
                          <span>{phase.note}</span>
                        </div>
                        <div className="phase__panel-art">
                          <StudyArt study={phase.study} />
                        </div>
                      </div>
                      <div className="phase__caption">
                        <span className="phase__index">{phase.number} / 03</span>
                        <div className="phase__caption-copy">
                          <h2>{phase.headline}</h2>
                          <p>{phase.fact}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="phase__steps">
                <ol className="phase__list">
                  {PHASES.map((phase, index) => (
                    <li
                      key={phase.number}
                      className={index === active ? "is-active" : undefined}
                    >
                      <span className="phase__num">{phase.number}</span>
                      <span className="phase__title">{phase.title}</span>
                      <span className="phase__note">{phase.note}</span>
                    </li>
                  ))}
                </ol>

                <div className="phase__ink" aria-hidden="true">
                  <span
                    className="phase__fill"
                    style={{ width: `${easeOutCubic(p) * 100}%` }}
                  />
                  <span
                    className="phase__dot"
                    style={{ left: `${easeOutCubic(p) * 100}%` }}
                  />
                </div>
                <span className="phase__current">
                  NOW MEASURING — {current.title}
                </span>
              </div>
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
