"use client";

import { PinnedSection } from "@motion-commons/motion";
import { BayDiagram } from "./bay-diagram";

const bays = [
  {
    key: "MAIN",
    no: "01",
    volume: "16 L",
    title: "The main bay opens flat.",
    detail:
      "A full-height clamshell, not a hole with a lid. Pack a jacket, a ration pack, and a camera body in the morning; see all of it with one glance at noon.",
    facts: ["Full-length #8 zip", "Two compressed panels", "Flat base, no sag"],
  },
  {
    key: "LAPTOP",
    no: "02",
    volume: "4 L",
    title: "The sleeve floats.",
    detail:
      "A 4-litre padded sleeve hangs 18 mm above the base. Set the pack down hard and the laptop never touches the floor. The zip stops short of the corners.",
    facts: ["16-inch fit", "18 mm suspended base", "Dual-side access"],
  },
  {
    key: "POCKET",
    no: "03",
    volume: "2 L",
    title: "Small things stay put.",
    detail:
      "The front pocket is a tool board: six slots, one key loop, and a cobalt pull you can find by feel. Nothing slides to the bottom when the bag is upright.",
    facts: ["Six organizer slots", "Key loop + coin sleeve", "Cobalt zip pull"],
  },
] as const;

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

function BayPanel({
  entry,
  index,
  active,
  open,
}: {
  entry: (typeof bays)[number];
  index: number;
  active: boolean;
  open: number;
}) {
  return (
    <div
      className={`bay bay--${index + 1}`}
      data-active={active ? "true" : "false"}
      aria-current={active ? "step" : undefined}
    >
      <div
        className="bay__inside"
        style={{
          opacity: 0.55 + open * 0.45,
          transform: `translate3d(0, ${(1 - open) * 6}px, 0)`,
        }}
      >
        <BayDiagram kind={index} />
      </div>

      <div
        className="bay__flap"
        style={{
          transform: `translate3d(0, ${-open * 110}%, 0)`,
          opacity: 1 - open * 0.85,
        }}
      >
        <span className="bay__zip" />
      </div>

      <div className="bay__name">
        <span>
          {entry.no} / {entry.key}
        </span>
        <span>{entry.volume}</span>
      </div>
    </div>
  );
}

/** Mobile (<768px): no pin — each bay drawing, then heading + copy, in flow. */
function CompartmentFlow() {
  return (
    <div className="bays__flow shell">
      <div className="bays__head">
        <span className="eyebrow">02 / The system</span>
        <span className="eyebrow">Main · Laptop · Pocket</span>
      </div>

      <div className="bays__flow-list">
        {bays.map((entry, index) => (
          <article className="bays__flow-step" key={entry.key}>
            <BayPanel entry={entry} index={index} active open={1} />
            <div className="bays__readout">
              <span className="bays__step">
                {entry.no} / 03 · {entry.key}
              </span>
              <h2>{entry.title}</h2>
              <p>{entry.detail}</p>
              <ul className="bays__facts">
                {entry.facts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/** Desktop: pinned open-sequence with shared readout. */
function CompartmentPin() {
  return (
    <PinnedSection
      className="bays__pin"
      stageClassName="bays__stage"
      length="120vh"
      start="top"
      end="bottom"
    >
      {(progress) => {
        const opens = [
          clamp01(0.4 + progress / 0.32),
          clamp01((progress - 0.31) / 0.34),
          clamp01((progress - 0.65) / 0.35),
        ];
        const count = bays.length;
        const scaled = progress * count;
        const active = Math.min(count - 1, Math.floor(scaled));
        const bay = bays[active];
        const t = scaled - active;
        const hold =
          active === 0 && t < 0.1
            ? 1
            : t < 0.12
              ? t / 0.12
              : active === count - 1 || t <= 0.88
                ? 1
                : 1 - (t - 0.88) / 0.12;

        return (
          <div className="bays__inner shell">
            <div className="bays__head">
              <span className="eyebrow">02 / The system</span>
              <span className="eyebrow">Main · Laptop · Pocket</span>
            </div>

            <div className="bays__body">
              <div className="bays__scene" aria-hidden="true">
                <div className="bays__scene-top">
                  <span>SECTION / 04</span>
                  <span>OPEN SEQUENCE</span>
                </div>

                <div className="bay-stack">
                  {bays.map((entry, index) => (
                    <BayPanel
                      key={entry.key}
                      entry={entry}
                      index={index}
                      active={index === active}
                      open={opens[index]}
                    />
                  ))}
                </div>

                <div className="bays__scene-foot">
                  <span>1680 D SHELL</span>
                  <span>3 COMPARTMENTS</span>
                </div>
              </div>

              <div
                className="bays__readout bays__readout--pin"
                key={bay.no}
                style={{
                  opacity: hold,
                  visibility: hold > 0.02 ? "visible" : "hidden",
                  transform: `translate3d(0, ${(1 - hold) * 12}px, 0)`,
                }}
              >
                <span className="bays__step">
                  {bay.no} / 03 · {bay.key}
                </span>
                <h2>{bay.title}</h2>
                <p>{bay.detail}</p>
                <ul className="bays__facts">
                  {bay.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>

                <div className="bays__meter">
                  <div className="bays__meter-bar" aria-hidden="true">
                    <span style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} />
                  </div>
                  <div className="bays__meter-foot">
                    <span>
                      OPEN / {String(Math.round(progress * 100)).padStart(3, "0")}%
                    </span>
                    <span>04 CARRY MODES</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}

export function CompartmentStudy() {
  return (
    <section className="bays" id="bays" aria-label="The three compartments">
      <div className="bays-desktop">
        <CompartmentPin />
      </div>
      <div className="bays-mobile">
        <CompartmentFlow />
      </div>
    </section>
  );
}
