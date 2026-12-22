import { Reveal, TextReveal } from "@motion-commons/motion";
import { FormulaBalance } from "./components/formula-balance";
import { RoutinePlates } from "./components/routine-plates";
import {
  DropperBottle,
  LabGrid,
  StepMark,
} from "./components/skincare-art";

const routine = [
  {
    step: "01",
    name: "CLEANSE",
    time: "60 SECONDS",
    detail: "Lukewarm water, a soft cloth, no scrub. Pat dry and leave the skin slightly damp.",
    mark: "cleanse" as const,
  },
  {
    step: "02",
    name: "TREAT",
    time: "60 SECONDS",
    detail: "Four drops of serum, pressed in with the flat of the hand. Wait before layering.",
    mark: "treat" as const,
  },
  {
    step: "03",
    name: "SEAL",
    time: "30 SECONDS",
    detail: "A pea-sized layer of cream. In the morning, finish with broad-spectrum SPF 30.",
    mark: "seal" as const,
  },
];

const ingredients = [
  ["AQUA", "BASE / 76%"],
  ["GLYCERIN", "HUMECTANT / 7%"],
  ["NIACINAMIDE", "ACTIVE / 10%"],
  ["PANTHENOL", "ACTIVE / 5%"],
  ["BETA-GLUCAN", "ACTIVE / 2%"],
  ["ZINC PCA", "ACTIVE / 1%"],
  ["SODIUM HYALURONATE", "HUMECTANT / 0.5%"],
  ["TOCOPHEROL", "STABILISER / 0.2%"],
];

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <LabGrid className="hero__grid" />

        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="Skin / 04, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>SKIN / 04</span>
          </a>
          <span className="hero__meta">Skincare lab / Est. 2021</span>
          <span className="hero__meta">One formula at a time</span>
        </header>

        <div className="hero__body">
          <div className="hero__copy">
            <p className="hero__kicker">Batch 04-11 — formula locked</p>
            <h1 className="hero__title">
              <TextReveal as="span" className="hero__word" text="SKIN" split="chars" stagger={70} />
              <TextReveal
                as="span"
                className="hero__word hero__word--secondary"
                text="/ 04"
                split="chars"
                stagger={80}
              />
            </h1>

            <Reveal as="p" className="hero__statement" variant="clip" delay={260}>
              Correct the balance. Then leave it alone.
            </Reveal>

            <div className="hero__foot">
              <p className="hero__lead">
                Three products, one pH, and no fragrance. We make a single formula, publish
                every active percentage, and stop at 5.2. A supply lasts thirty days.
              </p>
              <a className="button" href="#formula">
                Read the formula <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>

          <div className="hero__figure">
            <div className="hero__figure-top">
              <span>FIG. 01</span>
              <span>BATCH 04-A</span>
            </div>
            <DropperBottle className="hero__vessel" />
            <div className="hero__figure-foot">
              <span>30 ML / GLASS</span>
              <span>pH 5.2</span>
            </div>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll / Formula → Routine → Supply</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="intro" id="lab">
        <span className="eyebrow">01 / Lab</span>
        <div className="intro__body">
          <Reveal as="h2" className="intro__title" variant="up">
            One formula. <em>Four actives.</em> Nothing else to remember.
          </Reveal>
          <div className="intro__copy">
            <Reveal as="p" variant="up" delay={90}>
              We do not release seasonal variants. Batch 04-11 is mixed in 40-litre vessels,
              rested for 48 hours, then filled into three containers: serum, cream, and
              mask.
            </Reveal>
            <Reveal as="p" variant="up" delay={180}>
              Every percentage on this page is the percentage in the bottle. The pH is
              measured at fill and again six weeks later. If it moves, the batch does not
              ship.
            </Reveal>
          </div>
        </div>
      </section>

      <section className="chapter" id="formula">
        <header className="chapter__head">
          <span className="eyebrow">02 / Formula</span>
          <div>
            <h2>Balance, made visible.</h2>
            <p>
              Scroll to bring the formula into range. The dial tracks the index while each
              active settles at its measured concentration.
            </p>
          </div>
        </header>
        <FormulaBalance />
      </section>

      <section className="story" id="routine-products">
        <header className="story__head">
          <span className="eyebrow">03 / Products</span>
          <div>
            <h2>Three containers.<br />One routine.</h2>
            <p>
              No samples, no miniatures, no twelve-step systems. Each container is labelled
              with its batch and its single job.
            </p>
          </div>
        </header>
        <RoutinePlates />
      </section>

      <section className="sequence" aria-label="The three step routine">
        <div className="sequence__line" aria-hidden="true" />
        <ol className="sequence__steps">
          {routine.map((item) => (
            <li className="sequence__step" key={item.step}>
              <StepMark kind={item.mark} />
              <span className="sequence__label">
                {item.step} / {item.name}
              </span>
              <span className="sequence__time">{item.time}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="details" id="details">
        <header className="details__head">
          <span className="eyebrow">04 / Method</span>
          <h2>Three steps.<br />Two minutes.</h2>
        </header>

        <ol className="steps">
          {routine.map((item) => (
            <Reveal as="li" className="step" variant="left" key={item.step}>
              <span className="step__number">{item.step}</span>
              <span className="step__name">{item.name}</span>
              <span className="step__detail">{item.detail}</span>
              <span className="step__time">{item.time}</span>
            </Reveal>
          ))}
        </ol>

        <div className="composition">
          <div className="composition__head">
            <span className="eyebrow">Ingredient list</span>
            <span className="composition__batch">BATCH 04-11 / FILLED 11.04</span>
          </div>
          <ul className="composition__list">
            {ingredients.map(([name, proportion]) => (
              <Reveal as="li" className="composition__item" variant="fade" key={name}>
                <span>{name}</span>
                <span>{proportion}</span>
              </Reveal>
            ))}
          </ul>
          <div className="data">
            <span>PH 5.2</span>
            <span>FRAGRANCE-FREE</span>
            <span>30-DAY SUPPLY</span>
            <span>40 LITRE BATCH</span>
            <span>48 HOUR REST</span>
          </div>
        </div>

        <div className="endcap">
          <h2>Thirty days.<br />Three steps.</h2>
          <div className="endcap__side">
            <p>
              One supply covers a full skin cycle: serum, cream, and a mask for the days
              that need a reset. No refills, no subscriptions, no extras.
            </p>
            <span className="button button--accent" role="link" aria-disabled="true" data-demo-cta>
              Start the routine <span aria-hidden="true">↗</span>
            </span><span className="demo-note">Demo — not bookable</span>
          </div>
        </div>

        <footer className="footer">
          <span>SKIN / 04 — Skincare lab</span>
          <span className="footer__credit">
            Original vector drawings —{" "}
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
