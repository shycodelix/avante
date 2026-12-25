import { Reveal, TextReveal } from "@motion-commons/motion";
import { SteepChapters } from "./components/steep-chapters";
import { SteepTimer } from "./components/steep-timer";
import { TinPlates } from "./components/tin-plates";
import { SealArt } from "./components/steep-art";

const ledger = [
  { value: "12", label: "BLENDS / SINGLE-ESTATE LOTS" },
  { value: "80°C", label: "WATER, RESTED FOUR MINUTES" },
  { value: "3:00", label: "ON THE LEAF" },
  { value: "50 G", label: "LOOSE LEAF PER TIN" },
];

export default function Page() {
  return (
    <main className="tea">
      <section className="hero" id="top">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="STEEP / 12, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>STEEP / 12</span>
          </a>
          <span className="hero__meta">Twelve blends · single-estate lots</span>
          <span className="hero__meta">Canongate, Edinburgh · 2016</span>
        </header>

        <div className="hero__body">
          <span className="eyebrow">A tea house for people who time things</span>
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__line" text="Leaf." split="chars" stagger={45} />
            <TextReveal as="span" className="hero__line" text="Water." split="chars" stagger={45} />
            <TextReveal
              as="span"
              className="hero__line hero__line--accent"
              text="Time."
              split="chars"
              stagger={45}
            />
          </h1>

          <div className="hero__seal">
            <SealArt />
          </div>

          <div className="hero__foot">
            <p className="hero__lead">
              We buy twelve single-estate lots and brew every one the same way: water at
              80°C, three minutes on the leaf. The garden is on the tin. The rest is up to
              you.
            </p>
            <a className="button" href="#chapters">
              Begin the steep <span aria-hidden="true">↘</span>
            </a>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll / Leaf → Water → Cup</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="intro" id="house">
        <span className="eyebrow">01 / The house</span>
        <div className="intro__grid">
          <h2>
            Twelve blends.
            <br />
            No mystery.
          </h2>
          <p>
            We started in 2016 with one shelf and a kettle. Today the shelf holds twelve
            teas, each from a single estate, each bought on its own terms. If a garden has
            a poor year, we say so and we do not buy.
          </p>
          <p>
            Every tin carries the garden, the elevation and the picking date. Twelve
            blends, one temperature, one timer. That is the whole system.
          </p>
        </div>
      </section>

      <section className="chapters" id="chapters">
        <div className="section-head">
          <span className="eyebrow">02 / The method</span>
          <h2>Three things, in order.</h2>
          <p>Scroll to move from the leaf to the water to the cup.</p>
        </div>
        <SteepChapters />
      </section>

      <section className="protocol" id="protocol">
        <div className="protocol__intro">
          <span className="eyebrow">03 / The dial</span>
          <p>One temperature. One timer. Twelve teas.</p>
        </div>
        <SteepTimer />
      </section>

      <section className="tins" id="tins">
        <div className="section-head section-head--split">
          <div>
            <span className="eyebrow">04 / The tins</span>
            <h2>Lots, not labels.</h2>
          </div>
          <p>
            Three of the twelve, in rotation this month. The tin tells you where the leaf
            came from and when it was picked. The card inside tells you how we brewed it.
          </p>
        </div>
        <TinPlates />
        <div className="tins__rail" aria-hidden="true">
          {Array.from({ length: 12 }, (_, index) => (
            <span className={index < 3 ? "is-lit" : undefined} key={index}>
              {String(index + 1).padStart(2, "0")}
            </span>
          ))}
        </div>
      </section>

      <section className="ledger" id="visit">
        <ul className="ledger__grid">
          {ledger.map((item) => (
            <Reveal as="li" className="ledger__item" variant="up" key={item.label}>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </Reveal>
          ))}
        </ul>

        <div className="visit">
          <div className="visit__title">
            <span className="eyebrow">05 / Visit</span>
            <h2>
              Pick a tin.
              <br />
              Stay for the cup.
            </h2>
          </div>
          <dl className="visit__details">
            <div>
              <dt>ADDRESS</dt>
              <dd>58 Canongate, Edinburgh EH8 8BR</dd>
            </div>
            <div>
              <dt>HOURS</dt>
              <dd>Tue–Sun, 10:00–18:00</dd>
            </div>
            <div>
              <dt>TASTING</dt>
              <dd>Thursdays, 18:30 — eight seats</dd>
            </div>
            <div>
              <dt>WRITE</dt>
              <dd>hello@steep-twelve.example</dd>
            </div>
          </dl>
        </div>

        <div className="endcap">
          <h2>Thursday tasting. Four teas. Eight seats.</h2>
          <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
            Reserve a seat <span aria-hidden="true">↗</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </div>

        <footer className="footer">
          <span>STEEP / 12 — TEA, TIMED</span>
          <span>Edinburgh · Twelve blends · One cup at a time</span>
          <span className="footer__credit">
            Original vector artwork —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">
              Motion Commons index
            </a>{" "}
            · <a href="https://github.com/ramezhany/motion-commons">GitHub</a> ·{" "}
            <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
        </footer>
      </section>
    </main>
  );
}
