import { Reveal } from "@motion-commons/motion";

const blocks = [
  { name: "BASE", weeks: "01 — 03", note: "Build the habit. Same clock, same gate." },
  { name: "HILLS", weeks: "04 — 06", note: "Short climbs on the canal embankment." },
  { name: "THRESHOLD", weeks: "07 — 09", note: "Tempo group holds 04:45 per kilometre." },
  { name: "TAPER", weeks: "10 — 12", note: "Back off, then start the plan again." },
] as const;

/** The twelve-week board that hangs between the markers and the kit plates. */
export function WeekPlan() {
  return (
    <section className="weeks" id="weeks" aria-label="The twelve week plan">
      <div className="shell">
        <Reveal as="div" className="weeks__compose" variant="up" threshold={0.02}>
          <div className="weeks__head">
            <span className="eyebrow">04 / The plan on the wall</span>
            <h2 className="section-title">Twelve weeks, four blocks.</h2>
            <p>
              The board at the east gate is rewritten every Sunday. Each block has one job,
              and the last week of the taper is the first week of the next plan.
            </p>
          </div>

          <div className="weeks__board">
            <div className="weeks__rail" aria-hidden="true">
              {Array.from({ length: 13 }, (_, i) => (
                <span key={i}>
                  <i />
                  <small>{String(i + 1).padStart(2, "0")}</small>
                </span>
              ))}
            </div>
            <ol className="weeks__blocks">
              {blocks.map((block, index) => (
                <li className={`weeks__block weeks__block--${index}`} key={block.name}>
                  <span className="weeks__tag">BLOCK {index + 1}</span>
                  <svg viewBox="0 0 220 72" aria-hidden="true" focusable="false">
                    <path className="weeks__frame" d="M1 1 H219 V71 H1 Z" />
                    {index === 0 &&
                      [0, 1, 2, 3, 4, 5].map((i) => (
                        <path key={i} className="weeks__line" d={`M16 ${58 - i * 8} H204`} />
                      ))}
                    {index === 1 &&
                      [0, 1, 2, 3].map((i) => (
                        <path
                          key={i}
                          className="weeks__line"
                          d={`M${24 + i * 46} 62 L${62 + i * 46} 14`}
                        />
                      ))}
                    {index === 2 &&
                      [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                        <path key={i} className="weeks__peak" d={`M${18 + i * 26} 62 V${30 + (i % 3) * 12}`} />
                      ))}
                    {index === 3 &&
                      [0, 1, 2, 3, 4, 5].map((i) => (
                        <path key={i} className="weeks__line" d={`M${20 + i * 36} 62 V${50 - i * 6}`} />
                      ))}
                  </svg>
                  <span className="weeks__name">{block.name}</span>
                  <span className="weeks__weeks">{block.weeks}</span>
                  <p>{block.note}</p>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
