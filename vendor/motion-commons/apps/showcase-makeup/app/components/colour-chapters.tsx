"use client";

import { PinnedSection, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { BrushPanArt, FinishArt, PansArt } from "./illustrations";

const chapters = [
  {
    id: "01",
    name: "BASE",
    title: "A surface that behaves.",
    copy:
      "Six formulas, each with one job. The first layer grips, evens or softens; it never tries to do the pigment's work for it.",
    spec: "FORMULA / 01 — 06",
  },
  {
    id: "02",
    name: "COLOUR",
    title: "Build in thin layers.",
    copy:
      "Twenty-four pans arranged by depth. Tap, do not drag. Two passes of a mid shade read truer than one heavy pass of a dark one.",
    spec: "SHADE / 01 — 24",
  },
  {
    id: "03",
    name: "FINISH",
    title: "Choose how light lands.",
    copy:
      "Matte takes the shine out and holds flat. Satin keeps a low, even reflection. Both are built into the pan, not sprayed on after.",
    spec: "FINISH / MATTE + SATIN",
  },
] as const;

/** Pinned three-chapter walk through the application system. */
export function ColourChapters() {
  return (
    <PinnedSection
      length="130vh"
      className="method__pin"
      stageClassName="method__stage"
    >
      {(progress) => {
        const p = clamp(progress);
        const scaled = p * chapters.length;
        const active = Math.min(chapters.length - 1, Math.floor(scaled));
        const chapter = chapters[active];
        const localProg = scaled - active;
        /* Outgoing copy reaches 0 before the next fades in. */
        const copyOpacity =
          localProg < 0.1 ? localProg / 0.1 : localProg > 0.9 && active < chapters.length - 1 ? (1 - localProg) / 0.1 : 1;

        const local = (index: number) => clamp(scaled - index);

        return (
          <div className="method__inner" style={{ "--p": p } as CSSProperties}>
            <div className="method__head">
              <span className="eyebrow">PIGMENT — APPLICATION SEQUENCE</span>
              <span className="method__counter">{String(Math.round(p * 100)).padStart(3, "0")} / 100</span>
            </div>

            <div className="method__body">
              <div className="method__text">
                <ol className="method__list">
                  {chapters.map((item, index) => (
                    <li
                      className={index === active ? "is-active" : undefined}
                      key={item.id}
                    >
                      <span className="method__num">{item.id}</span>
                      <span>{item.name}</span>
                    </li>
                  ))}
                </ol>

                <div className="method__copy" key={chapter.id} style={{ opacity: copyOpacity }}>
                  <span className="method__spec">{chapter.spec}</span>
                  <h3>{chapter.title}</h3>
                  <p>{chapter.copy}</p>
                </div>
              </div>

              <div className="method__scene">
                <div
                  className={active === 0 ? "method__art is-active" : "method__art"}
                  aria-hidden={active !== 0}
                >
                  <BrushPanArt progress={local(0)} />
                </div>
                <div
                  className={active === 1 ? "method__art is-active" : "method__art"}
                  aria-hidden={active !== 1}
                >
                  <PansArt progress={local(1)} />
                </div>
                <div
                  className={active === 2 ? "method__art is-active" : "method__art"}
                  aria-hidden={active !== 2}
                >
                  <FinishArt progress={local(2)} />
                </div>
              </div>
            </div>

            <div className="method__foot">
              <span>PRIME → BUILD → SET</span>
              <span className="method__segments">
                {chapters.map((item, index) => (
                  <i className={index <= active ? "is-on" : undefined} key={item.id} />
                ))}
              </span>
              <span>{chapter.name}</span>
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
