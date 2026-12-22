import { Reveal, TextReveal } from "@motion-commons/motion";
import { BrewStages } from "./components/brew-stages";
import { CanLabels } from "./components/can-labels";

const ledger = [
  ["BEERS", "4 core beers, poured all year"],
  ["FERMENT", "18h ferment at 18°C"],
  ["TANKS", "24 tanks, all in rotation"],
  ["TAPROOM", "Taproom 16:00, every day"],
  ["CAN", "330 ml, sold in fours"],
  ["GRAIN", "Pale, wheat, Munich, roast"],
];

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="Yeast / 4, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>YEAST / 4</span>
          </a>
          <span className="hero__meta">Craft brewery / Est. 2017</span>
          <span className="hero__meta">Taproom 16:00</span>
        </header>

        <div className="hero__body">
          <p className="hero__kicker">Batch 004 — always on</p>
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__word" text="YEAST" split="chars" stagger={70} />
            <TextReveal
              as="span"
              className="hero__word hero__word--secondary"
              text="/ 4"
              split="chars"
              stagger={90}
            />
          </h1>

          <Reveal as="p" className="hero__statement" variant="clip" delay={260}>
            Four beers. An 18h ferment. A room that opens at four.
          </Reveal>

          <div className="hero__foot">
            <p className="hero__lead">
              We keep 4 core beers on at all times and turn 24 tanks to make them. The
              ferment runs 18 hours at 18°C, cans are filled the next morning, and the
              taproom opens at 16:00. Nothing seasonal, nothing numbered twice.
            </p>
            <a className="button" href="#brew">
              Follow the brew <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll / Mash → Boil → Ferment</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="house" id="house">
        <span className="eyebrow">01 / Brewery</span>
        <div className="house__body">
          <Reveal as="h2" className="house__title" variant="up">
            Nothing seasonal. <em>Nothing hidden.</em>
          </Reveal>
          <div className="house__copy">
            <Reveal as="p" variant="up" delay={90}>
              Four beers, the same four every week. Each one is brewed in the same room,
              on the same kit, by the same three people. If a beer changes, the recipe
              changes — not the label.
            </Reveal>
            <Reveal as="p" variant="up" delay={180}>
              The floor holds 24 tanks. A batch spends 18 hours in one of them at 18°C,
              then moves cold to the canning line. The taproom door turns at 16:00 and
              the first pour is always from a fresh tank.
            </Reveal>
          </div>
          <Reveal className="house__tanks" variant="fade" delay={120}>
            <div className="tank-row" aria-hidden="true">
              {Array.from({ length: 24 }, (_, index) => (
                <i key={index} />
              ))}
            </div>
            <div className="house__tanks-caption">
              <span>24 TANKS / 4 BEERS</span>
              <span>ALL IN USE</span>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="chapter" id="brew">
        <header className="chapter__head">
          <span className="eyebrow">02 / The brew</span>
          <div>
            <h2>Mash. Boil. Ferment.</h2>
            <p>
              One day, three stages, 18 hours in the tank. Scroll to move the batch
              through the brewhouse and watch each vessel take its turn.
            </p>
          </div>
        </header>
        <BrewStages />
      </section>

      <section className="story" id="beers">
        <header className="story__head">
          <span className="eyebrow">03 / The four</span>
          <div>
            <h2>Four cans. No seasonals.</h2>
            <p>
              The whole range fits on one shelf. Each label states the style, strength
              and bitterness; the rest is on the can or nowhere.
            </p>
          </div>
        </header>
        <CanLabels />
      </section>

      <section className="spec" id="specification">
        <header className="spec__head">
          <span className="eyebrow">04 / The details</span>
          <h2>Everything, in six lines.</h2>
        </header>

        <dl className="spec__list">
          {ledger.map(([term, value]) => (
            <Reveal className="spec__row" variant="fade" key={term}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </Reveal>
          ))}
        </dl>

        <div className="endcap">
          <h2>
            4 core beers.
            <br />
            Door at 16:00.
          </h2>
          <div className="endcap__side">
            <p>
              Stand at the bar and the four are always within reach. Ask for a tank
              tour and we will walk the floor from mash tun to cold room before the
              evening rush.
            </p>
            <span className="button button--accent" role="link" aria-disabled="true" data-demo-cta>
              Book a taproom table <span aria-hidden="true">↗</span>
            </span><span className="demo-note">Demo — not bookable</span>
          </div>
        </div>

        <footer className="footer">
          <div className="footer__brand">
            <span>YEAST / 4 — Craft brewery</span>
            <span>4 beers · 18h ferment · 24 tanks · Taproom 16:00</span>
          </div>
          <div className="footer__credit">
            <span>Original art and code · Built with Motion Commons.</span>
            <nav className="footer__links" aria-label="Project links">
              <a href="https://ramezhany.github.io/motion-commons/">Index ↗</a>
              <a href="https://github.com/RamezHany/motion-commons">GitHub ↗</a>
              <a href="https://github.com/sponsors/RamezHany">Sponsor ↗</a>
            </nav>
          </div>
        </footer>
      </section>
    </main>
  );
}
