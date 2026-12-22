import { Parallax, Reveal, TextReveal } from "@motion-commons/motion";
import { CareCards } from "./components/care-cards";
import { FieldNotes } from "./components/field-notes";
import { Leaf } from "./components/leaf";
import { PotPlates } from "./components/pot-plates";
import { PottingChapter } from "./components/potting-chapter";

const particulars = [
  ["02", "RANGES", "Sill and floor. Both kept in stock, neither ordered in blind."],
  ["04", "LOCAL NURSERIES", "Fern Hollow, Yard Gate, North Row, Quarry Green — all within thirty miles."],
  ["TUE", "DELIVERY DAY", "One round a week, 09:00 to 13:00, within six miles of the shop."],
  ["07", "LEAVES PER POT", "Placed by hand on Friday, checked again before the Tuesday round."],
];

export default function Page() {
  return (
    <main className="site" id="top">
      <section className="hero">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="LEAF / 02, home">
            LEAF <span aria-hidden="true">/</span> 02
          </a>
          <span className="hero__meta">HOUSEPLANTS · BRISTOL</span>
          <span className="hero__meta">TWO RANGES · DELIVERY TUESDAYS</span>
        </header>

        <div className="hero__body">
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__line" text="A ROOM" split="chars" stagger={44} />
            <TextReveal as="span" className="hero__line" text="NEEDS" split="chars" stagger={40} />
            <TextReveal
              as="span"
              className="hero__line hero__line--accent"
              text="A PLANT."
              split="chars"
              stagger={44}
            />
          </h1>

          <aside className="hero__side">
            <div className="hero__plant" aria-hidden="true">
              <span className="hero__pot" />
              <span className="hero__sprig hero__sprig--1"><Leaf tone="accent" shape="heart" /></span>
              <span className="hero__sprig hero__sprig--2"><Leaf tone="ink" shape="split" /></span>
              <span className="hero__sprig hero__sprig--3"><Leaf tone="pale" shape="striped" /></span>
              <span className="hero__sprig hero__sprig--4"><Leaf tone="accent" shape="round" /></span>
              <span className="hero__sprig hero__sprig--5"><Leaf tone="ink" shape="lance" /></span>
            </div>
            <p className="hero__lead">
              Two ranges, four nurseries within thirty miles, and a care card written for
              your room rather than a label stuck on the pot. Delivery runs once a week,
              on Tuesday.
            </p>
            <a className="button" href="#potting">
              See the ranges <span aria-hidden="true">↓</span>
            </a>
          </aside>
        </div>

        <div className="hero__foot">
          <span>SCROLL / POT → CARE → DELIVER</span>
          <span aria-hidden="true" className="hero__rule" />
          <span>NO. 02 / BRISTOL</span>
        </div>
      </section>

      <section className="intro" id="shop">
        <span className="eyebrow">01 / The shop</span>
        <div className="intro__body">
          <Reveal as="h2" variant="up" className="intro__heading">
            Two ranges. Four nurseries. No guesswork.
          </Reveal>
          <Reveal as="p" variant="up" delay={120} className="intro__copy">
            We buy trays from Fern Hollow, Yard Gate, North Row, and Quarry Green. They
            arrive on Thursday, get potted on Friday, and sit through the weekend where we
            can see them in daylight. What survives that is what we sell.
          </Reveal>
        </div>
        <div className="intro__rule" aria-hidden="true" />
      </section>

      <PottingChapter />

      <section className="story" id="ranges">
        <header className="story__head">
          <span className="eyebrow">03 / The ranges</span>
          <Reveal as="h2" className="story__title" variant="up">
            One plant, three places.
          </Reveal>
          <p>
            The same four growers supply both ranges. We choose the pot and the position
            before we choose the plant, so what you take home already has a place to be.
          </p>
        </header>

        <div className="story__quote">
          <Parallax distance={120}>
            <span aria-hidden="true">“</span>
            <p>A plant is a room decision, not a purchase you make on the way out.</p>
          </Parallax>
        </div>

        <PotPlates />
      </section>

      <FieldNotes />

      <CareCards />

      <section className="particulars" id="particulars">
        <div className="particulars__head">
          <span className="eyebrow">06 / The particulars</span>
          <Reveal as="h2" variant="up">
            Know before you call.
          </Reveal>
        </div>

        <ul className="particulars__list">
          {particulars.map(([value, label, detail], index) => (
            <Reveal as="li" key={label} variant="up" delay={index * 70}>
              <span className="particulars__value">{value}</span>
              <span className="particulars__label">{label}</span>
              <span className="particulars__detail">{detail}</span>
            </Reveal>
          ))}
        </ul>

        <div className="endcap">
          <Reveal as="h2" variant="scale">
            One of the ranges is yours.
          </Reveal>
          <p>
            Write with the room, the window, and the address. We will tell you which of
            the two ranges fits and put it on the Tuesday round.
          </p>
          <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
            Reserve a Tuesday delivery <span aria-hidden="true">↗</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </div>

        <footer className="footer">
          <span>LEAF / 02 · HOUSEPLANTS, BRISTOL</span>
          <span className="footer__credit">
            Original vector drawings —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Motion Commons index</a>
            {" · "}
            <a href="https://github.com/ramezhany/motion-commons">GitHub</a>
            {" · "}
            <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
          <span>TWO RANGES · DELIVERY TUESDAYS · 09:00–13:00</span>
        </footer>
      </section>
    </main>
  );
}
