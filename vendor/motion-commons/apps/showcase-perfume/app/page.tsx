import { Reveal, TextReveal } from "@motion-commons/motion";
import { HeroFlacon } from "./components/drawings";
import { ScentPyramid } from "./components/scent-pyramid";
import { FlaconPlates } from "./components/flacon-plates";

const specification = [
  ["HOUSE", "NOIR / 07 — perfume, compounded in small lots"],
  ["CONCENTRATION", "22% — eau de parfum, one strength only"],
  ["VOLUME", "50 ml — heavy clear glass, hand-filled"],
  ["NOTES", "Bergamot / iris / cedar"],
  ["DRY DOWN", "Twelve hours, measured on skin"],
  ["BATCH", "07 — 200 bottles, stamped at the neck"],
  ["MACERATION", "Six weeks, filtered once, never chilled"],
];

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="Noir / 07, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>NOIR / 07</span>
          </a>
          <span className="hero__meta">Perfume house / Est. 2019</span>
          <span className="hero__meta">Seven batches a year</span>
        </header>

        <div className="hero__body">
          <div className="hero__copy">
            <p className="hero__kicker">Batch 07 — now filling</p>
            <h1 className="hero__title">
              <TextReveal as="span" className="hero__word" text="NOIR" split="chars" stagger={65} />
              <TextReveal
                as="span"
                className="hero__word hero__word--secondary"
                text="/ 07"
                split="chars"
                stagger={75}
              />
            </h1>

            <Reveal as="p" className="hero__statement" variant="clip" delay={280}>
              Bergamot first. Iris at the centre. Cedar when the room goes quiet.
            </Reveal>

            <div className="hero__foot">
              <p className="hero__lead">
                A perfume built in three movements and compounded in batches of 200. Every
                flacon is macerated for six weeks, filtered once, and filled by hand. The
                batch number is stamped on the neck.
              </p>
              <a className="button" href="#pyramid">
                Follow the pyramid <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>

          <Reveal className="hero__art" variant="right" delay={160}>
            <HeroFlacon />
          </Reveal>
        </div>

        <div className="hero__cue">
          <span>Scroll / Top → Heart → Base</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="intro" id="house">
        <span className="eyebrow">01 / House</span>
        <div className="intro__body">
          <Reveal as="h2" className="intro__title" variant="up">
            We make seven perfumes a year. <em>Each one is numbered.</em>
          </Reveal>
          <div className="intro__copy">
            <Reveal as="p" variant="up" delay={90}>
              There is no house signature and no seasonal collection. A batch is opened,
              compounded, macerated, and bottled until it is gone. Then the number retires
              for good.
            </Reveal>
            <Reveal as="p" variant="up" delay={180}>
              Number 07 is an iris perfume with a cold opening. It was pressed in March,
              rested until late April, and filled in May. The next batch will not smell like
              this one.
            </Reveal>
          </div>
        </div>
      </section>

      <section className="chapter" id="pyramid">
        <header className="chapter__head">
          <span className="eyebrow">02 / Pyramid</span>
          <div>
            <h2>Three movements.<br />Twelve hours.</h2>
            <p>
              Scroll through the dry-down of batch 07. The top note breaks first, the iris
              holds the middle, and the cedar stays long after the room has settled.
            </p>
          </div>
        </header>
        <ScentPyramid />
      </section>

      <section className="story" id="object">
        <header className="story__head">
          <span className="eyebrow">03 / Object</span>
          <div>
            <h2>Made to be held.</h2>
            <p>
              A bottle with no decoration on the outside and the entire formula on the
              inside. What you see is glass, a cap, and a number.
            </p>
          </div>
        </header>
        <FlaconPlates />
      </section>

      <section className="spec" id="specification">
        <header className="spec__head">
          <span className="eyebrow">04 / Specification</span>
          <h2>The whole of it, in seven lines.</h2>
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
          <h2>Batch 07 is filling now.</h2>
          <div className="endcap__side">
            <p>
              Two hundred flacons, numbered by hand. When the run is gone, the formula is
              retired — there is no second pressing of 07.
            </p>
            <span className="button button--accent" role="link" aria-disabled="true" data-demo-cta>
              Request an allocation <span aria-hidden="true">↗</span>
            </span><span className="demo-note">Demo — not bookable</span>
          </div>
        </div>

        <footer className="footer">
          <span>NOIR / 07 — PERFUME HOUSE</span>
          <span className="footer__credit">
            Original vector drawings —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Motion Commons index</a> ·{" "}
            <a href="https://github.com/ramezhany/motion-commons">GitHub</a> ·{" "}
            <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
          <span>BERGAMOT · IRIS · CEDAR / 22% / 50 ML</span>
        </footer>
      </section>
    </main>
  );
}
