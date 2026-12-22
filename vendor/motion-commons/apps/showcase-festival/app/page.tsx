import { ImageReveal, Reveal, TextReveal } from "@motion-commons/motion";
import { HeroEqualizer } from "./components/hero-equalizer";
import { PosterArt } from "./components/poster-art";
import { StageSequence } from "./components/stage-sequence";

const ACTS = [
  {
    initials: "AS",
    name: "AURAL STATE",
    stage: "STAGE 01 / MAIN",
    time: "23:40",
    role: "Headline · live",
  },
  {
    initials: "DI",
    name: "DRIFT INDEX",
    stage: "STAGE 02 / CONCRETE",
    time: "21:30",
    role: "Closing · techno",
  },
  {
    initials: "SS",
    name: "SLOW SIGNAL",
    stage: "STAGE 03 / PIER",
    time: "19:15",
    role: "Opening · ambient",
  },
] as const;

const SCHEDULE = [
  { time: "18:00", act: "Gates open / Pier 3", where: "Entry", mark: 0 },
  { time: "19:15", act: "Slow Signal", where: "Stage 03 / Pier", mark: 2 },
  { time: "20:30", act: "Kant", where: "Stage 02 / Concrete", mark: 1 },
  { time: "21:30", act: "Drift Index", where: "Stage 02 / Concrete", mark: 1 },
  { time: "23:40", act: "Aural State", where: "Stage 01 / Main", mark: 0 },
  { time: "02:00", act: "Low Orbit", where: "Stage 01 / Main", mark: 0 },
  { time: "04:00", act: "Curfew / last ferry 04:20", where: "Exit", mark: 3 },
] as const;

export default function Page() {
  return (
    <main className="site">
      <div className="shell">
        <header className="masthead">
          <a className="masthead__brand" href="#top" aria-label="FREQUENCY home">
            FREQUENCY<span>07</span>
          </a>
          <div className="masthead__meta">
            <span className="eyebrow">19.07.2026</span>
            <span className="eyebrow">Maasvlakte / Rotterdam</span>
          </div>
        </header>
      </div>

      <section className="hero shell" id="top">
        <div className="hero__top">
          <span className="eyebrow">Seventh edition / one night only</span>
          <span className="eyebrow">18 acts / 3 stages / 10 hours</span>
        </div>

        <div className="hero__grid">
          <div className="hero__copy">
            <TextReveal
              as="h1"
              className="hero__title"
              text="THREE STAGES. ONE SIGNAL."
              split="words"
              mode="inView"
              stagger={80}
              duration={760}
            />
            <div className="hero__foot">
              <p className="hero__lead">
                FREQUENCY 07 runs 18:00 to 04:00 on the Maasvlakte pier in
                Rotterdam. Eighteen acts move between the Main field, the
                Concrete room and the Pier stage. No overlap, no re-entry after
                01:00.
              </p>
              <a className="button" href="#lineup">
                See the running order <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>

          <div className="hero__edition" aria-hidden="true">
            <span className="hero__edition-num">07</span>
            <span className="hero__edition-rule" />
            <span className="hero__edition-label">
              ROTTERDAM
              <br />
              PIER 03
            </span>
            <svg className="hero__edition-dots" viewBox="0 0 120 120" aria-hidden="true">
              {Array.from({ length: 64 }, (_, i) => (
                <circle
                  key={i}
                  cx={8 + (i % 8) * 15}
                  cy={8 + Math.floor(i / 8) * 15}
                  r="2.6"
                  fill="var(--paper)"
                />
              ))}
            </svg>
          </div>
        </div>

        <HeroEqualizer />

        <div className="hero__cue">
          <span>Scroll to move through the stages</span>
          <span className="hero__cue-line" aria-hidden="true" />
        </div>
      </section>

      <div className="band shell">
        <span>07 / 19.07.2026</span>
        <span>18 ACTS</span>
        <span>3 STAGES</span>
        <span>18:00 — 04:00</span>
      </div>

      <StageSequence />

      <section className="lineup" id="lineup">
        <div className="shell">
          <div className="section-head">
            <span className="eyebrow">03 / Lineup</span>
            <Reveal
              as="h2"
              className="section-title"
              variant="up"
              duration={800}
              threshold={0.08}
            >
              Heads of the bill.
            </Reveal>
            <p className="section-head__note">
              One act from each stage: the live closer on the Main field, the
              warehouse set under the pier, and the sunset opening at the end
              of it. Set times are exact; the gates are not flexible.
            </p>
          </div>

          <div className="lineup__plates">
            <div className="plate-grid">
              {ACTS.map((act, index) => (
                <ImageReveal
                  key={act.initials}
                  className="plate-wrap"
                  direction={index === 1 ? "right" : "up"}
                  delay={index * 120}
                  duration={900}
                >
                  <article className="plate">
                    <div className="plate__art">
                      <PosterArt variant={index as 0 | 1 | 2} />
                    </div>
                    <div className="plate__info">
                      <span className="plate__index">{act.stage}</span>
                      <p className="plate__name">{act.name}</p>
                      <div className="plate__meta">
                        <span className="plate__role">{act.role}</span>
                        <span className="plate__time">{act.time}</span>
                      </div>
                    </div>
                  </article>
                </ImageReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="schedule" id="schedule">
        <div className="shell">
          <div className="section-head section-head--split">
            <div>
              <span className="eyebrow">04 / Running order</span>
              <Reveal as="h2" className="section-title" variant="up" threshold={0.08}>
                The night, by the hour.
              </Reveal>
            </div>
            <p className="section-head__note">
              Maasvlakte Pier 3, 3221 AA Rotterdam. Gate 4 closes at 23:00.
              Last ferry leaves at 04:20. Bring a printed ticket; there is no
              signal at the pier.
            </p>
          </div>

          <ul className="schedule-list">
            {SCHEDULE.map((entry) => (
              <li key={entry.time}>
                <span className="schedule-list__time">{entry.time}</span>
                <span className="schedule-list__act">
                  <i
                    className={`schedule-list__mark schedule-list__mark--${entry.mark}`}
                    aria-hidden="true"
                  />
                  {entry.act}
                </span>
                <span className="schedule-list__where">{entry.where}</span>
              </li>
            ))}
          </ul>

          <div className="close__foot">
            <a
              className="button button--accent"
              href="mailto:tickets@frequencyfest.nl?subject=FREQUENCY%2007%20pass"
            >
              Get the 07 pass <span aria-hidden="true">↗</span>
            </a>
            <span className="eyebrow">FREQUENCY / 07 / ONE NIGHT</span>
          </div>
        </div>
      </section>

      <footer className="site-footer shell">
        <div className="site-footer__brand">
          <span>FREQUENCY · Maasvlakte, Rotterdam</span>
          <span>19 July 2026 · 18:00 — 04:00</span>
        </div>
        <div className="site-footer__credit">
          <span>Original art and code · Built with Motion Commons.</span>
          <nav className="site-footer__links" aria-label="Project links">
            <a href="https://ramezhany.github.io/motion-commons/">Index ↗</a>
            <a href="https://github.com/RamezHany/motion-commons">GitHub ↗</a>
            <a href="https://github.com/sponsors/RamezHany">Sponsor ↗</a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
