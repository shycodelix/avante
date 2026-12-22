"use client";

import { PinnedSection, clamp, lerp } from "@motion-commons/motion";

const chapters = [
  {
    index: "01",
    name: "RESEARCH",
    weeks: "WEEKS 01—04",
    title: "Find the real problem.",
    copy: "Interviews with the people doing the work, a survey of everything already in use, and one written position. No mood boards leave the room.",
  },
  {
    index: "02",
    name: "SYSTEM",
    weeks: "WEEKS 05—09",
    title: "Make a few rules hold.",
    copy: "Type scale, grid, colour and image logic get tested against the hardest real page first. If it survives that page, it becomes the system.",
  },
  {
    index: "03",
    name: "BUILD",
    weeks: "WEEKS 10—12",
    title: "Hand over something usable.",
    copy: "Production files, a working site, and a one-page manual your team can follow without us in the meeting.",
  },
];

/** Identity system tiles — lock-ups, type scale, colour chips. Not empty grey cells. */
const SYSTEM_TILES: Array<
  Array<{ kind: "mark" | "type" | "chip"; label: string; sub: string; tone?: string }>
> = [
  [
    { kind: "mark", label: "GRID", sub: "08" },
    { kind: "type", label: "Aa", sub: "700" },
    { kind: "type", label: "Bb", sub: "500" },
    { kind: "type", label: "Cc", sub: "400" },
    { kind: "chip", label: "INK", sub: "01", tone: "ink" },
    { kind: "chip", label: "COBALT", sub: "02", tone: "accent" },
    { kind: "mark", label: "G/", sub: "08" },
    { kind: "type", label: "12", sub: "PT" },
    { kind: "type", label: "18", sub: "PT" },
    { kind: "type", label: "28", sub: "PT" },
    { kind: "chip", label: "SHEET", sub: "03", tone: "sheet" },
    { kind: "mark", label: "—", sub: "RULE" },
  ],
  [
    { kind: "mark", label: "WORD", sub: "MARK" },
    { kind: "type", label: "H1", sub: "64" },
    { kind: "type", label: "H2", sub: "40" },
    { kind: "type", label: "H3", sub: "24" },
    { kind: "chip", label: "LINE", sub: "04", tone: "line" },
    { kind: "mark", label: "08", sub: "LOCK" },
    { kind: "type", label: "P", sub: "16" },
    { kind: "type", label: "CAP", sub: "11" },
    { kind: "chip", label: "MUTE", sub: "05", tone: "mute" },
    { kind: "mark", label: "G8", sub: "MONO" },
    { kind: "type", label: "/", sub: "GRID" },
    { kind: "chip", label: "LIVE", sub: "06", tone: "accent" },
  ],
  [
    { kind: "mark", label: "ID", sub: "SYS" },
    { kind: "chip", label: "A1", sub: "07", tone: "accent" },
    { kind: "type", label: "Rg", sub: "400" },
    { kind: "type", label: "Md", sub: "500" },
    { kind: "type", label: "Bd", sub: "700" },
    { kind: "mark", label: "LOGO", sub: "LOCK" },
    { kind: "chip", label: "BG", sub: "08", tone: "sheet" },
    { kind: "type", label: "1.2", sub: "LH" },
    { kind: "type", label: "-2%", sub: "LS" },
    { kind: "mark", label: "G", sub: "MARK" },
    { kind: "chip", label: "INK", sub: "09", tone: "ink" },
    { kind: "type", label: "12", sub: "COL" },
  ],
];

/* Outgoing reaches 0 before the next fades in — titles never share the frame. */
const FADE_IN = 0.12;
const HOLD_END = 0.88;
const FADE_OUT = 0.12;

function textOpacity(progress: number, index: number, count: number) {
  const u = progress * count;
  const t = u - index;
  if (t < 0 || t > 1) return 0;
  const fadeIn = index === 0 ? 0 : FADE_IN;
  if (t < fadeIn) return t / fadeIn;
  if (index === count - 1) return 1;
  if (t <= HOLD_END) return 1;
  if (t >= 1) return 0;
  return 1 - (t - HOLD_END) / FADE_OUT;
}

/** The studio method, held in place while a flat matrix aligns and a chapter changes. */
export function ProcessPin() {
  return (
    <PinnedSection className="process" stageClassName="process__stage" length="130vh">
      {(progress) => {
        const p = clamp(progress);
        const active = Math.min(chapters.length - 1, Math.floor(p * chapters.length));
        const chapter = chapters[active];
        const liveCell = Math.min(11, Math.floor(p * 12));

        return (
          <div className="process__inner">
            <div className="process__head">
              <span className="eyebrow">02 / THE METHOD — TWELVE WEEKS</span>
              <span className="process__counter">
                {chapter.index} / 03 · {String(Math.round(p * 100)).padStart(3, "0")}
              </span>
            </div>

            <div className="process__body">
              <div className="process__rail" aria-label="Method chapters">
                {chapters.map((item, index) => (
                  <span
                    key={item.index}
                    className={index === active ? "process__step is-active" : "process__step"}
                  >
                    <span>{item.index}</span>
                    {item.name}
                  </span>
                ))}
              </div>

              <div className="process__matrix" aria-hidden="true">
                {SYSTEM_TILES.map((row, rowIndex) => (
                  <div
                    key={rowIndex}
                    className="process__row"
                    style={{ transform: `translateX(${lerp(16 - rowIndex * 16, 0, p)}px)` }}
                  >
                    {row.map((tile, cell) => {
                      const live = rowIndex === active && cell === liveCell;
                      return (
                        <span
                          key={`${rowIndex}-${cell}`}
                          className={
                            live
                              ? `process__cell process__cell--${tile.kind} is-live`
                              : `process__cell process__cell--${tile.kind}`
                          }
                          data-tone={tile.tone}
                        >
                          <strong>{tile.label}</strong>
                          <em>{tile.sub}</em>
                        </span>
                      );
                    })}
                  </div>
                ))}
                <div className="process__axis" />
              </div>

              <div className="process__copy-stack">
                {chapters.map((item, index) => {
                  const opacity = textOpacity(p, index, chapters.length);
                  return (
                    <div
                      className="process__copy"
                      key={item.index}
                      style={{
                        opacity,
                        pointerEvents: opacity > 0 ? "auto" : "none",
                      }}
                      aria-hidden={opacity === 0}
                    >
                      <span className="process__weeks">{item.weeks}</span>
                      <h2>{item.title}</h2>
                      <p>{item.copy}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="process__foot">
              <span>ONE TEAM / ONE DECISION MAKER / NO HANDOVER GAP</span>
              <div className="process__track" aria-hidden="true">
                <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
              </div>
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
