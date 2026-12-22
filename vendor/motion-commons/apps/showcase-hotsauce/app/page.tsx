import { Parallax, Reveal, TextReveal } from "@motion-commons/motion";
import { Chapters } from "./components/chapters";
import { Chili } from "./components/css-visuals";
import { HeatScale } from "./components/heat-scale";
import { LabelPlates } from "./components/label-plates";

const particulars = [
  ["08", "BLENDS", "Eight recipes on the shelf at once. Every one lab-measured and printed on the label."],
  ["14", "DAYS", "A fourteen-day ferment in a sealed crock. We test the pH every morning before blending."],
  ["60L", "SMALL BATCH", "Sixty litres to a lot, bottled by hand. A batch that does not pass goes nowhere."],
  ["00", "EXTRACTS", "No extracts, no oils, no colouring. Chilli, salt, vinegar and fourteen days."],
];

export default function Page() {
  return (
    <main className="site" id="top">
      <section className="hero">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="HEAT / 8, home">
            HEAT <span aria-hidden="true">/</span> 8
          </a>
          <span className="hero__meta">HOT SAUCE · 14-DAY FERMENT</span>
          <span className="hero__meta">SMALL BATCH · NO EXTRACTS</span>
        </header>

        <div className="hero__body">
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__line" text="EIGHT" split="chars" stagger={45} />
            <TextReveal as="span" className="hero__line" text="BLENDS." split="chars" stagger={42} />
            <TextReveal
              as="span"
              className="hero__line hero__line--accent"
              text="NO EXTRACTS."
              split="chars"
              stagger={40}
            />
          </h1>

          <aside className="hero__side">
            <div className="hero__chilis" aria-hidden="true">
              <Chili className="chili--a" />
              <Chili className="chili--b" />
              <Chili className="chili--c" />
            </div>
            <p className="hero__lead">
              Eight blends. A fourteen-day ferment. Small-batch, lab-measured, made
              without extracts. Heat you can read off the label before you open it.
            </p>
            <a className="button" href="#heat">
              Enter the heat <span aria-hidden="true">↓</span>
            </a>
          </aside>
        </div>

        <div className="hero__foot">
          <span>SCROLL / HEAT → FRUIT → FERMENT → BOTTLE</span>
          <span aria-hidden="true" className="hero__rule" />
          <span>NO. 8 / EIGHT BLENDS</span>
        </div>
      </section>

      <section className="intro" id="method">
        <span className="eyebrow">01 / The method</span>
        <div className="intro__body">
          <Reveal as="h2" variant="up" className="intro__heading">
            Chilli, salt, time.
            <br />
            Nothing else.
          </Reveal>
          <Reveal as="p" variant="up" delay={120} className="intro__copy">
            We buy whole ripe chilli, pull the stems by hand and put the fruit into a
            crock with salt and water. Fourteen days later we blend in sixty-litre lots
            and bottle. No extracts are added at any point, and nothing is rushed forward
            with heat or colour.
          </Reveal>
        </div>
        <div className="intro__rule" aria-hidden="true" />
      </section>

      <HeatScale />
      <Chapters />

      <section className="story" id="bottles">
        <header className="story__head">
          <span className="eyebrow">04 / The bottles</span>
          <Reveal as="h2" variant="up" className="story__title">
            LABELS THAT SAY WHAT IS IN THEM.
          </Reveal>
          <p>
            Eight blends, numbered 01 to 08. Every label carries the lab result from
            the finished bottle, not a guess made at the chopping board. Read the
            number, then read the ingredients.
          </p>
        </header>

        <div className="story__quote">
          <Parallax distance={130} axis="y">
            <span aria-hidden="true">“</span>
            <p>
              Heat without a number is a guessing game. We print the test result so you
              know exactly what you are opening.
            </p>
          </Parallax>
        </div>

        <LabelPlates />
      </section>

      <section className="particulars" id="particulars">
        <div className="particulars__head">
          <span className="eyebrow">05 / The particulars</span>
          <Reveal as="h2" variant="up">
            On every bottle.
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
            Pick a number. One to eight.
          </Reveal>
          <p>
            Tell us the blend and how many bottles you need. Each one is labelled with
            its lot, its Scoville result and the day it was bottled. We pack in the
            morning and ship the same day.
          </p>
          <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
            Order by the bottle <span aria-hidden="true">↗</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </div>

        <footer className="footer">
          <div className="footer__brand">
            <span>HEAT / 8 · HOT SAUCE</span>
            <span>8 BLENDS · 14-DAY FERMENT · NO EXTRACTS</span>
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
