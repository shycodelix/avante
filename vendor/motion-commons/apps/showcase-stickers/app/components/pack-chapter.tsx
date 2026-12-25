"use client";

import type { CSSProperties } from "react";
import { PinnedSection } from "@motion-commons/motion";
import { sheets } from "./data";
import { Glyph } from "./glyph";

export function PackChapter() {
  return (
    <section id="pack" className="pack">
      <PinnedSection length="220vh" stageClassName="pack__stage">
        {(progress) => {
          const index = Math.min(sheets.length - 1, Math.floor(progress * sheets.length));
          const sheet = sheets[index];

          return (
            <>
              <div className="pack__head">
                <span>Counting the pack</span>
                <span>
                  {sheet.no} / {String(sheets.length).padStart(2, "0")}
                </span>
              </div>

              <div className="pack__body">
                <div className="pack__count">
                  <span className="pack__count-label">Sheet</span>
                  <span
                    className="pack__number"
                    style={{ "--shift": `${(index - 4.5) * 2}px` } as CSSProperties}
                  >
                    {sheet.no}
                  </span>

                  <div className="pack__copy">
                    {sheets.map((item, i) => (
                      <div
                        key={item.no}
                        className={i === index ? "pack__slide is-active" : "pack__slide"}
                        aria-hidden={i !== index}
                      >
                        <h2 className="pack__name">{item.name}</h2>
                        <p className="pack__meta">Die-cut / {item.size} / waterproof vinyl</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pack__cards">
                  {sheets.map((item, i) => (
                    <div
                      key={item.no}
                      className={i === index ? "pack__card is-active" : "pack__card"}
                      aria-hidden={i !== index}
                    >
                      <Glyph kind={item.kind} tone={item.tone} />
                      <span className="pack__card-no">{item.no}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pack__foot">
                <div className="pack__ticks" role="presentation">
                  {sheets.map((item, i) => (
                    <span
                      key={item.no}
                      className="pack__tick"
                      data-active={i <= index}
                    />
                  ))}
                </div>
                <span className="pack__pct">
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
