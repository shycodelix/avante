"use client";

import { PinnedSection, clamp, lerp } from "@motion-commons/motion";
import { PlanArt, type PlanKind } from "./plan-art";

const chapters: Array<{
  label: string;
  note: string;
  copy: string;
  kind: PlanKind;
}> = [
  {
    label: "SITE",
    note: "Drawing 01 / Plot",
    copy:
      "Kade 14: 612 square metres of hard standing and one street edge. Light arrives from the west. The brick spine stays; everything attached to it is up for review.",
    kind: "site",
  },
  {
    label: "SECTION",
    note: "Drawing 02 / Typical floor",
    copy:
      "A 2.9 metre clear height, the core against the quiet party wall, and a living room that vents through both façades. Average home: 112 square metres.",
    kind: "section",
  },
  {
    label: "ELEVATION",
    note: "Drawing 03 / Street face",
    copy:
      "Six original piers kept. Three new openings, each 2.1 metres wide, cut only where the survey says the wall can take them. One entrance, no lobby theatre.",
    kind: "elevation",
  },
];

function phase(progress: number, start: number, end: number) {
  return clamp((progress - start) / (end - start), 0, 1);
}

/** Sheets uncover one at a time while the viewport is held in place. */
export function PlanScene() {
  return (
    <PinnedSection className="drawing" stageClassName="drawing__stage" length="135vh">
      {(progress, reduced) => {
        const p = clamp(reduced ? 1 : progress);
        /* First sheet starts visible — never an empty frame at pin entry. */
        const site = Math.max(0.42, phase(p, 0, 0.34));
        const section = phase(p, 0.3, 0.68);
        const elevation = phase(p, 0.64, 1);
        const active = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
        const chapter = chapters[active];
        const reveals = [site, section, elevation];
        const local = active === 0 ? p / 0.34 : active === 1 ? (p - 0.34) / 0.34 : (p - 0.68) / 0.32;
        const copyOpacity =
          local < 0.1 ? local / 0.1 : local > 0.9 && active < 2 ? (1 - local) / 0.1 : 1;

        return (
          <div className="drawing__frame">
            <div className="drawing__top">
              <span className="eyebrow">PLAN / 01 — SHEET 04 / A1</span>
              <span className="drawing__counter">{String(Math.round(p * 100)).padStart(3, "0")}</span>
            </div>

            <div className="drawing__board">
              {chapters.map((item, index) => {
                const amount = reveals[index];
                const clip =
                  index === 0
                    ? `inset(0 ${(1 - amount) * 100}% 0 0)`
                    : index === 1
                      ? `inset(0 0 ${(1 - amount) * 100}% 0)`
                      : `inset(${(1 - amount) * 100}% 0 0 0)`;
                const y =
                  index === 0
                    ? lerp(10, 0, amount)
                    : index === 1
                      ? lerp(18, 0, amount)
                      : lerp(-14, 0, amount);

                return (
                  <div
                    key={item.label}
                    className={`draft draft--${item.kind}`}
                    style={{
                      clipPath: clip,
                      transform: `translate3d(0, ${y}px, 0)`,
                      zIndex: index + 1,
                    }}
                    aria-hidden="true"
                  >
                    <PlanArt kind={item.kind} />
                  </div>
                );
              })}

              <span className="drawing__sheet-tag">SURVEY 2025 / DRAWING SET 04</span>
            </div>

            <div className="drawing__bottom">
              {reduced ? (
                <div className="drawing__note">
                  {chapters.map((item) => (
                    <div key={item.label}>
                      <span className="eyebrow">{item.note}</span>
                      <p>{item.copy}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="drawing__note" key={active} style={{ opacity: copyOpacity }}>
                  <span className="eyebrow">{chapter.note}</span>
                  <p>{chapter.copy}</p>
                </div>
              )}
              <div className="drawing__chapters">
                {chapters.map((item, index) => (
                  <span
                    key={item.label}
                    className={index === active ? "drawing__chapter is-active" : "drawing__chapter"}
                  >
                    0{index + 1} / {item.label}
                  </span>
                ))}
              </div>
              <div className="drawing__progress" aria-hidden="true">
                <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
              </div>
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
