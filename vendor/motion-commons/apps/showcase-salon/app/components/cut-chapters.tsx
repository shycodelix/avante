"use client";

import { PinnedSection, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { FinishArt, FringeArt, LayersArt } from "./cut-art";

const chapters = [
  {
    id: "01",
    name: "FRINGE",
    title: "Dry first. Then cut.",
    copy:
      "We look at the hair where it actually falls. The fringe is set with the head upright and cut dry, because wet hair lies about its length.",
    spec: "01 / DRY SECTION",
  },
  {
    id: "02",
    name: "LAYERS",
    title: "Take the weight out.",
    copy:
      "Length is a separate decision. We remove bulk inside the shape so the ends keep their line and the head keeps its volume after six weeks.",
    spec: "02 / INTERNAL WEIGHT",
  },
  {
    id: "03",
    name: "FINISH",
    title: "Check it from three sides.",
    copy:
      "Front, profile, back. The mirror check happens before the wash and again at the end. Nothing is disguised with product or a camera angle.",
    spec: "03 / MIRROR CHECK",
  },
] as const;

const scenes = [FringeArt, LayersArt, FinishArt];

/** Pinned walk through the three decisions of a forty-five minute cut. */
export function CutChapters() {
  return (
    <PinnedSection
      length="130vh"
      className="cut__pin"
      stageClassName="cut__stage"
    >
      {(progress) => {
        const p = clamp(progress);
        const scaled = p * chapters.length;
        const active = Math.min(chapters.length - 1, Math.floor(scaled));
        const chapter = chapters[active];
        const local = (index: number) => clamp(scaled - index);

        return (
          <div className="cut__inner" style={{ "--p": p } as CSSProperties}>
            <div className="cut__head">
              <span className="eyebrow">CUT / 11 — RUNNING ORDER</span>
              <span className="cut__counter">{String(Math.round(p * 100)).padStart(3, "0")} / 100</span>
            </div>

            <div className="cut__body">
              <div className="cut__text">
                <ol className="cut__list">
                  {chapters.map((item, index) => (
                    <li className={index === active ? "is-active" : undefined} key={item.id}>
                      <span className="cut__num">{item.id}</span>
                      <span>{item.name}</span>
                    </li>
                  ))}
                </ol>

                <div className="cut__copy" key={chapter.id}>
                  <span className="cut__spec">{chapter.spec}</span>
                  <h3>{chapter.title}</h3>
                  <p>{chapter.copy}</p>
                </div>
              </div>

              <div className="cut__scene" aria-hidden="true">
                {chapters.map((item, index) => {
                  const Scene = scenes[index];
                  // Hard swap: the outgoing drawing is fully hidden before the next is shown.
                  const visible = index === active;
                  return (
                    <div
                      className="cut__art"
                      key={item.id}
                      style={{ opacity: visible ? 1 : 0, pointerEvents: "none" }}
                    >
                      <Scene local={local(index)} />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="cut__foot">
              <span>45 MINUTES / ONE CHAIR / ONE STYLIST</span>
              <span className="cut__segments">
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
