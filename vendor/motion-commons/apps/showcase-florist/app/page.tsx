import { Parallax, Reveal, TextReveal } from "@motion-commons/motion";
import { BouquetPlates } from "./components/bouquet-plates";
import { BuildChapter } from "./components/build-chapter";
import { Flower } from "./components/flower";
import { ParticularsArt } from "./components/particulars-art";

const particulars = [
  ["05", "ARRANGEMENTS DAILY", "Five built each morning. When they are gone, they are gone."],
  ["12", "LOCAL GROWERS", "Within eighty miles. Cut the same day it goes into the vase."],
  ["11:00", "SAME-DAY DELIVERY", "Order before 11:00 and it arrives before the afternoon."],
  ["05:30", "CUT TIME", "The worktable is cleared and the buckets are filled by hand."],
];

export default function Page() {
  return (
    <main className="site" id="top">
      <section className="hero">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="STEM / 05, home">
            STEM <span aria-hidden="true">/</span> 05
          </a>
          <span className="hero__meta">FLORAL STUDIO · PORTLAND, OREGON</span>
          <span className="hero__meta">EST. 2019 · CUT DAILY</span>
        </header>

        <div className="hero__body">
          <h1 className="hero__title">
            <TextReveal
              as="span"
              className="hero__line"
              text="Flowers,"
              split="chars"
              stagger={44}
            />
            <TextReveal
              as="span"
              className="hero__line"
              text="with an"
              split="chars"
              stagger={40}
            />
            <TextReveal
              as="span"
              className="hero__line hero__line--accent"
              text="argument."
              split="chars"
              stagger={44}
            />
          </h1>

          <aside className="hero__side">
            <div className="hero__bloom" aria-hidden="true">
              <Flower tone="accent" petals={7} />
              <span />
            </div>
            <p className="hero__lead">
              We buy from twelve growers within eighty miles, cut at half past five, and
              build five arrangements a day. Nothing is flown in. Nothing sleeps in a
              cooler.
            </p>
            <a className="button" href="#build">
              Watch the build <span aria-hidden="true">↓</span>
            </a>
          </aside>
        </div>

        <div className="hero__foot">
          <span>SCROLL / CUT → BUILD → DELIVER</span>
          <span aria-hidden="true" className="hero__rule" />
          <span>NO. 05 / FIVE A DAY</span>
        </div>
      </section>

      <section className="intro" id="studio">
        <span className="eyebrow">01 / The studio</span>
        <div className="intro__body">
          <Reveal as="h2" variant="up" className="intro__heading" threshold={0.08}>
            A small list of flowers,
            <br />
            used with intent.
          </Reveal>
          <Reveal as="p" variant="up" delay={120} className="intro__copy" threshold={0.08}>
            There is no wholesale catalogue here. We take what the season gives us from
            Warm Hollow, Cedar Row, Little Acre, and the rest of our growers, then work
            within it. The result looks like where we live, not like a catalogue page.
          </Reveal>
        </div>
        <div className="intro__rule" aria-hidden="true" />
      </section>

      <BuildChapter />

      <section className="story" id="plates">
        <header className="story__head">
          <span className="eyebrow">03 / Three plates</span>
          <h2 className="story__title">ONE HAND, THREE ANSWERS.</h2>
          <p>
            The same five stems, arranged three ways. Each plate is a shape for a place:
            a table, a doorway, a hand. We photograph nothing and sell the arrangement
            you see.
          </p>
        </header>

        <div className="story__quote">
          <Parallax distance={120}>
            <span aria-hidden="true">“</span>
            <p>
              A bouquet should have a front, a back, and a reason for every stem in
              between.
            </p>
          </Parallax>
        </div>

        <BouquetPlates />
      </section>

      <section className="particulars" id="particulars">
        <div className="particulars__head">
          <span className="eyebrow">04 / The particulars</span>
          <Reveal as="h2" variant="up">
            Know before you call.
          </Reveal>
        </div>

        <ParticularsArt />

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
            Five a day. One could be yours.
          </Reveal>
          <p>
            Call or write before 11:00 with the address and the room. We will tell you
            what is cut and what we can do with it.
          </p>
          <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
            Order before 11:00 <span aria-hidden="true">↗</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </div>

        <footer className="footer">
          <div className="footer__row">
            <span>STEM / 05 · FLOWERS, CUT TO ORDER</span>
            <span>PORTLAND, OREGON · DELIVERY BEFORE 11:00</span>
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
