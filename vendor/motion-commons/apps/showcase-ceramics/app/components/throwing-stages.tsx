"use client";

import { PinnedSection, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const stages = [
  {
    index: "01",
    name: "CENTRE",
    speed: "140 RPM",
    detail:
      "A weighed lump is coned down, opened at the middle and kept true against the wheel head. If it is off-centre here, nothing after this holds.",
  },
  {
    index: "02",
    name: "PULL",
    speed: "110 RPM",
    detail:
      "Four slow pulls raise the wall. The clay between thumb and finger thins to a few millimetres while the belly opens out and the lip is kept level.",
  },
  {
    index: "03",
    name: "TRIM",
    speed: "90 RPM",
    detail:
      "At leather-hard the piece goes back on the wheel upside down. The foot is cut, the base is flattened, and the number is pressed while it is still soft.",
  },
];

/** Exclusive stage: outgoing copy fully hidden before the next appears. */
function stageVisibility(scaled: number, index: number, reduced = false) {
  const active = Math.min(2, Math.floor(Math.min(scaled, 2.999)));
  if (index !== active && !reduced) {
    return { opacity: 0, visibility: "hidden" as const, local: 0 };
  }
  const local = clamp(scaled - active);
  return {
    opacity: 1,
    visibility: "visible" as const,
    local,
  };
}

/** Thrown vessel as fine line profile — rim, wall, foot, dimension ticks (matches plates). */
function ThrownVessel({
  opening,
  belly,
  foot,
  heightLabel,
}: {
  opening: number;
  belly: number;
  foot: number;
  heightLabel: number;
}) {
  const cx = 140;
  const top = 36;
  const bottom = 268;
  const openR = opening / 2;
  const bellyR = belly / 2;
  const footR = foot / 2;
  const midY = top + (bottom - top) * 0.42;
  const lowerY = top + (bottom - top) * 0.78;

  const left = `
    M ${cx - openR} ${top}
    C ${cx - openR - 4} ${top + 18}, ${cx - bellyR} ${midY - 20}, ${cx - bellyR} ${midY}
    C ${cx - bellyR} ${midY + 36}, ${cx - footR - 6} ${lowerY}, ${cx - footR} ${bottom - 14}
    L ${cx - footR + 4} ${bottom}
  `;
  const right = `
    M ${cx + openR} ${top}
    C ${cx + openR + 4} ${top + 18}, ${cx + bellyR} ${midY - 20}, ${cx + bellyR} ${midY}
    C ${cx + bellyR} ${midY + 36}, ${cx + footR + 6} ${lowerY}, ${cx + footR} ${bottom - 14}
    L ${cx + footR - 4} ${bottom}
  `;

  return (
    <svg
      className="vessel-draw"
      viewBox="0 0 280 300"
      role="img"
      aria-label="Thrown vessel profile with rim, wall, foot and dimension ticks"
    >
      {/* Centre axis */}
      <line className="vessel-draw__axis" x1={cx} y1="20" x2={cx} y2="280" />

      {/* Outer wall — left + right profiles */}
      <path className="vessel-draw__profile" d={left} />
      <path className="vessel-draw__profile" d={right} />

      {/* Rim ellipse */}
      <ellipse
        className="vessel-draw__rim"
        cx={cx}
        cy={top}
        rx={openR}
        ry={Math.max(5, openR * 0.12)}
      />
      <ellipse
        className="vessel-draw__rim vessel-draw__rim--inner"
        cx={cx}
        cy={top + 3}
        rx={Math.max(8, openR - 10)}
        ry={Math.max(3, openR * 0.08)}
      />

      {/* Inner wall hint */}
      <path
        className="vessel-draw__inner"
        d={`
          M ${cx - openR + 10} ${top + 8}
          C ${cx - openR + 6} ${top + 28}, ${cx - bellyR + 12} ${midY}, ${cx - bellyR + 14} ${midY + 10}
          M ${cx + openR - 10} ${top + 8}
          C ${cx + openR - 6} ${top + 28}, ${cx + bellyR - 12} ${midY}, ${cx + bellyR - 14} ${midY + 10}
        `}
      />

      {/* Foot ring */}
      <ellipse
        className="vessel-draw__foot"
        cx={cx}
        cy={bottom}
        rx={footR}
        ry={6}
      />
      <line
        className="vessel-draw__foot"
        x1={cx - footR + 6}
        y1={bottom - 14}
        x2={cx + footR - 6}
        y2={bottom - 14}
      />

      {/* Height dimension */}
      <line className="vessel-draw__dim" x1="232" y1={top} x2="232" y2={bottom} />
      <line className="vessel-draw__dim" x1="226" y1={top} x2="238" y2={top} />
      <line className="vessel-draw__dim" x1="226" y1={bottom} x2="238" y2={bottom} />
      <text className="vessel-draw__label" x="246" y={(top + bottom) / 2} transform={`rotate(90 246 ${(top + bottom) / 2})`}>
        H {heightLabel}
      </text>

      {/* Opening width tick */}
      <line className="vessel-draw__dim" x1={cx - openR} y1="18" x2={cx + openR} y2="18" />
      <line className="vessel-draw__dim" x1={cx - openR} y1="14" x2={cx - openR} y2="22" />
      <line className="vessel-draw__dim" x1={cx + openR} y1="14" x2={cx + openR} y2="22" />
      <text className="vessel-draw__label" x={cx} y="12" textAnchor="middle">
        Ø {opening}
      </text>

      {/* Belly tick */}
      <line className="vessel-draw__dim" x1={cx + bellyR + 4} y1={midY} x2={cx + bellyR + 18} y2={midY} />
      <text className="vessel-draw__label" x={cx + bellyR + 22} y={midY + 3}>
        Ø {belly}
      </text>

      <text className="vessel-draw__stamp" x="16" y="28">
        THROW · PROFILE
      </text>
    </svg>
  );
}

/** The wheel stays put while scroll centres, pulls and trims one vessel. */
export function ThrowingStages() {
  return (
    <PinnedSection
      className="throwing"
      stageClassName="throwing__stage"
      length="45vh"
      start="top"
      end="bottom"
    >
      {(progress, reduced) => {
        const p = clamp(progress);
        const scaled = p * 3;
        const active = Math.min(2, Math.floor(Math.min(scaled, 2.999)));
        const pull = clamp(p / 0.62);
        const trim = clamp((p - 0.62) / 0.38);

        /* Whole vessel on screen from pin entry — never cropped at stage start. */
        const heightLabel = Math.round(180 + pull * 40 - trim * 12);
        const opening = Math.round(72 + pull * 36 + trim * 8);
        const belly = Math.round(110 + pull * 42 - trim * 14);
        const foot = Math.round(78 + pull * 8 - trim * 10);

        const trackStyle = { transform: `scaleX(${p})`, transformOrigin: "left" } as CSSProperties;

        return (
          <div className="throwing__inner">
            <div className="throwing__head">
              <span className="eyebrow">CLAY / 09 — THROWING</span>
              <span>
                STAGE 0{active + 1} / 03 — {stages[active].name}
              </span>
            </div>

            <div className="throwing__scene">
              <div className="wheel" aria-hidden="true">
                <span className="wheel__axis" />
                <span className="wheel__head" />
                <span className="wheel__scale">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <div className="vessel-stage">
                  <ThrownVessel
                    opening={opening}
                    belly={belly}
                    foot={foot}
                    heightLabel={heightLabel}
                  />
                </div>
              </div>

              <div className="throwing__list">
                {stages.map((stage, index) => {
                  const { opacity, visibility, local } = stageVisibility(scaled, index, reduced);
                  const barStyle = { width: `${local * 100}%` } as CSSProperties;
                  const rowStyle = { opacity, visibility } as CSSProperties;

                  return (
                    <div
                      className={index === active ? "stage is-active" : "stage"}
                      style={rowStyle}
                      aria-hidden={visibility === "hidden"}
                      key={stage.index}
                    >
                      <span className="stage__index">{stage.index}</span>
                      <div className="stage__main">
                        <span className="stage__name">{stage.name}</span>
                        <span className="stage__speed">{stage.speed}</span>
                        <span className="stage__detail">{stage.detail}</span>
                      </div>
                      <span className="stage__bar" aria-hidden="true">
                        <span style={barStyle} />
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="throwing__foot">
              <span>STONEWARE / FIRED TO 1240°C</span>
              <span>{Math.round(p * 100)}%</span>
            </div>
            <div className="throwing__track" aria-hidden="true">
              <span style={trackStyle} />
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
