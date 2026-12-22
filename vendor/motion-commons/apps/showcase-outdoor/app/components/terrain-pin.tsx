"use client";

import { PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { TerrainArt } from "./terrain-art";

const STAGES = ["TRAILHEAD", "RIDGE", "CAMP"] as const;

export function TerrainPin() {
  return (
    <section className="traverse" id="traverse">
      <PinnedSection
        length="140vh"
        className="traverse__pin"
        stageClassName="traverse__stage"
      >
        {(progress, reduced) => {
          const p = reduced ? 1 : Math.min(1, Math.max(0, progress));
          const km = (p * 12).toFixed(1);
          const stageIndex = Math.min(STAGES.length - 1, Math.floor(p * STAGES.length));
          const stage = reduced ? "TRAILHEAD" : STAGES[stageIndex];
          const copy =
            stage === "TRAILHEAD"
              ? "Gate, gravel, and the first switchback. The pack is closed; the poles are still clipped."
              : stage === "RIDGE"
                ? "Wind on the spine. Poles planted, mid-layer on, the far valley flattened under cloud."
                : "Pitch before dark. Tent up, stove lit, twelve pieces accounted for on the groundsheet.";

          return (
            <div className="traverse__inner" style={{ "--p": p } as CSSProperties}>
              <div className="traverse__head">
                <span className="eyebrow">02 / 05 — Twelve kilometres</span>
                <span className="traverse__count">KM {km.padStart(4, "0")}</span>
              </div>

              <div className="traverse__field">
                <TerrainArt
                  className="traverse__art"
                  stage={stage}
                  back={-p * 4}
                  mid={-p * 9}
                  front={-p * 15}
                  sun={-p * 64}
                />
                <span className="traverse__marker" aria-hidden="true">
                  <span className="traverse__marker-label">YOU ARE HERE</span>
                </span>
                <div className="traverse__legend" key={stage}>
                  {reduced ? (
                    <>
                      <div><span className="traverse__stage-name">TRAILHEAD</span><p>Gate, gravel, and the first switchback. The pack is closed; the poles are still clipped.</p></div>
                      <div><span className="traverse__stage-name">RIDGE</span><p>Wind on the spine. Poles planted, mid-layer on, the far valley flattened under cloud.</p></div>
                      <div><span className="traverse__stage-name">CAMP</span><p>Pitch before dark. Tent up, stove lit, twelve pieces accounted for on the groundsheet.</p></div>
                    </>
                  ) : (
                    <>
                      <span className="traverse__stage-name">{stage}</span>
                      <p>{copy}</p>
                    </>
                  )}
                </div>
              </div>

              <div className="traverse__track" aria-hidden="true">
                <span className="traverse__fill" />
                <span className="traverse__dot" />
              </div>

              <div className="traverse__foot">
                <span>3-season rating</span>
                <span>40 L pack · 1,280 g</span>
                <span>12 pieces, nothing spare</span>
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
