import { Parallax, Reveal, TextReveal } from "@motion-commons/motion";
import { BlendChapters } from "./components/blend-chapters";
import { BottlePlates } from "./components/bottle-plates";
import { PressCycle } from "./components/press-cycle";
import { Produce } from "./components/css-produce";

const particulars = [
  ["03", "BLENDS", "Citrus, ginger, green. Each has its own pressing recipe."],
  ["100%", "FRUIT", "No concentrate, no added sugar, no water in the press."],
  ["48H", "SHELF LIFE", "Dated on the cap. We do not sell past the second day."],
  ["90S", "COLD PRESS", "Ninety seconds at 4°C, bottled within the hour."],
];

export default function Page() {
  return (
    <main className="site" id="top">
      <section className="hero">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="PULP / 3, home">
            PULP <span aria-hidden="true">/</span> 3
          </a>
          <span className="hero__meta">COLD-PRESSED JUICE · SMALL BATCHES</span>
          <span className="hero__meta">PRESSED AT 4°C · BOTTLED IN THE HOUR</span>
        </header>

        <div className="hero__body">
          <h1 className="hero__title">
            <TextReveal
              as="span"
              className="hero__line"
              text="THE FRUIT"
              split="chars"
              stagger={42}
            />
            <TextReveal
              as="span"
              className="hero__line"
              text="DOES THE"
              split="chars"
              stagger={40}
            />
            <TextReveal
              as="span"
              className="hero__line hero__line--accent"
              text="TALKING."
              split="chars"
              stagger={42}
            />
          </h1>

          <aside className="hero__side">
            <div className="hero__fruit" aria-hidden="true">
              <Produce kind="citrus" />
              <span />
            </div>
            <p className="hero__lead">
              Three blends. 100% fruit. Pressed in ninety-second cycles, bottled within
              the hour, and gone in forty-eight. That is the whole method.
            </p>
            <a className="button" href="#press">
              See the press <span aria-hidden="true">↓</span>
            </a>
          </aside>
        </div>

        <div className="hero__foot">
          <span>SCROLL / PRESS → BLEND → BOTTLE</span>
          <span aria-hidden="true" className="hero__rule" />
          <span>NO. 3 / THREE BLENDS</span>
        </div>
      </section>

      <section className="intro" id="method">
        <span className="eyebrow">01 / The rule</span>
        <div className="intro__body">
          <Reveal as="h2" variant="up" className="intro__heading">
            If you cannot name it,
            <br />
            it does not go in.
          </Reveal>
          <Reveal as="p" variant="up" delay={120} className="intro__copy">
            We press whole fruit and roots, never concentrate, and add neither sugar nor
            water. The basket holds eighteen kilos at a time. What comes out is eleven
            litres of juice and a bucket of pulp that goes to the market garden down the
            road.
          </Reveal>
        </div>
        <div className="intro__rule" aria-hidden="true" />
      </section>

      <PressCycle />
      <BlendChapters />

      <section className="story" id="bottles">
        <header className="story__head">
          <span className="eyebrow">04 / The bottles</span>
          <Reveal as="h2" variant="up" className="story__title">
            THREE LABELS.
            <br />
            NO FINE PRINT.
          </Reveal>
          <p>
            Each label carries the recipe, the calorie count, and the day it was
            pressed. The bottle is 300 ml because that is one serving, and a full one
            should not be left in the fridge.
          </p>
        </header>

        <div className="story__quote">
          <Parallax distance={48} className="story__quote-block">
            <blockquote>
              <span aria-hidden="true">“</span>
              <p>
                A press is not a blender. Nothing spins, nothing heats, and nothing is
                hidden by a scoop of ice.
              </p>
            </blockquote>
          </Parallax>
        </div>

        <BottlePlates />
      </section>

      <section className="particulars" id="particulars">
        <div className="particulars__head">
          <span className="eyebrow">05 / The particulars</span>
          <Reveal as="h2" variant="up">
            On every cap.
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
            Pick a number. One, two, three.
          </Reveal>
          <p>
            Tell us which blend and how many bottles. We press in the morning, deliver
            the same day, and mark the cap with the time it left the room.
          </p>
          <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
            Find your blend <span aria-hidden="true">↗</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </div>

        <footer className="footer">
          <div className="footer__brand">
            <span>PULP / 3 · COLD-PRESSED JUICE</span>
            <span>3 BLENDS · 100% FRUIT · 48H SHELF LIFE</span>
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
