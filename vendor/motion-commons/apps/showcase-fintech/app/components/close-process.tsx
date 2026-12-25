"use client";

import { PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const steps = [
  {
    number: "01",
    name: "Capture",
    line: "Bank feeds, invoices, receipts, and card slips land in one inbox. Nothing is keyed twice, nothing arrives by email.",
    note: "140 currencies, dated at the daily close.",
  },
  {
    number: "02",
    name: "Categorise",
    line: "Rules take the first pass. You confirm only the exceptions. Every suggestion keeps its source attached to the line.",
    note: "412 lines, 9 exceptions, one reviewer.",
  },
  {
    number: "03",
    name: "Close",
    line: "Lock the period, publish the figures, and hand the export to your accountant without a single follow-up question.",
    note: "Signed off on working day three.",
  },
];

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

/* Outgoing title reaches 0 before the next rises — never a duplicate pair. */
const FADE_IN = 0.12;
const HOLD_END = 0.88;
const FADE_OUT = 0.12;

function textOpacity(progress: number, index: number, count: number) {
  const u = progress * count;
  const t = u - index;
  if (t < 0 || t > 1) return 0;
  const fadeIn = index === 0 ? 0 : FADE_IN;
  if (t < fadeIn) return t / fadeIn;
  if (index === count - 1) return 1;
  if (t <= HOLD_END) return 1;
  if (t >= 1) return 0;
  return 1 - (t - HOLD_END) / FADE_OUT;
}

export function CloseProcess() {
  return (
    <PinnedSection
      className="close"
      stageClassName="close__stage"
      length="185vh"
      start="top"
      end="bottom"
    >
      {(progress) => {
        const p = clamp01(progress);
        const active = Math.min(steps.length - 1, Math.floor(p * steps.length));

        return (
          <div className="close__inner">
            <div className="close__head">
              <span className="eyebrow">02 / The method</span>
              <span className="close__count">{String(active + 1).padStart(2, "0")} / 03</span>
            </div>

            <div className="close__title-stack" aria-live="polite">
              {steps.map((step, index) => {
                const opacity = textOpacity(p, index, steps.length);
                return (
                  <h2
                    className="close__title"
                    key={step.number}
                    style={{
                      opacity,
                      pointerEvents: opacity > 0 ? "auto" : "none",
                    }}
                    aria-hidden={opacity === 0}
                  >
                    {step.name}.
                  </h2>
                );
              })}
            </div>

            <div className="close__grid">
              {steps.map((step, index) => {
                const local = clamp01((p - index / 3) * 3);
                const state =
                  index === active ? "is-active" : index < active ? "is-done" : "";

                return (
                  <article
                    className={`close__step ${state}`}
                    key={step.number}
                    style={{ "--hf-step": local } as CSSProperties}
                  >
                    <span className="close__number">{step.number}</span>
                    <h3>{step.name}</h3>
                    <p>{step.line}</p>
                    <span className="close__note">{step.note}</span>
                  </article>
                );
              })}
            </div>

            <div className="close__track" aria-hidden="true">
              <span style={{ transform: `scaleX(${clamp01(p)})` }} />
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
