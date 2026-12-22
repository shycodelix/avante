import { Reveal, TextReveal } from "@motion-commons/motion";
import { PlanScene } from "./components/plan-scene";
import { PlanPlates } from "./components/plan-plates";
import { ScrollLedger } from "./components/scroll-ledger";

export default function Page() {
  return (
    <main className="site" id="top">
      <section className="hero">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="PLAN / 01, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>PLAN / 01</span>
          </a>
          <span className="hero__meta">Real estate studio</span>
          <span className="hero__meta">14 addresses · 2026 completions</span>
        </header>

        <div className="hero__body">
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__line" text="MAKE" split="chars" stagger={58} />
            <TextReveal as="span" className="hero__line" text="ROOM" split="chars" stagger={46} />
            <TextReveal
              as="span"
              className="hero__line hero__line--accent"
              text="FOR LIFE."
              split="chars"
              stagger={34}
            />
          </h1>

          <div className="hero__foot">
            <p className="hero__lead">
              We take tired city blocks back to their structure, then draw them again for the
              way people live now. Fourteen addresses. Every home measured before it is sold.
            </p>
            <a className="button" href="#plan">
              Open the drawings <span aria-hidden="true">↘</span>
            </a>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll / Site → Section → Elevation</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="premise" id="premise">
        <span className="eyebrow">01 / Premise</span>
        <div className="premise__body">
          <h2>
            No renders.
            <br />
            Only drawings.
          </h2>
          <div className="premise__columns">
            <Reveal as="p" variant="up" delay={80}>
              The plan is the promise. We publish the measured floor plate, the daylit side, and
              the exact area before anyone reserves a home. What is drawn is what gets built.
            </Reveal>
            <Reveal as="div" className="premise__note" variant="left" delay={180}>
              <span>FOUNDED 2018</span>
              <span>ROTTERDAM / AMSTERDAM</span>
              <span>STRUCTURE KEPT, PLAN REDRAWN</span>
            </Reveal>
          </div>
        </div>
      </section>

      <PlanScene />

      <section className="sheets" id="plan">
        <header className="sheets__head">
          <span className="eyebrow">02 / The set</span>
          <h2>
            Three sheets.
            <br />
            One decision.
          </h2>
          <p>
            Site, section, elevation. Each plate is drawn to scale from survey data taken on the
            building, not from an impression of it. Dimension lines and clear heights stay on the
            sheet.
          </p>
        </header>
        <PlanPlates />
      </section>

      <ScrollLedger />

      <section className="endcap" id="contact">
        <Reveal as="div" className="endcap__inner" variant="up">
          <span className="eyebrow">04 / Begin</span>
          <h2>
            A block is a
            <br />
            long decision.
          </h2>
          <p>Bring us the address. We will bring the survey, the section, and an honest area.</p>
          <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
            Start with a survey <span aria-hidden="true">↗</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </Reveal>
        <footer className="footer">
          <span>PLAN / 01 — Real estate studio</span>
          <span className="footer__credit">
            Original drawings &amp; code · Built with Motion Commons ·{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Index</a>
            {" · "}
            <a href="https://github.com/RamezHany/motion-commons">GitHub</a>
            {" · "}
            <a href="https://github.com/sponsors/RamezHany">Sponsor</a>
          </span>
        </footer>
      </section>
    </main>
  );
}
