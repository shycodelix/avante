"use client";

import { PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const chapters = [
  { tag: "01", name: "ROAST", detail: "145°C · 22 MIN" },
  { tag: "02", name: "GRIND", detail: "400 MICRONS · 9 ROLLS" },
  { tag: "03", name: "MOULD", detail: "12 CAVITIES · 27°C" },
];

function between(progress: number, start: number, end: number) {
  return Math.min(1, Math.max(0, (progress - start) / (end - start)));
}

function easeOut(value: number) {
  return 1 - Math.pow(1 - value, 3);
}

function RoastScene({ local }: { local: number }) {
  const turn = easeOut(local) * 190;
  return (
    <div className="scene scene--roast">
      <span className="scene__tag">DRUM / 145°C</span>
      <div className="drum" style={{ transform: `rotate(${turn}deg)` }}>
        {Array.from({ length: 12 }, (_, index) => (
          <span
            className="drum__bean"
            key={index}
            style={{ "--a": `${index * 30}deg` } as CSSProperties}
          />
        ))}
        {Array.from({ length: 8 }, (_, index) => (
          <span
            className="drum__vent"
            key={`vent-${index}`}
            style={{ "--a": `${index * 45 + 22}deg` } as CSSProperties}
          />
        ))}
        <span className="drum__ring" />
        <span className="drum__core" />
      </div>
      <span className="scene__gauge" aria-hidden="true">
        {Array.from({ length: 11 }, (_, index) => (
          <span key={index} />
        ))}
      </span>
      <span className="scene__reading">
        {String(Math.round(local * 22)).padStart(2, "0")} MIN / 145°C / 12 KG
      </span>
    </div>
  );
}

function GrindScene({ local }: { local: number }) {
  const spin = easeOut(local) * 220;
  return (
    <div className="scene scene--grind">
      <span className="scene__tag">MELANGER / 400 MICRONS</span>
      <svg className="melanger" viewBox="0 0 320 280" aria-hidden="true">
        {/* stone bowl */}
        <ellipse cx="160" cy="210" rx="118" ry="28" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.45" />
        <path
          d="M48 150 C48 210, 272 210, 272 150 L248 88 C248 58, 72 58, 72 88 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        />
        <path
          d="M72 88 C72 118, 248 118, 248 88"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          opacity="0.55"
        />
        {/* hopper funnel */}
        <path d="M118 28h84l28 52H90Z" fill="currentColor" opacity="0.18" stroke="currentColor" strokeWidth="1.6" />
        <path d="M132 28v-12h56v12" fill="none" stroke="currentColor" strokeWidth="1.4" />
        {/* twin granite wheels */}
        <g transform={`rotate(${spin} 160 150)`}>
          <ellipse cx="112" cy="150" rx="34" ry="48" fill="none" stroke="currentColor" strokeWidth="2" />
          <ellipse cx="208" cy="150" rx="34" ry="48" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="112" y1="110" x2="112" y2="190" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
          <line x1="208" y1="110" x2="208" y2="190" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
          <line x1="78" y1="150" x2="242" y2="150" stroke="currentColor" strokeWidth="3" />
          <circle cx="160" cy="150" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
        </g>
        {/* grit trail */}
        {Array.from({ length: 10 }, (_, index) => {
          const y = 70 + ((easeOut(local) * 120 + index * 11) % 110);
          return (
            <circle
              key={index}
              cx={96 + ((index * 29) % 128)}
              cy={y}
              r={index % 2 ? 2.4 : 1.6}
              fill="currentColor"
              opacity={0.35 + (index % 3) * 0.15}
            />
          );
        })}
        {/* dimension callouts */}
        <text x="16" y="24" fill="currentColor" style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.12em" }}>
          9 ROLLS · STONE WHEEL
        </text>
        <line x1="286" y1="88" x2="286" y2="210" stroke="currentColor" strokeWidth="1" />
        <line x1="280" y1="88" x2="292" y2="88" />
        <line x1="280" y1="210" x2="292" y2="210" />
        <text
          x="300"
          y="156"
          fill="currentColor"
          transform="rotate(90 300 156)"
          style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em" }}
        >
          Ø 420
        </text>
      </svg>
      <span className="scene__reading">09 ROLLS / 400 MICRONS / 72 HOURS</span>
    </div>
  );
}

function MouldScene({ local }: { local: number }) {
  const filled = Math.round(easeOut(local) * 12);
  return (
    <div className="scene scene--mould">
      <span className="scene__tag">MOULD / 12 CAVITIES</span>
      <div className="mould__press" aria-hidden="true">
        <span>HYDRAULIC PRESS / 12 CAVITIES / 27°C</span>
        {Array.from({ length: 12 }, (_, index) => (
          <span className="mould__press-tick" key={index} />
        ))}
      </div>
      <div className="mould">
        {Array.from({ length: 12 }, (_, index) => (
          <span
            className={`mould__bar${index < filled ? " is-filled" : ""}`}
            key={index}
          >
            <span className="mould__score" />
          </span>
        ))}
      </div>
      <span className="scene__reading">
        {String(filled).padStart(2, "0")} / 12 POURED AT 27°C
      </span>
    </div>
  );
}

export function MakingChapters() {
  return (
    <section className="making" id="making" aria-labelledby="making-heading">
      <PinnedSection
        className="making__pin"
        stageClassName="making__stage"
        length="140vh"
      >
        {(progress) => {
          const active = Math.min(2, Math.floor(progress * 3));
          const roast = between(progress, 0, 1 / 3);
          const grind = between(progress, 1 / 3, 2 / 3);
          const mould = between(progress, 2 / 3, 1);
          const scenes = [
            <RoastScene key="roast" local={roast} />,
            <GrindScene key="grind" local={grind} />,
            <MouldScene key="mould" local={mould} />,
          ];
          const words = ["Roast.", "Grind.", "Mould."] as const;

          /* Fade the pin stage out in the last 8% so the next section arrives alone. */
          const exit = progress > 0.92 ? 1 - (progress - 0.92) / 0.08 : 1;

          return (
            <div className="making__grid" style={{ opacity: exit } as CSSProperties}>
              <div className="making__top">
                <span className="eyebrow">03 / The making</span>
                <span className="making__counter">
                  CHAPTER {String(active + 1).padStart(2, "0")} / 03
                </span>
              </div>

              <div className="making__copy">
                <h2 id="making-heading" className="making__heading">
                  {words.map((word, index) => (
                    <span
                      key={word}
                      className={
                        index === active
                          ? "making__word is-active"
                          : index < active
                            ? "making__word is-done"
                            : "making__word"
                      }
                      aria-hidden={index !== active ? true : undefined}
                    >
                      {index === 2 ? <em>{word}</em> : word}
                    </span>
                  ))}
                </h2>
                <p className="making__body">
                  Twelve kilos of Huila beans go into the drum at 145°C for twenty-two
                  minutes. Nine rolls bring the mass to 400 microns. It rests, tempers, and
                  goes into twelve cavities at twenty-seven degrees.
                </p>
                <ol className="making__ledger">
                  {chapters.map((chapter, index) => (
                    <li
                      className={index === active ? "is-active" : undefined}
                      key={chapter.name}
                    >
                      <span>{chapter.tag}</span>
                      <span>{chapter.name}</span>
                      <span>{chapter.detail}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="making__stagearea" aria-hidden="true">
                {chapters.map((chapter, index) => {
                  /* Hard swap: the outgoing scene is gone on the frame the next mounts. */
                  const isActive = index === active;
                  return (
                    <div
                      className={`making__scene making__scene--${index + 1}`}
                      data-active={isActive}
                      key={chapter.name}
                      style={{ opacity: isActive ? 1 : 0 } as CSSProperties}
                    >
                      {isActive ? (
                        <div className="making__art-in" key={active}>
                          {scenes[index]}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
                <span className="making__progress">
                  <span style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} />
                </span>
              </div>

              <div className="making__foot">
                <span>HUILA, COLOMBIA · 70% · 9-DAY CONCHE</span>
                <span aria-hidden="true">SCROLL THROUGH THE BATCH ↑</span>
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
