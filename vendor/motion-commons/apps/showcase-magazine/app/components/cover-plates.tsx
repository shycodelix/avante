"use client";

import { ImageReveal } from "@motion-commons/motion";
import { CoverArt, type CoverKind } from "./drawings";

const covers = [
  {
    issue: "21",
    season: "SPRING 2026",
    title: ["THE", "GROUND", "FLOOR"] as [string, string, string],
    deck: "THRESHOLDS",
    note: "180 pages / 14 projects / editorial essay",
    kind: "plan" as CoverKind,
    direction: "up" as const,
  },
  {
    issue: "20",
    season: "WINTER 2025",
    title: ["LOAD", "BEARING", "WORK"] as [string, string, string],
    deck: "STRUCTURES",
    note: "180 pages / field notes from Porto and Osaka",
    kind: "frame" as CoverKind,
    direction: "left" as const,
  },
  {
    issue: "19",
    season: "AUTUMN 2025",
    title: ["AFTER", "USE", "AGAIN"] as [string, string, string],
    deck: "REUSE",
    note: "180 pages / 9 buildings / 4 correspondents",
    kind: "reuse" as CoverKind,
    direction: "up" as const,
  },
];

/** Covers typeset and ruled in-house — each sheet carries an original drawing. */
export function CoverPlates() {
  return (
    <div className="covers__grid">
      {covers.map((cover, index) => (
        <article className="cover" key={cover.issue}>
          <div className="cover__head">
            <span>SECTION / {cover.issue}</span>
            <span>{cover.season}</span>
          </div>

          <ImageReveal
            className="cover__window"
            direction={cover.direction}
            duration={950}
            delay={index * 100}
          >
            <CoverArt
              issue={cover.issue}
              kind={cover.kind}
              title={cover.title}
              deck={cover.deck}
            />
          </ImageReveal>

          <p className="cover__note">{cover.note}</p>
        </article>
      ))}
    </div>
  );
}
