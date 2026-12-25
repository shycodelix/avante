"use client";

import type { CSSProperties } from "react";
import { PinnedSection } from "@motion-commons/motion";
import { BedArt, BowlArt, LeashArt } from "./artwork";

const CHAPTERS = [
  {
    no: "01",
    name: "Leash",
    heading: "The walk.",
    body: "1.8 m of cotton webbing, a padded handle, and a swivel clasp rated to 120 kg static load. Cut in 42 sizes, from toy to giant, so the line falls where your hand expects it.",
    meta: ["Cotton webbing", "120 kg clasp", "1.8 m"],
    art: "leash" as const,
  },
  {
    no: "02",
    name: "Bowl",
    heading: "The bowl.",
    body: "Stoneware in 18 cm and 24 cm, seated on a cork ring that holds the base on a kitchen floor. The matt glaze keeps the water line readable at a glance.",
    meta: ["Stoneware", "Cork base", "2 volumes"],
    art: "bowl" as const,
  },
  {
    no: "03",
    name: "Bed",
    heading: "The bed.",
    body: "A quilted bed with a zip-off cover. Wash the cover cold, hang it to dry, and the base keeps its shape through two hundred cycles.",
    meta: ["Washable cover", "200 wash cycles", "3 footprints"],
    art: "bed" as const,
  },
];

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function ChapterArt({ kind }: { kind: (typeof CHAPTERS)[number]["art"] }) {
  if (kind === "leash") return <LeashArt className="figure" />;
  if (kind === "bowl") return <BowlArt className="figure" />;
  return <BedArt className="figure" />;
}

/**
 * Three pinned chapters. Panels hard-swap on a threshold so the outgoing
 * headline is fully hidden before the next appears — no overlapped glyphs.
 */
export function Chapters() {
  return (
    <section className="chapters" id="chapters">
      <PinnedSection
        className="chapters__pin"
        stageClassName="chapters__stage"
        length="140vh"
        start="top"
        end="bottom"
      >
        {(raw, reduced) => {
          const p = clamp01(raw);
          const active = Math.min(
            CHAPTERS.length - 1,
            Math.floor(p * CHAPTERS.length),
          );

          return (
            <div className="chapters__stageframe">
              <div className="chapters__grid" aria-hidden="true">
                <span style={{ left: "25%" }} />
                <span style={{ left: "50%" }} />
                <span style={{ left: "75%" }} />
              </div>

              <div className="chapters__head">
                <span className="eyebrow">02 / Three chapters</span>
                <span className="chapters__counter">
                  <b>{CHAPTERS[active].no}</b> / 03
                </span>
              </div>

              <div className="chapters__panels">
                {CHAPTERS.map((chapter, index) => {
                  const isActive = index === active;
                  const style = {
                    opacity: reduced || isActive ? 1 : 0,
                    visibility: reduced || isActive ? "visible" : "hidden",
                    pointerEvents: reduced || isActive ? "auto" : "none",
                  } as CSSProperties;

                  return (
                    <article
                      className={isActive ? "chapter is-active" : "chapter"}
                      key={chapter.no}
                      style={style}
                      aria-hidden={!(reduced || isActive)}
                    >
                      <div className="chapter__art">
                        <ChapterArt kind={chapter.art} />
                      </div>
                      <div className="chapter__copy">
                        <span className="chapter__name">{chapter.name}</span>
                        <h2 className="chapter__heading">{chapter.heading}</h2>
                        <p className="chapter__body">{chapter.body}</p>
                        <ul className="chapter__meta">
                          {chapter.meta.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="chapters__track" aria-hidden="true">
                <span className="chapters__fill" style={{ transform: `scaleX(${p})` }} />
                <span className="chapters__marker" style={{ left: `${p * 100}%` }} />
              </div>
              <div className="chapters__labels">
                {CHAPTERS.map((chapter, index) => (
                  <span className={index === active ? "is-active" : ""} key={chapter.no}>
                    {chapter.name}
                  </span>
                ))}
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
