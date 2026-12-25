import { Parallax, Reveal, TextReveal } from "@motion-commons/motion";
import { BarPlates } from "./components/bar-plates";
import { HeroBar } from "./components/hero-bar";
import { MakingChapters } from "./components/making-chapters";
import { TemperCurve } from "./components/temper-curve";

const particulars = [
  ["70%", "SINGLE ORIGIN", "Huila, Colombia. One estate, one harvest, one batch at a time."],
  ["09", "DAYS IN THE CONCHE", "Slow, warm, and unhurried. The batch rests before it is moulded."],
  ["12", "BARS PER BATCH", "Twelve cavities, twelve bars. When a batch sells out, we make the next."],
  ["27°C", "WORKING TEMPER", "Held between 26 and 28 until the last bar leaves the mould."],
];

export default function Page() {
  return (
    <main className="site" id="top">
      <section className="hero">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="CACAO / 70, home">
            CACAO <span aria-hidden="true">/</span> 70
          </a>
          <span className="hero__meta">SINGLE ORIGIN · HUILA, COLOMBIA</span>
          <span className="hero__meta">9-DAY CONCHE · 12 BARS / BATCH</span>
        </header>

        <div className="hero__body">
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__line" text="SEVENTY" split="chars" stagger={44} />
            <TextReveal as="span" className="hero__line" text="PERCENT." split="chars" stagger={40} />
            <TextReveal
              as="span"
              className="hero__line hero__line--accent"
              text="NO SHORTCUTS."
              split="chars"
              stagger={38}
            />
          </h1>

          <aside className="hero__side">
            <div className="hero__barart">
              <HeroBar />
            </div>
            <p className="hero__lead">
              One origin at a time. Huila, Colombia, at seventy percent, nine days in the
              conche, and twelve bars drawn from each batch. Cocoa mass and cane sugar.
              The rest is time and temperature.
            </p>
            <a className="button" href="#temper">
              Follow the batch <span aria-hidden="true">↓</span>
            </a>
          </aside>
        </div>

        <div className="hero__foot">
          <span>SCROLL / TEMPER → ROAST → GRIND → MOULD</span>
          <span aria-hidden="true" className="hero__rule" />
          <span>NO. 70 / HUILA</span>
        </div>
      </section>

      <section className="intro" id="batch">
        <span className="eyebrow">01 / The batch</span>
        <div className="intro__body">
          <Reveal as="h2" variant="up" className="intro__heading">
            One origin. Two ingredients. Nine days.
          </Reveal>
          <Reveal as="p" variant="up" delay={120} className="intro__copy">
            We buy the harvest from a single estate near Huila and keep each lot separate.
            Nothing is blended across seasons to even things out. What the batch tastes
            like is what the harvest gave us, and we tell you which batch you are buying.
          </Reveal>
        </div>
        <div className="intro__rule" aria-hidden="true" />
      </section>

      <TemperCurve />

      <MakingChapters />

      <section className="story" id="bar">
        <header className="story__head">
          <span className="eyebrow">04 / The bar</span>
          <Reveal as="h2" className="story__title" variant="clip">
            TWELVE BARS, ONE ANSWER.
          </Reveal>
          <p>
            We make the batch, then we name it. Three plates from the same seventy percent
            mass: the break, the long conche, and the wrap that goes out with it.
          </p>
        </header>

        <div className="story__quote">
          <Parallax distance={120}>
            <span aria-hidden="true">“</span>
            <p>Nine days in the conche. Twelve bars in the mould. We sell the batch, not the idea of one.</p>
          </Parallax>
        </div>

        <BarPlates />
      </section>

      <section className="particulars" id="particulars">
        <div className="particulars__head">
          <span className="eyebrow">05 / The particulars</span>
          <Reveal as="h2" variant="up">
            Know before you order.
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
            Ask which batch is open.
          </Reveal>
          <p>
            Write for the current lot number and tasting note. We will tell you what came
            out of the mould this week and how many bars are left in it.
          </p>
          <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
            Ask for the current batch <span aria-hidden="true">↗</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </div>

        <footer className="footer">
          <div className="footer__row">
            <span>CACAO / 70 · SINGLE ORIGIN, HUILA</span>
            <span>9-DAY CONCHE · 12 BARS / BATCH</span>
          </div>
          <div className="footer__credit">
            <span>Original drawings and code · Built with Motion Commons.</span>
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
