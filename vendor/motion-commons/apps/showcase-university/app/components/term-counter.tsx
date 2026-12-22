"use client";

import type { CSSProperties } from "react";
import { ScrollScrub } from "@motion-commons/motion";
import { WeeksStrip } from "./artwork";
import { useHardSwap } from "./hard-swap";

const TERMS = [
  {
    number: "01",
    name: "Foundations",
    weeks: "Weeks 01—12",
    detail:
      "Type, grid, material and method. The set of rules you earn before you break one.",
  },
  {
    number: "02",
    name: "Studio",
    weeks: "Weeks 13—24",
    detail:
      "Live briefs, shared desks and a critique every week. Work made in front of other people.",
  },
  {
    number: "03",
    name: "Thesis",
    weeks: "Weeks 25—36",
    detail:
      "One self-set question carried through research, making and a public defence.",
  },
] as const;

function TermReadout({
  progress,
  index,
}: {
  progress: number;
  index: number;
}) {
  const { shown, visible } = useHardSwap(index);
  const term = TERMS[shown];
  const week = Math.min(36, Math.floor(progress * 36) + 1);
  const weekLabel = String(week).padStart(2, "0");

  const swapStyle: CSSProperties = {
    opacity: visible ? 1 : 0,
    transition: "opacity 180ms ease",
  };

  return (
    <div className="terms__inner">
      <div className="terms__topline">
        <span className="label">02 / Term by term</span>
        <span className="label">Reading the year from left to right</span>
      </div>

      <div className="terms__strip" aria-hidden="true">
        <WeeksStrip className="terms__strip-svg" />
      </div>

      <div className="terms__counter">
        <div className="terms__count-block" style={swapStyle}>
          <span className="terms__count">{term.number}</span>
          <span className="terms__of">/ 03</span>
        </div>
        <div className="terms__readout" style={swapStyle}>
          <span className="label">
            Term {term.number} · {term.weeks}
          </span>
          <h2 className="terms__name">{term.name}</h2>
          <p className="terms__detail">{term.detail}</p>
        </div>
        <div className="terms__week">
          <span className="label">Week</span>
          <span className="terms__week-count">
            {weekLabel}
            <small>/ 36</small>
          </span>
        </div>
      </div>

      <div className="terms__steps">
        {TERMS.map((step, stepIndex) => {
          const fill = Math.max(
            0,
            Math.min(1, progress * TERMS.length - stepIndex),
          );
          const state =
            stepIndex === shown
              ? "is-active"
              : stepIndex < shown
                ? "is-past"
                : "";

          return (
            <article className={`terms__step ${state}`} key={step.number}>
              <div className="terms__step-head">
                <span className="label">{step.number}</span>
                <span className="terms__step-name">{step.name}</span>
              </div>
              <p className="terms__step-weeks">{step.weeks}</p>
              <div className="terms__step-bar" aria-hidden="true">
                <span style={{ width: `${(fill * 100).toFixed(1)}%` }} />
              </div>
            </article>
          );
        })}
      </div>

      <div className="terms__progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} />
      </div>
    </div>
  );
}

export function TermCounter() {
  return (
    <section className="terms" id="terms" aria-label="Term counter">
      <ScrollScrub className="terms__scrub" start="top" end="bottom">
        {(progress) => {
          const cursor = Math.min(
            TERMS.length - 0.0001,
            progress * TERMS.length,
          );
          const index = Math.floor(cursor);
          return <TermReadout progress={progress} index={index} />;
        }}
      </ScrollScrub>
    </section>
  );
}
