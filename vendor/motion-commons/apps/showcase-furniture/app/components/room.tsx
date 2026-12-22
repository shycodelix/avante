"use client";

import type { CSSProperties } from "react";
import { PinnedSection } from "@motion-commons/motion";

const PHASES = [
  { num: "01", label: "Select", note: "One board lot, matched grain" },
  { num: "02", label: "Cut", note: "12 mm tenon, 8° shoulder" },
  { num: "03", label: "Fit", note: "Drawbored, walnut pin" },
] as const;

function arrive(progress: number, from: number, to: number) {
  return Math.min(1, Math.max(0, (progress - from) / (to - from)));
}

/**
 * Three visibly different layers of the same joint:
 * 01 — board alone on the bench (never an empty grid)
 * 02 — tenon cut and marked, post mortise opened
 * 03 — dry-fit with drawbore pin driven
 */
export function WorkedJoint({ progress }: { progress: number }) {
  /* Hard phase swaps so each third of the pin reads as a different drawing. */
  const phase = progress < 0.34 ? 0 : progress < 0.68 ? 1 : 2;
  const board = phase === 0 ? 1 : 0;
  const cut = phase === 1 ? 1 : 0;
  const fit = phase === 2 ? 1 : 0;
  const pin = phase === 2 ? arrive(progress, 0.72, 0.88) : 0;

  return (
    <svg
      className="room-drawing"
      viewBox="0 0 900 560"
      role="img"
      aria-label="Exploded drawing of a mortise and tenon joint being selected, cut and fitted on a workbench"
      style={{ "--p": progress } as CSSProperties}
    >
      <defs>
        <pattern
          id="joint-hatch"
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="9" stroke="var(--ink)" strokeWidth="1.2" />
        </pattern>
        <pattern id="joint-dots" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="2" fill="var(--oak)" opacity="0.55" />
        </pattern>
      </defs>

      {/* Bench only — no dense empty wall grid dominating the first frame */}
      <rect x="40" y="400" width="820" height="8" fill="var(--ink)" />
      <g stroke="var(--ink)" strokeWidth="1.3" fill="none">
        {Array.from({ length: 40 }, (_, i) => (
          <line key={i} x1={40 + i * 21} y1="408" x2={28 + i * 21} y2="424" />
        ))}
      </g>
      <line x1="40" y1="70" x2="860" y2="70" stroke="var(--rule)" strokeWidth="1" />
      <line x1="40" y1="70" x2="40" y2="400" stroke="var(--rule)" strokeWidth="1" />
      <line x1="860" y1="70" x2="860" y2="400" stroke="var(--rule)" strokeWidth="1" />

      {/* Phase 01 — large board fills the bench from the first frame */}
      <g opacity={board}>
        <rect
          x="160"
          y="140"
          width="580"
          height="200"
          fill="url(#joint-hatch)"
          stroke="var(--ink)"
          strokeWidth="2.5"
        />
        {[170, 200, 230, 260, 290, 320].map((y) => (
          <path
            key={y}
            d={`M180 ${y} Q450 ${y - 6} 720 ${y}`}
            fill="none"
            stroke="var(--oak)"
            strokeWidth="1.6"
            opacity="0.85"
          />
        ))}
        <text className="drawing-label" x="160" y="120">
          01 / SELECT — ONE BOARD LOT · MATCHED GRAIN
        </text>
        <text className="drawing-dim" x="450" y="370" textAnchor="middle">
          1200 × 180 × 40 MM
        </text>
      </g>

      {/* Phase 02 — post mortise + cut tenon rail (replaces the blank board) */}
      <g opacity={cut}>
        <rect
          x="150"
          y="110"
          width="170"
          height="280"
          fill="url(#joint-hatch)"
          stroke="var(--ink)"
          strokeWidth="2.5"
        />
        <rect
          x="250"
          y="186"
          width="64"
          height="120"
          fill="var(--paper)"
          stroke="var(--ink)"
          strokeWidth="2.5"
        />
        {[140, 170, 200, 230, 260, 290, 320, 350].map((y) => (
          <line
            key={y}
            x1="160"
            y1={y}
            x2="240"
            y2={y}
            stroke="var(--oak)"
            strokeWidth="1.3"
          />
        ))}
        <text className="drawing-label" x="150" y="96">
          02 / POST — MORTISE OPENED
        </text>

        <rect
          x="460"
          y="210"
          width="280"
          height="92"
          fill="url(#joint-dots)"
          stroke="var(--ink)"
          strokeWidth="2.5"
        />
        <path
          d="M330 230 L460 230 L460 282 L330 282 Z"
          fill="var(--oak-soft)"
          stroke="var(--ink)"
          strokeWidth="2.5"
        />
        <path
          d="M330 230 L346 246 M330 282 L346 266"
          fill="none"
          stroke="var(--walnut)"
          strokeWidth="2.5"
        />
        <line x1="330" y1="200" x2="460" y2="200" stroke="var(--walnut)" strokeWidth="1.5" />
        <line x1="330" y1="194" x2="330" y2="206" stroke="var(--walnut)" strokeWidth="1.5" />
        <line x1="460" y1="194" x2="460" y2="206" stroke="var(--walnut)" strokeWidth="1.5" />
        <text className="drawing-dim" x="395" y="190" textAnchor="middle">
          12 MM TENON · 8°
        </text>
        <text className="drawing-label" x="460" y="196">
          02 / CUT — SHOULDERED RAIL
        </text>
      </g>

      {/* Phase 03 — assembled joint + walnut pin */}
      <g opacity={fit}>
        <rect
          x="220"
          y="120"
          width="160"
          height="260"
          fill="url(#joint-hatch)"
          stroke="var(--ink)"
          strokeWidth="2.5"
        />
        <rect
          x="310"
          y="190"
          width="200"
          height="90"
          fill="url(#joint-dots)"
          stroke="var(--ink)"
          strokeWidth="2.5"
        />
        <rect
          x="310"
          y="190"
          width="70"
          height="90"
          fill="var(--oak-soft)"
          stroke="var(--ink)"
          strokeWidth="2"
        />
        <line
          x1="220"
          y1="235"
          x2="510"
          y2="235"
          stroke="var(--walnut)"
          strokeWidth="1.6"
          strokeDasharray="7 6"
        />
        <text className="drawing-label" x="220" y="104">
          03 / FIT — DRY ASSEMBLY
        </text>
      </g>

      <g
        opacity={pin}
        style={{ transform: `translateX(${(1 - pin) * -28}px)` }}
      >
        <rect
          x="332"
          y="176"
          width="18"
          height="118"
          fill="var(--walnut)"
          stroke="var(--ink)"
          strokeWidth="1.5"
        />
        <circle cx="341" cy="235" r="5" fill="var(--paper)" />
        <line
          x1="360"
          y1="235"
          x2="430"
          y2="235"
          stroke="var(--walnut)"
          strokeWidth="1.4"
          strokeDasharray="4 5"
        />
        <text className="drawing-dim" x="438" y="240">
          6 MM WALNUT PIN
        </text>
      </g>

      <g className="drawing-walnut">
        <text className="drawing-label" x="160" y="460">
          MORTISE / THROUGH · TENON / 12 MM · PIN / WALNUT
        </text>
      </g>
    </svg>
  );
}

export function Room() {
  return (
    <PinnedSection className="room" stageClassName="room__stage" length="200vh">
      {(progress) => {
        const phase = progress < 0.34 ? 0 : progress < 0.68 ? 1 : 2;

        return (
          <div className="room__inner">
            <div className="room__head">
              <p className="eyebrow">02 / The joint, in layers</p>
              <span className="room__count">
                {String(phase + 1).padStart(2, "0")} / 03
              </span>
            </div>

            <div className="room__scene">
              <WorkedJoint progress={progress} />
            </div>

            <div className="room__rail">
              {PHASES.map((item, index) => (
                <div
                  className={`room__phase${index === phase ? " is-active" : ""}`}
                  key={item.num}
                  aria-current={index === phase ? "step" : undefined}
                >
                  <span className="room__phase-num">{item.num}</span>
                  <span className="room__phase-label">{item.label}</span>
                  <span className="room__phase-note">{item.note}</span>
                </div>
              ))}
            </div>

            <div className="room__foot">
              <span>Mortise &amp; tenon — 12 mm — 8° shoulder</span>
              <div className="room__progress">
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
