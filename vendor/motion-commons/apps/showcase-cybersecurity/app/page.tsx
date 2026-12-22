import { ImageReveal, Parallax, Reveal, TextReveal } from "@motion-commons/motion";
import { ChainMark } from "./components/chain-marks";
import { HeroMark } from "./components/hero-mark";
import { PlateArt } from "./components/plate-art";
import { ShieldSequence } from "./components/shield-sequence";
import { ThreatCounter } from "./components/threat-counter";

const FACTS = [
  { value: "02", label: "RESPONSE TEAMS" },
  { value: "24/7", label: "MONITORING" },
  { value: "90s", label: "TRIAGE" },
  { value: "140", label: "COUNTRIES" },
];

const PLATES = [
  {
    number: "01",
    title: "INGEST",
    art: "ingest" as const,
    detail:
      "Endpoints, identities and cloud control planes arrive in one stream. Four million events an hour are normalised before a person sees any of them.",
    meta: "EDGE → COLLECTOR → QUEUE",
  },
  {
    number: "02",
    title: "DECIDE",
    art: "decide" as const,
    detail:
      "Correlation reduces the queue to the few events that need judgement. An analyst owns each one inside ninety seconds, with the evidence attached.",
    meta: "CORRELATE → RANK → OWN",
  },
  {
    number: "03",
    title: "MOVE",
    art: "move" as const,
    detail:
      "A standing team isolates, contains and hands back. Every action is written into the client's own system of record, not a private report.",
    meta: "CONTAIN → VERIFY → RELEASE",
  },
];

const TERMS = [
  {
    key: "MONITORING",
    value: "24/7/365",
    detail: "Two follow-the-sun desks. No overnight voicemail, no on-call gamble.",
  },
  {
    key: "FIRST TRIAGE",
    value: "90 seconds",
    detail: "A named analyst owns the alert before any escalation begins.",
  },
  {
    key: "FIELD TEAMS",
    value: "02 standing",
    detail: "On site within four hours in the major metros we serve.",
  },
  {
    key: "COVERAGE",
    value: "140 countries",
    detail: "Local counsel and forensic partners on call in every region.",
  },
];

export default function Page() {
  return (
    <main className="site">
      <div className="shell">
        <header className="masthead">
          <a className="masthead__brand" href="#top" aria-label="LOCK / 02 home">
            LOCK<span>/02</span>
          </a>
          <div className="masthead__meta">
            <span className="eyebrow">Security operations</span>
            <span className="eyebrow">Desk open 24/7/365</span>
          </div>
        </header>
      </div>

      <section className="hero shell" id="top">
        <div className="hero__top">
          <span className="eyebrow">Monitoring / response / 140 countries</span>
          <span className="eyebrow">Zurich · Singapore · since 2014</span>
        </div>

        <div className="hero__stage">
          <TextReveal
            as="h1"
            className="hero__title"
            text="NOTHING GETS THROUGH UNSEEN."
            split="words"
            mode="inView"
            stagger={90}
            duration={820}
          />

          <Reveal className="hero__art" variant="fade" delay={180} duration={900}>
            <HeroMark />
          </Reveal>

          <div className="hero__foot">
            <Reveal as="p" className="hero__lead" variant="up" delay={240}>
              LOCK / 02 runs monitoring and response for organisations in 140
              countries. Two standing teams, one analyst on every alert, ninety
              seconds to first triage.
            </Reveal>
            <Reveal variant="up" delay={360}>
              <a className="button" href="#shield">
                Enter the shield <span aria-hidden="true">↓</span>
              </a>
            </Reveal>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll to move through the layers</span>
          <span className="hero__cue-line" aria-hidden="true" />
        </div>
      </section>

      <div className="band shell">
        {FACTS.map((fact) => (
          <div className="band__cell" key={fact.label}>
            <span className="band__value">{fact.value}</span>
            <span className="eyebrow">{fact.label}</span>
          </div>
        ))}
      </div>

      <ShieldSequence />
      <ThreatCounter />

      <section className="desk" id="desk">
        <div className="shell">
          <div className="section-head">
            <span className="eyebrow">04 / Inside the desk</span>
            <Reveal as="h2" className="section-title" variant="up" duration={800}>
              A short chain. No gaps.
            </Reveal>
            <p className="section-head__note">
              The work is deliberately small at each step. Fewer hand-offs mean
              less to lose in the ninety seconds that matter.
            </p>
          </div>

          <div className="desk__plates">
            <Parallax className="desk__watermark" distance={180} axis="y" reverse>
              <span>02</span>
            </Parallax>

            <div className="chain" aria-hidden="true">
              {PLATES.map((plate, index) => (
                <div className="chain__step" key={plate.number}>
                  <div className="chain__icon">
                    <ChainMark kind={plate.art} />
                  </div>
                  <div className="chain__copy">
                    <span className="eyebrow">{plate.number}</span>
                    <span className="chain__name">{plate.title}</span>
                  </div>
                  {index < PLATES.length - 1 ? (
                    <span className="chain__link" />
                  ) : null}
                </div>
              ))}
            </div>

            <div className="plate-grid">
              {PLATES.map((plate, index) => (
                <ImageReveal
                  key={plate.number}
                  className="plate-wrap"
                  direction={index === 1 ? "right" : "up"}
                  duration={900}
                  delay={index * 140}
                >
                  <article className="plate">
                    <div className="plate__top">
                      <span className="eyebrow">
                        {plate.number} / {plate.title}
                      </span>
                      <span className="plate__dot" aria-hidden="true" />
                    </div>
                    <div className="plate__art" aria-hidden="true">
                      <PlateArt kind={plate.art} />
                    </div>
                    <div className="plate__foot">
                      <p>{plate.detail}</p>
                      <span className="plate__meta">{plate.meta}</span>
                    </div>
                  </article>
                </ImageReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="terms" id="terms">
        <div className="shell">
          <div className="section-head section-head--split">
            <div>
              <span className="eyebrow">05 / The commitment</span>
              <Reveal as="h2" className="section-title" variant="up">
                Written down, then kept.
              </Reveal>
            </div>
            <p className="section-head__note">
              These four lines are in every agreement. They are measured monthly
              and reviewed with your team, not ours.
            </p>
          </div>

          <ul className="terms__list">
            {TERMS.map((term) => (
              <li key={term.key}>
                <span className="eyebrow">{term.key}</span>
                <span className="terms__value">{term.value}</span>
                <span className="terms__detail">{term.detail}</span>
              </li>
            ))}
          </ul>

          <div className="close">
            <Reveal as="h2" className="close__title" variant="up">
              Tell us what you cannot afford to lose.
            </Reveal>
            <div className="close__foot">
              <a
                className="button button--accent"
                href="mailto:brief@lock02.security?subject=LOCK%2002%20briefing"
              >
                Request a briefing <span aria-hidden="true">↗</span>
              </a>
              <span className="eyebrow">LOCK / 02 / 140 COUNTRIES</span>
            </div>
          </div>
        </div>
      </section>

      <footer className="site-footer shell">
        <div className="site-footer__brand">
          <span>LOCK / 02 · Zurich · Singapore</span>
          <span>Monitoring 24/7 · Response in 90 seconds</span>
        </div>
        <div className="site-footer__credit">
          <span>Original vector drawings</span>
          <nav className="site-footer__links" aria-label="Library links">
            <a href="https://ramezhany.github.io/motion-commons/">
              Motion Commons index
            </a>
            <a href="https://github.com/RamezHany/motion-commons">GitHub</a>
            <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
