"use client";

import { PinnedSection, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { SpineMark } from "./cover-art";

const shelves = [
  {
    number: "01",
    name: "FICTION",
    sub: "NEW & BACKLIST",
    publisher: "MARGIN PRESS",
    kind: "fiction" as const,
    detail:
      "Debuts beside the books we have sold since 2009. Every recommendation comes with a card, written by whoever read it first.",
    stat: "1,900",
    unit: "TITLES",
  },
  {
    number: "02",
    name: "POETRY",
    sub: "SMALL PRESSES",
    publisher: "MARGIN PRESS",
    kind: "poetry" as const,
    detail:
      "Short runs from independent presses, shelved by the feel of the paper. We read every sample that arrives through the door.",
    stat: "780",
    unit: "TITLES",
  },
  {
    number: "03",
    name: "NONFICTION",
    sub: "LONG FORM",
    publisher: "MARGIN PRESS",
    kind: "nonfiction" as const,
    detail:
      "History, science and the occasional very good manual. A good index is the fastest way to win an argument with us.",
    stat: "1,520",
    unit: "TITLES",
  },
];

/** Scroll walks a marker across three designed spines while the captions swap. */
export function ShelfWalk() {
  return (
    <PinnedSection
      className="shelf-walk"
      stageClassName="shelf-walk__stage"
      length="100vh"
      start="top"
      end="bottom"
    >
      {(progress) => {
        const p = clamp(progress);
        const active = p >= 0.68 ? 2 : p >= 0.34 ? 1 : 0;

        const markerStyle: CSSProperties = { left: `${(active + 0.5) * (100 / 3)}%` };
        const trackStyle: CSSProperties = { transform: `scaleX(${p})`, transformOrigin: "left" };

        return (
          <div className="shelf-walk__inner">
            <div className="shelf-walk__head">
              <span className="eyebrow">MARGIN — THE SHELF</span>
              <span className="shelf-walk__counter">{shelves[active].number} / 03</span>
            </div>

            <div className="shelf-walk__body">
              <div className="shelf-walk__scene" aria-hidden="true">
                <div className="shelf">
                  <span className="shelf__back" aria-hidden="true">
                    <svg viewBox="0 0 800 320" preserveAspectRatio="none">
                      <rect width="800" height="320" fill="var(--paper)" />
                      <g stroke="var(--rule)" strokeWidth="1" opacity="0.85">
                        {Array.from({ length: 22 }, (_, i) => (
                          <path key={i} d={`M${i * 38 + 8} 0V320`} />
                        ))}
                        {[80, 160, 240].map((y) => (
                          <path key={y} d={`M0 ${y}H800`} />
                        ))}
                      </g>
                      {/* faint distant spines behind the main shelf */}
                      <g opacity="0.35">
                        {Array.from({ length: 18 }, (_, i) => {
                          const h = 40 + ((i * 13) % 28);
                          const x = 28 + i * 42;
                          const fill =
                            i % 5 === 0
                              ? "var(--oxblood)"
                              : i % 3 === 0
                                ? "var(--ink)"
                                : "var(--wash)";
                          return (
                            <rect
                              key={i}
                              x={x}
                              y={240 - h}
                              width="14"
                              height={h}
                              fill={fill}
                              stroke="var(--ink)"
                              strokeWidth="0.6"
                            />
                          );
                        })}
                      </g>
                    </svg>
                  </span>
                  <span className="shelf__marker" style={markerStyle} />
                  <div className="shelf__board">
                    {shelves.map((item, index) => (
                      <div
                        className={`spine spine--${index + 1}${index === active ? " is-active" : ""}`}
                        key={item.number}
                      >
                        <span className="spine__wear" aria-hidden="true" />
                        <span className="spine__headband" />
                        <span className="spine__publisher">{item.publisher}</span>
                        <span className="spine__mark">
                          <SpineMark kind={item.kind} />
                        </span>
                        <span className="spine__number">{item.number}</span>
                        <span className="spine__name">{item.name}</span>
                        <span className="spine__sub">{item.sub}</span>
                        <span className="spine__footband" />
                        <span className="spine__edge" aria-hidden="true" />
                      </div>
                    ))}
                  </div>
                  <span className="shelf__lip" />
                  <span className="shelf__plank" />
                  <span className="shelf__plank shelf__plank--depth" />
                  <span className="shelf__bracket shelf__bracket--left" />
                  <span className="shelf__bracket shelf__bracket--right" />
                </div>
              </div>

              {/* Stacked panels: outgoing fully hidden before incoming appears. */}
              <div className="shelf-walk__panels">
                {shelves.map((shelf, index) => {
                  const isActive = index === active;
                  const style = {
                    opacity: isActive ? 1 : 0,
                    visibility: isActive ? "visible" : "hidden",
                    pointerEvents: isActive ? "auto" : "none",
                    transform: `translate3d(0, ${isActive ? 0 : 14}px, 0)`,
                    transition: isActive
                      ? "opacity 220ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1)"
                      : "opacity 0ms, visibility 0ms, transform 0ms",
                  } as CSSProperties;

                  return (
                    <article
                      className={`shelf-walk__panel${isActive ? " is-active" : ""}`}
                      key={shelf.number}
                      style={style}
                      aria-hidden={!isActive}
                    >
                      <span className="eyebrow">
                        {shelf.number} / {shelf.sub}
                      </span>
                      <h3>{shelf.name}.</h3>
                      <p>{shelf.detail}</p>
                      <div className="shelf-walk__stat">
                        <strong>{shelf.stat}</strong>
                        <span>{shelf.unit}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <div className="shelf-walk__foot">
              {shelves.map((item, index) => (
                <span className={index === active ? "is-active" : undefined} key={item.number}>
                  {item.number} {item.name}
                </span>
              ))}
            </div>
            <div className="shelf-walk__track" aria-hidden="true">
              <span style={trackStyle} />
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
