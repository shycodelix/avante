"use client";

import { PinnedSection, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { CupArt, LeafArt, WaterArt } from "./steep-art";

const chapters = [
  {
    number: "01",
    name: "LEAF",
    title: "The leaf.",
    copy:
      "Twelve single-estate lots, bought on the year they were picked. The garden, the elevation and the picking date are printed on the tin — nothing is blended to cover a bad season.",
    note: "First flush, hand-sorted, packed within six days.",
    stat: "12",
    unit: "BLENDS",
  },
  {
    number: "02",
    name: "WATER",
    title: "The water.",
    copy:
      "Bring it to the boil, then let it stand for four minutes. At 80°C the sweet notes open without scorching the leaf. We pour by weight, not by eye.",
    note: "80°C — off the boil and rested.",
    stat: "80",
    unit: "°C",
  },
  {
    number: "03",
    name: "CUP",
    title: "The cup.",
    copy:
      "Three minutes, lid off, then pour the whole lot — leaf, liquor, every last drop. A second steep is a different tea and we label it as one.",
    note: "No lid. No guesswork. Nothing left behind.",
    stat: "3:00",
    unit: "MINUTES",
  },
];

/** Three chapters held in place while scroll progress moves from leaf to cup. */
export function SteepChapters() {
  return (
    <PinnedSection
      className="steeps"
      stageClassName="steeps__stage"
      length="150vh"
      start="top"
      end="bottom"
    >
      {(progress) => {
        const p = clamp(progress);
        const active = p >= 0.68 ? 2 : p >= 0.34 ? 1 : 0;
        const chapter = chapters[active];

        const trackStyle: CSSProperties = { transform: `scaleX(${p})`, transformOrigin: "left" };

        return (
          <div className="steeps__inner">
            <div className="steeps__head">
              <span className="eyebrow">STEEP / 12 — THE METHOD</span>
              <span className="steeps__counter">
                {chapter.number} / 03 · <em>{chapter.name}</em>
              </span>
            </div>

            <div className="steeps__body">
              <div className="steeps__art" aria-hidden="true">
                <div className="art" key={chapter.name}>
                  {active === 0 && <LeafArt />}
                  {active === 1 && <WaterArt />}
                  {active === 2 && <CupArt />}
                </div>
              </div>

              <div className="steeps__panels">
                {chapters.map((item, index) => (
                  <article
                    className={index === active ? "chapter is-active" : "chapter"}
                    key={item.number}
                    aria-hidden={index !== active}
                  >
                    <span className="chapter__index">{item.number} / {item.name}</span>
                    <h3>{item.title}</h3>
                    <p>{item.copy}</p>
                    <span className="chapter__note">{item.note}</span>
                    <div className="chapter__stat">
                      <strong>{item.stat}</strong>
                      <span>{item.unit}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="steeps__foot">
              {chapters.map((item, index) => (
                <span className={index === active ? "is-active" : undefined} key={item.number}>
                  {item.number} {item.name}
                </span>
              ))}
            </div>
            <div className="steeps__track" aria-hidden="true">
              <span style={trackStyle} />
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
