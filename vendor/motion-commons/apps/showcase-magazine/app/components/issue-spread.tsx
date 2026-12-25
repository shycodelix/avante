"use client";

import type { CSSProperties } from "react";
import { PinnedSection, clamp, lerp } from "@motion-commons/motion";
import { SpreadDrawing, type SpreadKind } from "./drawings";

const views = [
  {
    key: "PLAN" as SpreadKind,
    number: "01",
    label: "ARRIVAL / THRESHOLD / ROUTE",
    title: "The ground is the first room.",
    copy: "We start at the pavement: where the door actually is, which way people turn, and what the building asks them to ignore.",
  },
  {
    key: "ELEVATION" as SpreadKind,
    number: "02",
    label: "FACE / MATERIAL / WEATHER",
    title: "A facade is a promise.",
    copy: "Drawings show the day the photo was taken. We record the other nine months — rain, repair, repainting, wear.",
  },
  {
    key: "SECTION" as SpreadKind,
    number: "03",
    label: "CUT / FLOOR / LIGHT",
    title: "The cut tells the truth.",
    copy: "Floor to floor, light to light. The section shows the decisions a finished building has learned to hide.",
  },
];

/** A single issue opens across three ruled columns while the stage is pinned. */
export function IssueSpread() {
  return (
    <PinnedSection className="spread" stageClassName="spread__stage" length="130vh">
      {(progress) => {
        const p = clamp(progress);
        const active = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
        const gap = lerp(0, 5.5, p);

        return (
          <div className="spread__inner">
            <div className="spread__head">
              <span className="eyebrow">ISSUE 21 / THE GROUND FLOOR — SPREAD 01</span>
              <span className="spread__counter">
                {String(Math.round(p * 100)).padStart(3, "0")} / 100
              </span>
            </div>

            <div className="spread__columns" style={{ gap: `${gap}vw` }}>
              {views.map((view, index) => {
                const on = index === active;
                // Desktop: all three columns stay in the frame; inactive are quieter.
                // Mobile CSS forces inactive opacity to 0 so captions never stack.
                const style: CSSProperties = {
                  transform: `translateY(${lerp(14 - index * 14, 0, p)}px)`,
                  opacity: on ? 1 : lerp(0.55, 0.72, p),
                  ["--col-on" as string]: on ? 1 : 0,
                };

                return (
                  <article
                    className="spread__column"
                    key={view.key}
                    data-active={on ? "true" : "false"}
                    style={style}
                  >
                    <div className="spread__colhead">
                      <span>{view.number}</span>
                      <span>{view.key}</span>
                    </div>

                    <div className="spread__drawing">
                      <SpreadDrawing kind={view.key} />
                    </div>

                    <div className="spread__caption">
                      <span className="spread__label">{view.label}</span>
                      <h3>{view.title}</h3>
                      <p>{view.copy}</p>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="spread__foot">
              <div className="spread__tabs" aria-label="Drawing types">
                {views.map((view, index) => (
                  <span
                    key={view.key}
                    className={index === active ? "spread__tab is-active" : "spread__tab"}
                  >
                    {view.number} / {view.key}
                  </span>
                ))}
              </div>
              <div className="spread__track" aria-hidden="true">
                <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
              </div>
            </div>

            <span className="hf-sr-only" aria-live="polite">
              {views[active].title}
            </span>
          </div>
        );
      }}
    </PinnedSection>
  );
}
