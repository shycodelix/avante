"use client";

import { PinnedSection } from "@motion-commons/motion";

const sides = [
  {
    key: "A",
    title: "Half Light",
    artist: "Noor & The Shift",
    note: "Four tracks from one live room take. No overdubs, no edits.",
    line: "The needle drops on the take they kept. Side A runs 4:12 to 5:02 and leaves the room audible between tracks.",
  },
  {
    key: "B",
    title: "Night Service",
    artist: "Noor & The Shift",
    note: "The same session played back at half speed and re-cut for the long side.",
    line: "Side B is the after-hours version: two long forms, mastered quieter, pressed further out toward the run-out groove.",
  },
] as const;

/** Dense groove rings for a filled platter, denser near the label. */
const grooveRadii = Array.from({ length: 18 }, (_, i) => 18 + i * 3.6);

export function VinylChapter() {
  return (
    <section className="grooves" id="grooves" aria-label="The record, side A and side B">
      <PinnedSection
        className="grooves__pin"
        stageClassName="grooves__stage"
        length="135vh"
        start="top"
        end="bottom"
      >
        {(progress) => {
          const sideIndex = progress < 0.5 ? 0 : 1;
          const side = sides[sideIndex];
          const turns = progress * 1080;
          const arm = -13 + progress * 26;

          return (
            <div className="grooves__inner shell">
              <div className="grooves__head">
                <span className="eyebrow">02 / The object</span>
                <span className="eyebrow">180 g / 500 copies / no repress</span>
              </div>

              <div className="grooves__body">
                <div className="deck">
                  <div className="deck__platter" aria-hidden="true" />
                  <div
                    className="vinyl"
                    style={{ transform: `rotate(${turns}deg)` }}
                    role="img"
                    aria-label={`Vinyl record, side ${side.key}: ${side.title} by ${side.artist}`}
                  >
                    <svg
                      className="vinyl__grooves"
                      viewBox="0 0 200 200"
                      aria-hidden="true"
                    >
                      <circle cx="100" cy="100" r="98" fill="#0e0e0d" />
                      {grooveRadii.map((r, index) => (
                        <circle
                          key={r}
                          cx="100"
                          cy="100"
                          r={r}
                          fill="none"
                          stroke="var(--paper)"
                          strokeOpacity={index % 3 === 0 ? 0.28 : 0.12}
                          strokeWidth={index % 4 === 0 ? 1.1 : 0.6}
                        />
                      ))}
                      <circle
                        cx="100"
                        cy="100"
                        r="92"
                        fill="none"
                        stroke="var(--accent)"
                        strokeOpacity="0.35"
                        strokeWidth="1.4"
                      />
                      <circle
                        cx="100"
                        cy="100"
                        r="34"
                        fill={side.key === "B" ? "var(--accent)" : "var(--paper)"}
                      />
                      <circle cx="100" cy="100" r="4" fill="#0e0e0d" />
                    </svg>
                    {/* Counter-rotate so label letters stay upright while the platter spins. */}
                    <div
                      className={`vinyl__label${
                        side.key === "B" ? " vinyl__label--b" : ""
                      }`}
                      style={{ transform: `rotate(${-turns}deg)` }}
                    >
                      <span className="vinyl__label-side">{side.key}</span>
                      <span className="vinyl__label-cat">SA—018</span>
                    </div>
                  </div>

                  <div
                    className="deck__arm"
                    style={{ transform: `rotate(${arm}deg)` }}
                    aria-hidden="true"
                  >
                    <svg className="deck__arm-svg" viewBox="0 0 40 220" preserveAspectRatio="none">
                      <rect x="17" y="8" width="6" height="168" fill="var(--paper)" />
                      <rect x="15" y="8" width="10" height="14" fill="var(--paper)" />
                      <rect x="12" y="168" width="16" height="28" fill="var(--accent)" />
                      <rect x="14" y="192" width="12" height="8" fill="var(--paper)" />
                      <circle cx="20" cy="12" r="8" fill="none" stroke="var(--paper)" strokeWidth="2" />
                    </svg>
                  </div>
                  <span className="deck__pivot" aria-hidden="true" />
                </div>

                <div className="grooves__copy">
                  <h2>One disc. Two arguments.</h2>
                  <p className="grooves__intro">
                    Keep scrolling and the platter turns. At the halfway mark
                    the record flips; the label, the track and the room change
                    with it.
                  </p>

                  <div className="grooves__sides">
                    {sides.map((entry, index) => {
                      const on = index === sideIndex;
                      return (
                        <div
                          key={entry.key}
                          className="grooves__side"
                          data-active={on}
                          data-key={entry.key}
                          aria-hidden={!on}
                          style={{
                            opacity: on ? 1 : 0.28,
                          }}
                        >
                          <span className="grooves__side-key">SIDE {entry.key}</span>
                          <span className="grooves__side-track">{entry.title}</span>
                          <span
                            className="grooves__side-note"
                            style={{
                              opacity: on ? 1 : 0,
                              maxHeight: on ? "4rem" : 0,
                              overflow: "hidden",
                            }}
                          >
                            {entry.note}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <p className="grooves__line" key={side.key}>
                    {side.line}
                  </p>

                  <div className="grooves__rail" aria-hidden="true">
                    <span style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} />
                  </div>
                  <div className="grooves__readout">
                    <span className="eyebrow">Now playing / SIDE {side.key}</span>
                    <span className="eyebrow">
                      {String(Math.round(progress * 100)).padStart(2, "0")}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
