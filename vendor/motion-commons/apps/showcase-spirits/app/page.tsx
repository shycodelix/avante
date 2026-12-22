import { Reveal, TextReveal } from "@motion-commons/motion";
import { Distillation } from "./components/distillation";
import { AbvReadout } from "./components/abv-readout";
import { BottlePlates } from "./components/bottle-plates";
import { CaskArt, CopperStill } from "./components/art";

const ledger = [
  ["EXPRESSIONS", "03 expressions, once a year"],
  ["CASK", "8-year cask, first fill"],
  ["STRENGTH", "46% ABV at the cut"],
  ["STILL", "120L still, two runs a week"],
  ["RELEASE", "No. 03 — drawn in 2025"],
  ["BOTTLE", "700 ml, numbered by hand"],
];

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="Distil / 03, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>DISTIL / 03</span>
          </a>
          <span className="hero__meta">Distillery / Est. 2016</span>
          <span className="hero__meta">46% ABV</span>
        </header>

        <div className="hero__body">
          <p className="hero__kicker">Release 03 — drawn from cask 08</p>
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__word" text="DISTIL" split="chars" stagger={70} />
            <TextReveal
              as="span"
              className="hero__word hero__word--secondary"
              text="/ 03"
              split="chars"
              stagger={90}
            />
          </h1>

          <Reveal as="p" className="hero__statement" variant="clip" delay={260}>
            Three expressions. One 120-litre still. Eight years in oak.
          </Reveal>

          <div className="hero__foot">
            <p className="hero__lead">
              We run a 120L still twice a week and release 03 expressions a year. Cask
              08 was filled in 2017 and opened eight years later. The heart of the run
              goes into the bottle at 46% ABV — no water added, nothing filtered out.
            </p>
            <a className="button" href="#columns">
              Follow the run <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll / Wash → Spirit → Cask</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="house" id="house">
        <span className="eyebrow">01 / House</span>
        <div className="house__body">
          <Reveal as="h2" className="house__title" variant="up">
            One still. <em>Three expressions.</em>
          </Reveal>
          <div className="house__copy">
            <Reveal as="p" variant="up" delay={90}>
              A 120L still sits in the middle of the room. We fill it twice a week with
              wash from our own mash, take the heart of the run by nose, and set aside
              everything before and after it. The cut is not a number on a clock.
            </Reveal>
            <Reveal as="p" variant="up" delay={180}>
              Only 03 expressions leave this room each year. Cask 08 spent eight years
              in first-fill oak and lost almost a third of its volume. What remains was
              bottled at 46% ABV, straight from the cask.
            </Reveal>
          </div>
          <Reveal className="house__diagram" variant="fade" delay={120}>
            <div className="house__drawings">
              <CopperStill />
              <CaskArt />
            </div>
            <div className="house__diagram-caption">
              <span>WASH → SPIRIT → CASK</span>
              <span>120 L / 8 YEARS / 46% ABV</span>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="chapter" id="columns">
        <header className="chapter__head">
          <span className="eyebrow">02 / Columns</span>
          <div>
            <h2>Wash. Spirit. Cask.</h2>
            <p>
              The run happens in layers: a wash column, a spirit column, a cold condenser
              and a cask that waits eight years. Scroll to move liquid through them.
            </p>
          </div>
        </header>
        <Distillation />
      </section>

      <section className="cut" id="cut">
        <AbvReadout />
      </section>

      <section className="story" id="bottles">
        <header className="story__head">
          <span className="eyebrow">03 / Expressions</span>
          <div>
            <h2>03 bottles. One room.</h2>
            <p>
              Each expression is a different cut of the same still, filled at 46% ABV.
              The plates state the cask, the strength and the run — nothing else.
            </p>
          </div>
        </header>
        <BottlePlates />
      </section>

      <section className="spec" id="specification">
        <header className="spec__head">
          <span className="eyebrow">04 / The details</span>
          <h2>Six lines, no small print.</h2>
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
            46% ABV.
            <br />
            8 years.
          </h2>
          <div className="endcap__side">
            <p>
              Release 03 is limited to the contents of cask 08. When the last bottle is
              gone, the number is retired — the next expression comes from a different
              cask and a different cut.
            </p>
            <span className="button button--accent" role="link" aria-disabled="true" data-demo-cta>
              Request a bottle <span aria-hidden="true">↗</span>
            </span><span className="demo-note">Demo — not bookable</span>
          </div>
        </div>

        <footer className="footer">
          <span>DISTIL / 03 — Distillery · 03 expressions · 8-year cask · 46% ABV</span>
          <span className="footer__credit">
            Original illustrations —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">
              Motion Commons index
            </a>{" "}
            · <a href="https://github.com/ramezhany/motion-commons">GitHub</a>{" "}
            · <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
        </footer>
      </section>
    </main>
  );
}
