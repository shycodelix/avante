"use client";

import { PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { Flower, Stem } from "./flower";

type Tone = "paper" | "ink" | "accent" | "outline";

const stems: Array<{
  name: string;
  grower: string;
  tone: Tone;
  petals: number;
  left: string;
  height: string;
  bottom: string;
  base: number;
  size: string;
}> = [
  {
    name: "RANUNCULUS",
    grower: "Warm Hollow Farm",
    tone: "accent",
    petals: 7,
    left: "8%",
    height: "56%",
    bottom: "16%",
    base: -18,
    size: "clamp(64px, 8vw, 120px)",
  },
  {
    name: "HELLEBORE",
    grower: "Cedar Row Gardens",
    tone: "paper",
    petals: 5,
    left: "24%",
    height: "74%",
    bottom: "11%",
    base: -8,
    size: "clamp(58px, 7.5vw, 110px)",
  },
  {
    name: "TULIP",
    grower: "North Field",
    tone: "ink",
    petals: 6,
    left: "42%",
    height: "88%",
    bottom: "7%",
    base: 2,
    size: "clamp(62px, 8vw, 116px)",
  },
  {
    name: "ASTER",
    grower: "Little Acre",
    tone: "outline",
    petals: 8,
    left: "60%",
    height: "70%",
    bottom: "12%",
    base: 10,
    size: "clamp(56px, 7vw, 104px)",
  },
  {
    name: "SEED EUCALYPTUS",
    grower: "Riverbank Plot",
    tone: "paper",
    petals: 4,
    left: "76%",
    height: "52%",
    bottom: "18%",
    base: 20,
    size: "clamp(52px, 6.5vw, 96px)",
  },
];

function between(progress: number, start: number, end: number) {
  return Math.min(1, Math.max(0, (progress - start) / (end - start)));
}

function easeOut(value: number) {
  return 1 - Math.pow(1 - value, 3);
}

export function BuildChapter() {
  return (
    <section className="build" id="build" aria-labelledby="build-heading">
      <PinnedSection
        className="build__pin"
        stageClassName="build__stage"
        length="110vh"
      >
        {(progress) => {
          /* First three stems sit in the vase on entry; last two arrive on scroll. */
          const seedCount = 3;
          const placed = Math.max(
            seedCount,
            stems.filter((_, index) => progress > 0.05 + index * 0.14).length,
          );

          return (
            <div className="build__grid">
              <div className="build__top">
                <span className="eyebrow">02 / The build</span>
                <span className="build__counter">
                  STEMS PLACED {String(placed).padStart(2, "0")} / 05
                </span>
              </div>

              <div className="build__copy">
                <h2 id="build-heading" className="build__heading">
                  Five stems.<br />
                  <em>Nothing spare.</em>
                </h2>
                <p className="build__body">
                  The first stem sets the line. The next four answer it. We cut at 05:30,
                  build on the worktable by 07:00, and keep the remaining ten arrangements
                  for walk-ins until they are gone.
                </p>
                <ol className="build__ledger">
                  {stems.map((stem, index) => {
                    const active = index < seedCount || progress > 0.05 + index * 0.14;
                    return (
                      <li className={active ? "is-active" : undefined} key={stem.name}>
                        <span>{String(index + 1).padStart(2, "0")}</span>
                        <span>{stem.name}</span>
                        <span>{stem.grower}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div className="build__work" aria-hidden="true">
                <span className="build__work-rule build__work-rule--v" />
                <span className="build__work-rule build__work-rule--h" />
                {stems.map((stem, index) => {
                  const seeded = index < seedCount;
                  const lift = seeded
                    ? 1
                    : easeOut(between(progress, 0.12 + (index - seedCount) * 0.22, 0.42 + (index - seedCount) * 0.22));
                  const style = {
                    "--left": stem.left,
                    "--height": stem.height,
                    "--bottom": stem.bottom,
                    "--size": stem.size,
                    "--lift": lift,
                    "--turn": `${stem.base}deg`,
                    opacity: lift,
                    transform: `rotate(${stem.base + (1 - lift) * -14}deg) translateY(${(1 - lift) * 90}px)`,
                  } as CSSProperties;

                  return (
                    <div className="build__stem" key={stem.name} style={style}>
                      <Stem bend={(index - 2) * 5} />
                      <Flower tone={stem.tone} petals={stem.petals} />
                    </div>
                  );
                })}
                <div className="build__wrap" />
                <span className="build__progress">
                  <span style={{ transform: `scaleX(${Math.max(0.45, progress)})`, transformOrigin: "left" }} />
                </span>
              </div>

              <div className="build__foot">
                <span>CUT 05:30 · BUILT BY 07:00 · OUT FOR DELIVERY BY 09:00</span>
                <span aria-hidden="true">← SCROLL TO ASSEMBLE</span>
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
