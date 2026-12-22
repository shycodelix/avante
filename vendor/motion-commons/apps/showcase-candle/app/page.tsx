import { Reveal, TextReveal } from "@motion-commons/motion";
import { BurnStudy } from "./components/burn-study";
import { WaxLayers } from "./components/wax-layers";
import { PourPlates } from "./components/pour-plates";
import { HeroCandle, PourDiagram } from "./components/candle-art";

const specification = [
  ["WAX", "Soy blend, 220 g. No paraffin, no dye."],
  ["BURN", "45 hours in a draft-free room, wick trimmed to 5 mm."],
  ["WICK", "Cotton, hand-centred in every jar."],
  ["SCENTS", "06 — cedar smoke, fig leaf, salt vetiver, black tea, bergamot rind, amber ash."],
  ["DOSE", "8% fragrance oil, mixed into the wax at 62°C."],
  ["CURE", "Ten days, covered, before a label goes on."],
  ["POUR", "120 jars per batch, numbered by hand."],
  ["VESSEL", "Matte ivory glass, 85 mm across, made to be kept."],
] as const;

const HERO_STATS = [
  ["BURN", "45 HRS"],
  ["WAX", "220 G"],
  ["SCENTS", "06"],
  ["POUR", "120 JARS"],
] as const;

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="Wick / 06, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>WICK / 06</span>
          </a>
          <span className="hero__meta">Candle studio / Est. 2021</span>
          <span className="hero__meta">Six scents, no seasons</span>
        </header>

        <div className="hero__body">
          <div className="hero__copy">
            <p className="hero__kicker">Batch 06 — pouring now</p>
            <h1 className="hero__title">
              <TextReveal as="span" className="hero__word" text="WICK" split="chars" stagger={70} />
              <TextReveal
                as="span"
                className="hero__word hero__word--accent"
                text="/ 06"
                split="chars"
                stagger={80}
              />
            </h1>

            <Reveal as="p" className="hero__statement" variant="clip" delay={260}>
              Six scents. One flame. Forty-five hours of light.
            </Reveal>

            <dl className="hero__stats">
              {HERO_STATS.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>

            <div className="hero__foot">
              <p className="hero__lead">
                We pour soy blend candles by hand, six scents at a time. Every jar is
                hand-wicked, cured for ten days, and stamped with the number of the pour it
                came from.
              </p>
              <a className="button" href="#burn">
                Follow the burn <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>

          <div className="hero__art">
            <HeroCandle />
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll / Flame → Wax → Scent</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="intro" id="studio">
        <span className="eyebrow">01 / Studio</span>
        <div className="intro__body">
          <Reveal as="h2" className="intro__title" variant="up">
            We make six scents, <em>and keep making them.</em>
          </Reveal>
          <div className="intro__copy">
            <Reveal as="p" variant="up" delay={90}>
              A pour is 120 jars. We warm the soy blend, add fragrance at eight percent,
              and let each batch rest for ten days before a single label goes on. The
              number is pressed into the wax by hand.
            </Reveal>
            <Reveal as="p" variant="up" delay={180}>
              Number 06 is the current pour. It is not limited and it is not a seasonal
              edition. When the 120 jars are gone, we mix the same formula again and call
              it 06 once more.
            </Reveal>
          </div>
        </div>
        <div className="intro__diagram">
          <PourDiagram />
        </div>
      </section>

      <section className="chapter" id="burn">
        <header className="chapter__head">
          <span className="eyebrow">02 / The Burn</span>
          <div>
            <h2>Forty-five hours, measured.</h2>
            <p>
              Scroll to burn a jar from first light to the last centimetre of wax. The
              flame leans, the pool reaches the edge, and the counter keeps time.
            </p>
          </div>
        </header>
        <BurnStudy />
      </section>

      <section className="chapter" id="anatomy">
        <header className="chapter__head">
          <span className="eyebrow">03 / Anatomy</span>
          <div>
            <h2>Three parts. Nothing hidden.</h2>
            <p>
              A candle is wax, wick and scent. Move through a number 06 jar and see what
              each layer is made of, and what it does once the flame is lit.
            </p>
          </div>
        </header>
        <WaxLayers />
      </section>

      <section className="story" id="objects">
        <header className="story__head">
          <span className="eyebrow">04 / Objects</span>
          <div>
            <h2>The jar, the blend, the number.</h2>
            <p>
              Nothing is wrapped in tissue and nothing arrives in a box the size of a
              shoe. What you get is a vessel, a formula, and a batch number you can read.
            </p>
          </div>
        </header>
        <PourPlates />
      </section>

      <section className="spec" id="specification">
        <header className="spec__head">
          <span className="eyebrow">05 / Specification</span>
          <h2>Everything on the label, and a little more.</h2>
        </header>

        <dl className="spec__list">
          {specification.map(([term, value]) => (
            <Reveal className="spec__row" variant="fade" key={term}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </Reveal>
          ))}
        </dl>

        <div className="endcap">
          <h2>Batch 06 is in the curing room.</h2>
          <div className="endcap__side">
            <p>
              One hundred and twenty jars, ten days of rest, and a number stamped while
              the wax is still soft. The next pour starts when this one is boxed.
            </p>
            <span className="button button--accent" role="link" aria-disabled="true" data-demo-cta>
              Ask for a jar <span aria-hidden="true">↗</span>
            </span><span className="demo-note">Demo — not bookable</span>
          </div>
        </div>

        <footer className="footer">
          <span>WICK / 06 — Candle studio</span>
          <span>06 SCENTS · 45 HOURS · SOY BLEND · BATCH POURS</span>
        </footer>
        <div className="credit">
          <span>
            Original art, copy and code — no borrowed assets. Built with Motion Commons.
          </span>
          <nav aria-label="Project links">
            <a href="https://ramezhany.github.io/motion-commons/">
              Motion Commons index ↗
            </a>
            <a href="https://github.com/ramezhany/motion-commons">GitHub ↗</a>
            <a href="https://github.com/sponsors/ramezhany">Sponsor ↗</a>
          </nav>
        </div>
      </section>
    </main>
  );
}
