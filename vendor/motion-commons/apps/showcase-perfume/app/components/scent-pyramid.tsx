"use client";

import { PinnedSection, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { DryFlacon } from "./drawings";

const tiers = [
  {
    index: "01",
    name: "TOP",
    notes: "BERGAMOT / BITTER ORANGE / PINK PEPPER",
    window: "00:00 — 00:12",
    detail: "Cold-pressed peel from Calabria. Sharp, then gone in twelve minutes.",
    mark: 0,
    progress: 0.08,
  },
  {
    index: "02",
    name: "HEART",
    notes: "IRIS / ORRIS BUTTER / CARNATION",
    window: "00:12 — 04:00",
    detail: "Orris rhizomes aged three years. Powdery, cool, the centre of the perfume.",
    mark: 0.36,
    progress: 0.5,
  },
  {
    index: "03",
    name: "BASE",
    notes: "CEDAR / VETIVER / LABDANUM",
    window: "04:00 — 12:00",
    detail: "Virginia cedar, dry vetiver, resin. Holds the line to the last hour.",
    mark: 0.7,
    progress: 0.92,
  },
];

function elapsed(progress: number): string {
  const minutes = 2 + Math.round(progress * 718);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

function phase(progress: number): string {
  if (progress >= 0.3315) return "03 / BASE — DRY DOWN";
  if (progress >= 0.0139) return "02 / HEART — BLOOM";
  return "01 / TOP — OPENING";
}

function FlaconCard({ progress }: { progress: number }) {
  return (
    <div className="pyramid__flacon">
      <DryFlacon progress={progress} />
      <span className="pyramid__flacon-meta" aria-hidden="true">
        <span>FIG. 02 / DRY DOWN</span>
        <span>NOIR / 07 · 50 ML · 22% · BATCH 07</span>
        <span>12 HOURS ON SKIN</span>
      </span>
    </div>
  );
}

function TierBlock({
  tier,
  index,
  active,
  forceOpen = false,
}: {
  tier: (typeof tiers)[number];
  index: number;
  active: number;
  forceOpen?: boolean;
}) {
  const isActive = forceOpen || index === active;
  const detailStyle: CSSProperties | undefined = forceOpen
    ? undefined
    : {
        opacity: isActive ? 1 : 0,
        maxHeight: isActive ? "6rem" : 0,
        overflow: "hidden",
        margin: isActive ? undefined : 0,
        pointerEvents: isActive ? "auto" : "none",
      };

  return (
    <div
      className={isActive ? "tier is-active" : "tier"}
      data-active={isActive ? "true" : "false"}
      aria-hidden={!isActive}
    >
      <span className="tier__index">{tier.index}</span>
      <div className="tier__main">
        <span className="tier__name">{tier.name}</span>
        <span className="tier__notes">{tier.notes}</span>
        <span className="tier__detail" style={detailStyle}>
          {tier.detail}
        </span>
      </div>
      <span className="tier__window" style={{ opacity: isActive ? 1 : 0.35 }}>
        {tier.window}
      </span>
      <span className="tier__bar" aria-hidden="true">
        <span
          style={{
            width: isActive || index < active ? "100%" : "0%",
          }}
        />
      </span>
    </div>
  );
}

/** Mobile (<768px): no pin — each step is flacon card + full note in flow. */
function PyramidFlow() {
  return (
    <div className="pyramid pyramid--flow">
      <div className="pyramid__inner">
        <div className="pyramid__head">
          <span className="eyebrow">NOIR / 07 — SCENT PYRAMID</span>
          <span className="pyramid__phase">01–03 / DRY DOWN</span>
        </div>

        <div className="pyramid__flow-list">
          {tiers.map((tier, index) => (
            <article className="pyramid__flow-step" key={tier.index}>
              <FlaconCard progress={tier.progress} />
              <div className="pyramid__tiers pyramid__tiers--flow">
                <TierBlock tier={tier} index={index} active={index} forceOpen />
              </div>
            </article>
          ))}
        </div>

        <div className="pyramid__foot pyramid__foot--flow">
          <p>
            Twenty-two percent concentrate changes shape for twelve hours on skin.
            Top opens sharp, heart blooms powdery, base holds cedar to the last hour.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Desktop: pinned dry-down with clock 00:02 → 12:00. */
function PyramidPin() {
  return (
    <PinnedSection
      className="pyramid"
      stageClassName="pyramid__stage"
      length="12vh"
      start="top"
      end="bottom"
    >
      {(progress, reduced) => {
        const p = clamp(progress);
        const active = p >= 0.3315 ? 2 : p >= 0.0139 ? 1 : 0;

        return (
          <div className="pyramid__inner">
            <div className="pyramid__head">
              <span className="eyebrow">NOIR / 07 — SCENT PYRAMID</span>
              <span className="pyramid__phase">{phase(p)}</span>
            </div>

            <div className="pyramid__scene">
              <FlaconCard progress={reduced ? 1 : p} />

              <div className="pyramid__tiers" data-active={String(active)}>
                {tiers.map((tier, index) => (
                  <TierBlock
                    key={tier.index}
                    tier={tier}
                    index={index}
                    active={active}
                    forceOpen={reduced}
                  />
                ))}
              </div>
            </div>

            <div className="pyramid__foot">
              <div className="pyramid__timeline" aria-hidden="true">
                <div className="pyramid__clock-row">
                  <span className="pyramid__clock">{elapsed(p)}</span>
                  <span className="pyramid__clock-end">12:00</span>
                </div>
                <div className="pyramid__scale">
                  <span className="pyramid__scale-fill" style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
                  {tiers.map((tier, index) => (
                    <span
                      key={tier.index}
                      className={
                        active === index
                          ? "pyramid__mark is-active"
                          : "pyramid__mark"
                      }
                      data-align={
                        index === 0
                          ? "start"
                          : index === tiers.length - 1
                            ? "end"
                            : "mid"
                      }
                      style={{ left: `${tier.mark * 100}%` }}
                    >
                      {tier.name}
                    </span>
                  ))}
                </div>
              </div>
              <p>
                Scroll to move through the dry-down. Twenty-two percent concentrate changes
                shape for twelve hours on skin.
              </p>
              <span className="pyramid__percent">{Math.round(p * 100)}%</span>
            </div>
            <div className="pyramid__track" aria-hidden="true">
              <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}

/** The dry-down of batch 07 — pinned on desktop, stacked in flow on mobile. */
export function ScentPyramid() {
  return (
    <>
      <div className="pyramid-desktop">
        <PyramidPin />
      </div>
      <div className="pyramid-mobile">
        <PyramidFlow />
      </div>
    </>
  );
}
