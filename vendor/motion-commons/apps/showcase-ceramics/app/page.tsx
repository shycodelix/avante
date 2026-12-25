import { Reveal, TextReveal } from "@motion-commons/motion";
import { ThrowingStages } from "./components/throwing-stages";
import { VesselPlates } from "./components/vessel-plates";

const specification = [
  ["CLAY", "Stoneware with a coarse grog, fired to 1240°C."],
  ["FORMS", "09 — numbered, thrown on the wheel, never cast."],
  ["KILN", "Two weeks per cycle: load, fire, cool, unload."],
  ["FIRINGS", "Four a year, around 40 pieces in each."],
  ["GLAZE", "Ash, iron and slip, mixed in the workshop."],
  ["FOOT", "Left unglazed and sanded smooth by hand."],
  ["MARK", "Form number and firing number pressed under the base."],
  ["SIZE", "Ø 90–180 mm, depending on the form."],
];

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="Clay / 09, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>CLAY / 09</span>
          </a>
          <span className="hero__meta">Ceramics studio / Est. 2018</span>
          <span className="hero__meta">Nine forms, four firings a year</span>
        </header>

        <div className="hero__body">
          <p className="hero__kicker">Form 09 — out of the kiln</p>
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__word" text="CLAY" split="chars" stagger={70} />
            <TextReveal
              as="span"
              className="hero__word hero__word--accent"
              text="/ 09"
              split="chars"
              stagger={80}
            />
          </h1>

          <Reveal as="p" className="hero__statement" variant="clip" delay={260}>
            Nine forms. Two weeks in the kiln. Nothing made twice the same.
          </Reveal>

          <div className="hero__foot">
            <p className="hero__lead">
              We throw stoneware in small batches and fire it slowly. Every piece is
              numbered under the base, so you know which form it is and which firing it
              came out of.
            </p>
            <a className="button" href="#throwing">
              Enter the workshop <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll / Centre → Pull → Trim</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="intro" id="workshop">
        <span className="eyebrow">01 / Workshop</span>
        <div className="intro__body">
          <Reveal as="h2" className="intro__title" variant="up">
            Nine forms, <em>thrown one at a time.</em>
          </Reveal>
          <div className="intro__copy">
            <Reveal as="p" variant="up" delay={90}>
              Nothing here is cast from a mould. Each form starts as a weighed lump of
              stoneware, is centred on the wheel, opened, pulled up and left to dry to
              leather-hard before the foot is trimmed.
            </Reveal>
            <Reveal as="p" variant="up" delay={180}>
              Four firings a year, roughly forty pieces in each. The kiln is loaded over
              three days, fired slowly, then left closed until it cools. Two weeks later
              we unload and number the bases.
            </Reveal>
          </div>
        </div>
      </section>

      <section className="chapter" id="throwing">
        <header className="chapter__head">
          <span className="eyebrow">02 / Throwing</span>
          <div>
            <h2>One lump, three moves.</h2>
            <p>
              Follow a single piece through the wheel. Scroll to centre the clay, pull the
              wall up, then trim the foot once it is firm enough to hold a tool.
            </p>
          </div>
        </header>
        <ThrowingStages />
      </section>

      <section className="story" id="forms">
        <header className="story__head">
          <span className="eyebrow">03 / Forms</span>
          <div>
            <h2>Three of the nine.</h2>
            <p>
              The collection is small on purpose. A form stays in the range until it no
              longer earns its place; the number does not change when the clay batch does.
            </p>
          </div>
        </header>
        <VesselPlates />
      </section>

      <section className="spec" id="specification">
        <header className="spec__head">
          <span className="eyebrow">04 / Specification</span>
          <h2>What the base of each piece tells you.</h2>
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
          <h2>Form 09 is cooling now.</h2>
          <div className="endcap__side">
            <p>
              A firing holds about forty pieces. When the kiln opens we number every base,
              check every foot, and write the list of what made it through.
            </p>
            <span className="button button--accent" role="link" aria-disabled="true" data-demo-cta>
              Ask for the firing list <span aria-hidden="true">↗</span>
            </span><span className="demo-note">Demo — not bookable</span>
          </div>
        </div>

        <footer className="footer">
          <span>CLAY / 09 — Ceramics studio</span>
          <span className="footer__credit">
            Original workshop drawings —{" "}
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
