import { Reveal, TextReveal } from "@motion-commons/motion";
import { FacetLight, HeroRing } from "./components/drawings";
import { RingAssembly } from "./components/ring-assembly";
import { StonePlates } from "./components/stone-plates";

const commissionSteps = [
  {
    number: "01",
    name: "SELECT",
    text: "Choose a traced stone. We send the certificate with the setting drawing.",
  },
  {
    number: "02",
    name: "DRAW",
    text: "A scale drawing within 48 hours. One revision is included in the commission.",
  },
  {
    number: "03",
    name: "MAKE",
    text: "Cast in recycled gold, set by hand, polished. Collected on day fourteen.",
  },
] as const;

export default function Home() {
  return (
    <main className="site">
      <header className="topbar">
        <a className="topbar__brand" href="#top" aria-label="AUREL, back to top">
          AUREL
        </a>
        <nav className="topbar__nav" aria-label="Page sections">
          <a href="#setting">01 Setting</a>
          <a href="#stones">02 Stones</a>
          <a href="#commission">03 Commission</a>
        </nav>
        <p className="topbar__end">Made to order · London</p>
      </header>

      <section className="hero" id="top">
        <div className="hero__main">
          <div>
            <p className="kicker">Fine jewellery studio — one commission at a time</p>
            <TextReveal
              as="h1"
              className="hero__statement"
              text="One ring. Fourteen days. Nothing rushed."
              split="words"
              stagger={90}
              duration={950}
            />
          </div>
          <div className="hero__art" aria-hidden="false">
            <HeroRing />
          </div>
        </div>
        <div className="hero__foot">
          <Reveal as="p" className="hero__lede" variant="up" delay={180}>
            Every piece is drawn before it is made. We work in recycled gold, set traced stones by
            hand, and take on one commission at a time.
          </Reveal>
          <Reveal className="hero__cta-wrap" variant="right" delay={280}>
            <a className="button" href="#commission">
              Commission a ring <span aria-hidden="true">↗</span>
            </a>
          </Reveal>
        </div>
      </section>

      <div className="lead-strip">
        <span className="lead-strip__index">01 / THE PRACTICE</span>
        <p>No stock sizes. No duplicates. One drawing, one stone, one maker.</p>
        <span className="lead-strip__mark">
          <strong>14</strong>
          <small>DAYS TO FINISH</small>
        </span>
      </div>

      <div id="setting">
        <RingAssembly />
      </div>

      <section className="plates" id="stones" aria-labelledby="stones-title">
        <div className="section-head">
          <p className="section-head__index">03 / THE STONES</p>
          <Reveal variant="up" className="section-head__body">
            <h2 className="section-head__title" id="stones-title">
              Cut for a hard, clean light.
            </h2>
            <p className="section-head__note">
              Each stone is selected in person and supplied with its certificate. We do not keep a
              shelf of settings waiting to be filled.
            </p>
          </Reveal>
        </div>

        <div className="light-study">
          <FacetLight />
          <p className="light-study__caption">
            Light enters the table, reflects inside the pavilion, and returns to the eye. The
            angles below are the ones we ask every cutter to hold.
          </p>
        </div>

        <StonePlates />
      </section>

      <section className="commission" id="commission" aria-labelledby="commission-title">
        <div className="commission__top">
          <div>
            <p className="kicker">04 / THE COMMISSION</p>
            <h2 className="commission__title" id="commission-title">
              Fourteen days, start to finish.
            </h2>
          </div>
          <Reveal variant="clip" className="commission__cta-wrap">
            <span className="button" role="link" aria-disabled="true" data-demo-cta>
              Begin a commission <span aria-hidden="true">↗</span>
            </span><span className="demo-note">Demo — not bookable</span>
          </Reveal>
        </div>

        <div className="commission__steps">
          {commissionSteps.map((step) => (
            <article className="commission__step" key={step.number}>
              <span className="commission__step-index">{step.number}</span>
              <h3>{step.name}</h3>
              <p>{step.text}</p>
            </article>
          ))}
        </div>

        <div className="commission__facts">
          <div className="fact">
            <span className="fact__value">
              100<small>%</small>
            </span>
            <span className="fact__label">RECYCLED GOLD</span>
          </div>
          <div className="fact">
            <span className="fact__value">0.82</span>
            <span className="fact__label">CT SOLITAIRE</span>
          </div>
          <div className="fact">
            <span className="fact__value">14</span>
            <span className="fact__label">DAYS, MADE TO ORDER</span>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="footer__brand">
          <span>AUREL</span>
          <span>Made to order / London</span>
        </div>
        <div className="footer__credit">
          <span>Original drawings and code · Built with Motion Commons.</span>
          <nav className="footer__links" aria-label="Project links">
            <a href="https://ramezhany.github.io/motion-commons/">Index ↗</a>
            <a href="https://github.com/RamezHany/motion-commons">GitHub ↗</a>
            <a href="https://github.com/sponsors/RamezHany">Sponsor ↗</a>
          </nav>
        </div>
        <span>© 2026</span>
      </footer>
    </main>
  );
}
