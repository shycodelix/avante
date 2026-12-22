"use client";

import type { CSSProperties } from "react";
import { PinnedSection, useReducedMotion } from "@motion-commons/motion";
import { OnesieArt } from "./baby-illustrations";

const STAGES = [
  {
    no: "01",
    age: "0-3",
    stage: "newborn" as const,
    heading: "Newborn.",
    body: "A wrap shirt that opens flat, so a first change never goes over the head. 190 gsm organic interlock, flatlocked seams, and nickel-free snaps at the shoulder.",
    meta: ["Wrap opening", "190 gsm interlock", "Nickel-free snaps"],
  },
  {
    no: "02",
    age: "3-12",
    stage: "moving" as const,
    heading: "Moving.",
    body: "The same interlock, cut longer through the body with a wider gusset for crawling. Reinforced knees take the friction of a floor that is never quite clean.",
    meta: ["Wider gusset", "Reinforced knees", "Grow-with hem"],
  },
  {
    no: "03",
    age: "12-24",
    stage: "walking" as const,
    heading: "Walking.",
    body: "Room at the shoulder and a longer rise for first steps. The 01 size system keeps the same neckline and snap pitch, so each stage feels familiar.",
    meta: ["Longer rise", "Same snap pitch", "Hand-me-down ready"],
  },
];

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

/** Exclusive stage hand-off: outgoing copy fully hidden before the next appears. */
export function GrowthStages() {
  const reduced = useReducedMotion();

  return (
    <section className="growth" id="stages">
      <PinnedSection
        className="growth__pin"
        stageClassName="growth__stage"
        length="120vh"
        start="top"
        end="bottom"
      >
        {(raw) => {
          const p = reduced ? 0.92 : clamp01(raw);
          const active =
            p >= 1
              ? STAGES.length - 1
              : Math.min(STAGES.length - 1, Math.floor(p * STAGES.length));
          const local = p >= 1 ? 0.5 : (p * STAGES.length) % 1;
          // Hold fully opaque through the middle of each third; fade only at edges.
          const hold =
            local < 0.1 ? local / 0.1 : local > 0.9 ? (1 - local) / 0.1 : 1;
          /* Every stage fills ~40vh — no tiny newborn. Length grows via art, not CSS shrink. */
          const scale = 1;
          const current = STAGES[active];
          const centreBack = Math.round(50 + active * 18 + local * 6);
          const chest = Math.round(42 + active * 5 + local * 2);
          const sleeve = Math.round(14 + active * 4 + local * 2);

          return (
            <div className="growth__layout">
              <div className="growth__top">
                <span className="eyebrow">01 / The 01 size system</span>
                <span className="growth__readout">
                  <b>{current.age}</b> months
                </span>
              </div>

              <div className="growth__main">
                <div className="growth__panels">
                  {STAGES.map((stage, index) => {
                    const visible = index === active;
                    const style = {
                      opacity: visible ? hold : 0,
                      visibility: visible && hold > 0.02 ? "visible" : "hidden",
                      transform: `translate3d(0, ${visible ? (1 - hold) * 16 : 0}px, 0)`,
                      pointerEvents: visible ? "auto" : "none",
                    } as CSSProperties;

                    return (
                      <article
                        className="stage-panel"
                        key={stage.no}
                        style={style}
                        aria-hidden={!visible}
                      >
                        <span className="stage-panel__no">
                          {stage.no} · {stage.age} months
                        </span>
                        <h2 className="stage-panel__heading">{stage.heading}</h2>
                        <p className="stage-panel__body">{stage.body}</p>
                        <ul className="stage-panel__meta">
                          {stage.meta.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </article>
                    );
                  })}
                </div>

                <div className="growth__art">
                  <div
                    className="grow-art"
                    style={{ transform: `scale(${scale})` }}
                  >
                    <OnesieArt stage={current.stage} />
                  </div>
                  <div className="growth__measure">
                    <span>{centreBack} cm centre back</span>
                    <span>
                      chest {chest} cm · sleeve {sleeve} cm
                    </span>
                  </div>
                </div>
              </div>

              <div className="growth__ruler" aria-hidden="true">
                <span className="growth__ruler-line" />
                <span className="growth__ruler-fill" style={{ transform: `scaleX(${p})` }} />
                <span className="growth__marker" style={{ left: `${p * 100}%` }} />
                <div className="growth__ticks">
                  {STAGES.map((stage) => (
                    <span key={stage.no}>{stage.age} months</span>
                  ))}
                </div>
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
