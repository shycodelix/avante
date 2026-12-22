import { Reveal, TextReveal } from "@motion-commons/motion";
import { FoldStudy } from "./components/fold-study";
import { ProcessChapters } from "./components/process-chapters";
import { LoafPlates } from "./components/loaf-plates";

export default function Home() {
  return (
    <main className="site">
      <header className="topbar">
        <a className="topbar__brand" href="#top" aria-label="CRUMB / 06, back to top">
          CRUMB <span>/</span> 06
        </a>
        <nav className="topbar__nav" aria-label="Page sections">
          <a href="#method">01 Method</a>
          <a href="#bread">02 Bread</a>
          <a href="#counter">03 Counter</a>
        </nav>
        <p className="topbar__end">North Quay · Est. 2019</p>
      </header>

      <section className="hero" id="top">
        <div className="hero__main">
          <div>
            <p className="kicker">Sourdough bakery — one bake a day</p>
            <TextReveal
              as="h1"
              className="hero__statement"
              text="Six loaves. Every morning. Then we stop."
              split="words"
              stagger={85}
              duration={950}
            />
          </div>
          <div className="hero__rail" aria-hidden="true">
            <span>06:30</span>
            <span>FIRST BAKE</span>
          </div>
        </div>
        <div className="hero__foot">
          <Reveal as="p" className="hero__lede" variant="up" delay={180} threshold={0.08}>
            We keep one starter, bake once, and sell what we baked. If you arrive late, there is no
            second batch waiting in the back.
          </Reveal>
          <Reveal className="hero__cta-wrap" variant="right" delay={280} threshold={0.08}>
            <a className="button" href="#counter">
              Reserve a loaf <span aria-hidden="true">↗</span>
            </a>
          </Reveal>
        </div>
      </section>

      <div className="lead-strip">
        <span className="lead-strip__index">01 / THE RULE</span>
        <p>One dough, four folds, twenty-four hours. The schedule never moves for demand.</p>
        <span className="lead-strip__mark" aria-hidden="true">06</span>
      </div>

      <FoldStudy />

      <ProcessChapters />

      <section className="plates" id="bread" aria-labelledby="bread-title">
        <div className="section-head">
          <p className="section-head__index">04 / THE LOAVES</p>
          <Reveal variant="up" className="section-head__body" threshold={0.08}>
            <h2 className="section-head__title" id="bread-title">
              Three shapes. Same dough.
            </h2>
            <p className="section-head__note">
              Baked at 250°C with steam for the first twenty minutes. Every loaf is cut once, at the
              counter, when you ask for it.
            </p>
          </Reveal>
        </div>
        <LoafPlates />
      </section>

      <section className="counter" id="counter" aria-labelledby="counter-title">
        <div className="counter__top">
          <div>
            <p className="kicker">05 / THE COUNTER</p>
            <h2 className="counter__title" id="counter-title">
              Come early. Leave with bread.
            </h2>
          </div>
          <Reveal variant="clip" className="counter__cta-wrap" threshold={0.08}>
            <span className="button" role="link" aria-disabled="true" data-demo-cta>
              Write to the bakery <span aria-hidden="true">↗</span>
            </span><span className="demo-note">Demo — not bookable</span>
          </Reveal>
        </div>
        <div className="counter__stats">
          <div className="stat">
            <span className="stat__value">06</span>
            <span className="stat__label">LOAVES DAILY</span>
          </div>
          <div className="stat">
            <span className="stat__value">24<small>H</small></span>
            <span className="stat__label">STARTER</span>
          </div>
          <div className="stat">
            <span className="stat__value">06:30</span>
            <span className="stat__label">FIRST BAKE</span>
          </div>
        </div>
        <div className="counter__hours">
          <span>COUNTER HOURS</span>
          <span>THU—SUN / 06:30 UNTIL SOLD OUT</span>
          <span>NORTH QUAY, UNIT 06</span>
        </div>
      </section>

      <footer className="footer">
        <div className="footer__brand">
          <span>CRUMB / 06 — One bake a day</span>
          <span className="footer__credit">
            Built with Motion Commons ·{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Back to index</a>
          </span>
        </div>
        <nav className="footer__links" aria-label="Project links">
          <a href="https://ramezhany.github.io/motion-commons/">Motion Commons</a>
          <a href="https://github.com/RamezHany/motion-commons">GitHub</a>
        </nav>
      </footer>
    </main>
  );
}
