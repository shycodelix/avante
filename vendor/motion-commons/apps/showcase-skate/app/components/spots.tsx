"use client";

import { PinnedSection } from "@motion-commons/motion";
import { BowlDrawing, LedgeDrawing, StairDrawing } from "./skate-art";

const SPOTS = [
  {
    num: "01",
    name: "LEDGE",
    kind: "Grind",
    detail: "18 cm coping, four metres long. Boardslide in, 50-50 out.",
    spec: "COPING / 18 CM",
    Art: LedgeDrawing,
  },
  {
    num: "02",
    name: "STAIR",
    kind: "Drop",
    detail: "Six steps, 1.2 m down. Jump it, land it, walk back up.",
    spec: "DROP / 1.2 M",
    Art: StairDrawing,
  },
  {
    num: "03",
    name: "BOWL",
    kind: "Transition",
    detail: "2.4 m deep with a 9 ft transition. Carry speed out of the line.",
    spec: "DEPTH / 2.4 M",
    Art: BowlDrawing,
  },
];

/** Discrete crossfade between spots — no edge-clipped carousel words. */
function spotVisibility(progress: number, index: number) {
  const segment = 1 / SPOTS.length;
  const start = index * segment;
  const end = start + segment;
  const fade = segment * 0.18;

  if (progress < start - fade || progress > end + fade) return 0;
  if (progress >= start && progress <= end) return 1;
  if (progress < start) return Math.max(0, 1 - (start - progress) / fade);
  return Math.max(0, 1 - (progress - end) / fade);
}

export function Spots() {
  return (
    <PinnedSection className="spots" stageClassName="spots__stage" length="130vh">
      {(progress) => {
        const index = Math.min(2, Math.floor(progress * 3));
        const spot = SPOTS[index];

        return (
          <div className="spots__inner">
            <div className="spots__head">
              <p className="eyebrow">03 / Three places we skate</p>
              <span className="spots__counter">
                {spot.num} / 03
              </span>
            </div>

            <div className="spots__stage-body">
              {SPOTS.map((item, i) => {
                const opacity = spotVisibility(progress, i);
                const visible = opacity > 0.02;

                return (
                  <div
                    className="spots__panel"
                    key={item.num}
                    style={{
                      opacity,
                      visibility: visible ? "visible" : "hidden",
                      pointerEvents: opacity > 0.5 ? "auto" : "none",
                    }}
                    aria-hidden={opacity < 0.5}
                  >
                    <div className="spot-art">
                      <item.Art />
                    </div>

                    <div className="spot-copy">
                      <span className="spot-copy__kind">
                        {item.kind} — spot {item.num}
                      </span>
                      <h2>{item.name}</h2>
                      <p>{item.detail}</p>
                      <span className="spot-copy__spec">{item.spec}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="spots__foot">
              <span className="spots__mark">CURB / 08</span>
              <div className="spots__progress">
                <i style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} />
              </div>
              <span>{Math.round(progress * 100)}%</span>
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
