"use client";

import { clamp, lerp, ScrollScrub } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { FrameFront, FrameProfile, FrameThreeQuarter } from "./frame-art";
import { activeLayer, crossfadeOpacity } from "./swap";

const VIEWS = [
  {
    label: "01 / FRONT",
    angle: -34,
    note: "42 mm lens / 18 mm bridge",
    Art: FrameFront,
  },
  {
    label: "02 / THREE-QUARTER",
    angle: 0,
    note: "9 mm acetate, cut then tumbled",
    Art: FrameThreeQuarter,
  },
  {
    label: "03 / PROFILE",
    angle: 34,
    note: "145 mm temple, 22 g total",
    Art: FrameProfile,
  },
] as const;

/**
 * Three distinct drawings crossfade on scroll — front, three-quarter, and
 * profile — instead of rotating one flat silhouette. Art blends across the
 * hand-off so the stage never hard-cuts or goes empty.
 */
export function Angles() {
  return (
    <section className="angles" id="angles">
      <ScrollScrub className="angles__scrub" start="top" end="bottom">
        {(progress) => {
          const p = clamp(progress);
          const angle = lerp(VIEWS[0].angle, VIEWS[2].angle, p);
          const active = activeLayer(p, VIEWS.length);

          return (
            <div className="angles__stage">
              <div className="angles__head">
                <span className="eyebrow">02 / Three angles</span>
                <h2>One object, read three ways.</h2>
              </div>

              <div className="angles__scene">
                <span className="angles__guide angles__guide--h" aria-hidden="true" />
                <span className="angles__guide angles__guide--v" aria-hidden="true" />
                <span className="angles__baseline" aria-hidden="true" />

                <div className="angles__stack" role="img" aria-label={VIEWS[active].label}>
                  {VIEWS.map((view, index) => {
                    const opacity = crossfadeOpacity(p, index, VIEWS.length);
                    const Art = view.Art;
                    return (
                      <div
                        key={view.label}
                        className="angles__layer"
                        style={
                          {
                            opacity,
                            visibility: opacity > 0.02 ? "visible" : "hidden",
                          } as CSSProperties
                        }
                        aria-hidden={opacity < 0.02}
                      >
                        <Art />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="angles__foot">
                <ol className="angles__views">
                  {VIEWS.map((view, index) => (
                    <li
                      key={view.label}
                      className={index === active ? "is-active" : undefined}
                    >
                      {view.label}
                    </li>
                  ))}
                </ol>
                <div className="angles__meta">
                  <span className="angles__angle">
                    {Math.round(angle)}
                    <small>°</small>
                  </span>
                  <span>{VIEWS[active].note}</span>
                </div>
              </div>

              <div className="angles__rail" aria-hidden="true">
                <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
