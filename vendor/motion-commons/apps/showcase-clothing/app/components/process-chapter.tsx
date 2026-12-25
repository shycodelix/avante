"use client";

import type { CSSProperties } from "react";
import { PinnedSection } from "@motion-commons/motion";

const steps = [
  {
    name: "CUT",
    note: "Patterns graded in-house. Cloth laid flat, one direction, one marker per run.",
    spec: "Marker / one per run",
  },
  {
    name: "SEW",
    note: "Two machinists, one garment each. Flat-felled seams, no overlock shortcuts.",
    spec: "Seam / 8 mm flat-fell",
  },
  {
    name: "FINISH",
    note: "Washed, pressed, measured. Each piece gets a numbered label and a final mend.",
    spec: "Label / hand numbered",
  },
];

function CutFigure() {
  return (
    <svg className="process__svg" viewBox="0 0 320 320" fill="none" aria-hidden="true">
      <rect width="320" height="320" fill="#efece1" />
      {/* cloth roll edge */}
      <path d="M24 40h272v240H24z" stroke="#0c0c0a" strokeWidth="1.5" />
      <path d="M24 40h272" stroke="#d9ff21" strokeWidth="6" />

      {/* Seam-allowance envelopes (outer) then cut lines (inner) */}
      <path
        d="M42 66h98l12 24v84l-20 28H48l-18-28V90l12-24Z"
        fill="none"
        stroke="#0c0c0a"
        strokeWidth="1"
        opacity="0.35"
      />
      <path d="M48 72h90l8 20v80l-16 24H56l-16-24V92l8-20Z" fill="#0c0c0a" />
      <path
        d="M48 72h90l8 20v80l-16 24H56l-16-24V92l8-20Z"
        stroke="#d9ff21"
        strokeWidth="1.5"
        strokeDasharray="4 3"
        fill="none"
      />

      <path d="M152 74h82v122H152z" fill="none" stroke="#0c0c0a" strokeWidth="1" opacity="0.35" />
      <path d="M158 80h70v110H158z" fill="#0c0c0a" />
      <path d="M158 80h70v110H158z" stroke="#d9ff21" strokeWidth="1.2" strokeDasharray="3 3" fill="none" />

      <path d="M242 82l48 78-22 10-40-68 14-20Z" fill="none" stroke="#0c0c0a" strokeWidth="1" opacity="0.35" />
      <path d="M248 88l40 70-18 8-34-60 12-18Z" fill="#0c0c0a" />

      <path d="M42 204h112v60H42z" fill="none" stroke="#0c0c0a" strokeWidth="1" opacity="0.35" />
      <path d="M48 210h100v48H48z" fill="#0c0c0a" />
      <path d="M162 204h102v60H162z" fill="none" stroke="#0c0c0a" strokeWidth="1" opacity="0.35" />
      <path d="M168 210h90v48h-90z" fill="#0c0c0a" />

      {/* Grain arrows — double-headed, parallel to warp */}
      <g stroke="#d9ff21" strokeWidth="1.6">
        <path d="M93 96v88" />
        <path d="M93 96l-5 8M93 96l5 8M93 184l-5-8M93 184l5-8" fill="none" />
        <path d="M193 96v78" />
        <path d="M193 96l-5 8M193 96l5 8M193 174l-5-8M193 174l5-8" fill="none" />
      </g>
      <text x="98" y="142" fill="#d9ff21" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.14em" }}>
        GRAIN
      </text>

      {/* Notches + seam allowance callout */}
      <path d="M48 110h-10M138 110h10M158 120h-8M228 120h8" stroke="#d9ff21" strokeWidth="2" />
      <path d="M42 150h-14" stroke="#0c0c0a" strokeWidth="1.2" />
      <text x="8" y="154" fill="#0c0c0a" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em" }}>
        10 MM
      </text>
      <text x="48" y="300" fill="#0c0c0a" style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "0.16em" }}>
        SA · GRAIN · NESTED
      </text>
    </svg>
  );
}

function SewFigure() {
  return (
    <svg className="process__svg" viewBox="0 0 320 320" fill="none" aria-hidden="true">
      <rect width="320" height="320" fill="#efece1" />
      {/* cloth panels under the needle — same visual weight as CUT / FINISH */}
      <path d="M36 48h248v224H36z" stroke="#0c0c0a" strokeWidth="1.5" />
      <path d="M36 48h248" stroke="#d9ff21" strokeWidth="6" />
      <path d="M56 72h100v176H56z" fill="#0c0c0a" />
      <path d="M164 72h100v176H164z" fill="#0c0c0a" opacity="0.85" />
      {/* flat-fell overlap */}
      <path d="M148 72v176" stroke="#efece1" strokeWidth="10" />
      <path d="M152 72v176" stroke="#d9ff21" strokeWidth="3" />
      <path d="M160 72v176" stroke="#efece1" strokeWidth="2" strokeDasharray="5 4" />
      {/* two-needle stitch rows */}
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <circle cx="148" cy={88 + i * 18} r="2.2" fill="#d9ff21" />
          <circle cx="164" cy={88 + i * 18} r="2.2" fill="#d9ff21" />
        </g>
      ))}
      {/* callout */}
      <circle cx="156" cy="120" r="22" stroke="#efece1" strokeWidth="1.4" />
      <path d="M178 120h36" stroke="#efece1" strokeWidth="1.2" />
      <text x="218" y="124" fill="#efece1" style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "0.1em" }}>
        8 MM
      </text>
      <path d="M56 268h208" stroke="#d9ff21" strokeWidth="2" />
      <text x="48" y="300" fill="#0c0c0a" style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "0.16em" }}>
        FLAT-FELL · TWO NEEDLES
      </text>
    </svg>
  );
}

function FinishFigure() {
  return (
    <svg className="process__svg" viewBox="0 0 320 320" fill="none" aria-hidden="true">
      <rect width="320" height="320" fill="#efece1" />
      {/* pressed garment silhouette with label */}
      <path
        d="M110 48h100l20 28v160l-24 36H114l-24-36V76l20-28Z"
        fill="#0c0c0a"
      />
      <path d="M130 76h60M140 200h40" stroke="#efece1" strokeWidth="1" opacity="0.5" />
      {/* numbered label */}
      <rect x="132" y="118" width="56" height="28" fill="#d9ff21" />
      <text x="140" y="136" fill="#0c0c0a" style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "0.08em" }}>
        No. 24
      </text>
      {/* measure lines */}
      <path d="M70 48v224M70 48h16M70 272h16" stroke="#0c0c0a" strokeWidth="1.2" />
      <path d="M70 48l6 4v-8l-6 4zM70 272l6-4v8l-6-4z" fill="#0c0c0a" />
      <text
        x="40"
        y="168"
        fill="#0c0c0a"
        transform="rotate(-90 40 168)"
        style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.14em" }}
      >
        CHEST 54 · LENGTH 72
      </text>
      <text x="60" y="300" fill="#0c0c0a" style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "0.16em" }}>
        WASH · PRESS · NUMBER
      </text>
    </svg>
  );
}

const figures = [CutFigure, SewFigure, FinishFigure];

export function ProcessChapter() {
  return (
    <section id="process" className="process">
      <PinnedSection length="135vh" stageClassName="process__stage">
        {(progress) => {
          const count = steps.length;
          const scaled = progress * count;
          const step = Math.min(count - 1, Math.floor(scaled));
          const active = steps[step];
          const Figure = figures[step];
          const t = scaled - step;
          // Exclusive hold: outgoing fully gone before next enters.
          const hold =
            step === 0 && t < 0.1
              ? 1
              : t < 0.12
                ? t / 0.12
                : step === count - 1 || t <= 0.88
                  ? 1
                  : 1 - (t - 0.88) / 0.12;
          const textStyle = {
            opacity: Math.max(hold, 0.92),
            visibility: hold > 0.02 ? "visible" : "hidden",
            transform: `translate3d(0, ${(1 - hold) * 16}px, 0)`,
          } as CSSProperties;

          return (
            <>
              <div className="process__head">
                <span>From roll to garment</span>
                <span>
                  {String(step + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}
                </span>
              </div>

              <div className="process__body">
                <div className="process__text" style={textStyle} key={active.name}>
                  <span className="process__kicker">Run 05 — station {step + 1}</span>
                  <h2 className="process__word">{active.name}</h2>
                  <p className="process__note">{active.note}</p>
                  <span className="process__spec">{active.spec}</span>
                </div>

                <div
                  className="process__figure"
                  data-step={step}
                  style={{ "--turn": `${(progress - 0.5) * 8}deg`, opacity: 0.55 + hold * 0.45 } as CSSProperties}
                  aria-hidden="true"
                >
                  <Figure />
                </div>
              </div>

              <div className="process__foot">
                <div className="process__ticks">
                  {steps.map((item, index) => (
                    <span
                      key={item.name}
                      className="process__tick"
                      data-active={index === step}
                    >
                      {String(index + 1).padStart(2, "0")} {item.name}
                    </span>
                  ))}
                </div>
                <div className="process__rail">
                  <div
                    className="process__rail-fill"
                    style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }}
                  />
                </div>
                <span className="process__pct">
                  {String(Math.round(progress * 100)).padStart(3, "0")}%
                </span>
              </div>
            </>
          );
        }}
      </PinnedSection>
    </section>
  );
}
