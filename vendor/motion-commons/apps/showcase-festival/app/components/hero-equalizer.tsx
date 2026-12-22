"use client";

import { ScrollScrub } from "@motion-commons/motion";
import type { CSSProperties } from "react";

/**
 * Set-time grid for the three stages — not a generic equaliser.
 * Rows = Main / Concrete / Pier. Columns = hours from 18:00 to 04:00.
 * A playhead advances with scroll.
 */

const HOURS = ["18", "19", "20", "21", "22", "23", "00", "01", "02", "03", "04"] as const;

type Block = {
  start: number; // index into HOURS
  span: number; // columns
  label: string;
  tone: "vermilion" | "cobalt" | "paper";
};

const STAGES: { name: string; blocks: Block[] }[] = [
  {
    name: "MAIN",
    blocks: [
      { start: 5, span: 2, label: "AURAL STATE", tone: "vermilion" },
      { start: 8, span: 2, label: "LOW ORBIT", tone: "cobalt" },
    ],
  },
  {
    name: "CONCRETE",
    blocks: [
      { start: 2, span: 1, label: "KANT", tone: "paper" },
      { start: 3, span: 2, label: "DRIFT INDEX", tone: "vermilion" },
    ],
  },
  {
    name: "PIER",
    blocks: [
      { start: 0, span: 1, label: "GATES", tone: "paper" },
      { start: 1, span: 1, label: "SLOW SIGNAL", tone: "cobalt" },
    ],
  },
];

export function HeroEqualizer() {
  return (
    <ScrollScrub className="equalizer" start="enter" end="exit">
      {(progress) => {
        const hourIndex = Math.min(HOURS.length - 1, Math.floor(progress * (HOURS.length - 1)));

        return (
          <>
            <div className="equalizer__head">
              <span className="eyebrow">Set times / three stages</span>
              <span className="eyebrow">
                Playhead · {HOURS[hourIndex]}:00
              </span>
            </div>

            <div
              className="equalizer__grid"
              role="img"
              aria-label="Running order grid for Main, Concrete and Pier stages from 18:00 to 04:00"
            >
              <div className="equalizer__hours" aria-hidden="true">
                <span className="equalizer__hours-spacer" />
                {HOURS.map((hour) => (
                  <span key={hour}>{hour}</span>
                ))}
              </div>

              {STAGES.map((stage) => (
                <div className="equalizer__row" key={stage.name}>
                  <span className="equalizer__stage">{stage.name}</span>
                  <div className="equalizer__track">
                    {Array.from({ length: HOURS.length }, (_, i) => (
                      <span className="equalizer__slot" key={i} />
                    ))}
                    {stage.blocks.map((block) => (
                      <span
                        key={block.label}
                        className={`equalizer__block equalizer__block--${block.tone}`}
                        style={{
                          gridColumn: `${block.start + 1} / span ${block.span}`,
                        }}
                      >
                        {block.label}
                      </span>
                    ))}
                    <span
                      className="equalizer__playhead hf-cursor-x"
                      style={{ "--hf-cursor": progress } as CSSProperties}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="equalizer__axis" aria-hidden="true">
              <span>18:00 gates</span>
              <span>23:40 headline</span>
              <span>04:00 curfew</span>
            </div>
          </>
        );
      }}
    </ScrollScrub>
  );
}
