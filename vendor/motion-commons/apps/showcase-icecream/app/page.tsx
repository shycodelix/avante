import { Parallax, Reveal, TextReveal } from "@motion-commons/motion";
import { HeroCone } from "./components/hero-cone";
import { ScoopStack } from "./components/scoop-stack";
import { TubLabels } from "./components/tub-labels";

const particulars = [
  ["05", "FLAVOURS", "Five on the board all year. We do not rotate them for novelty."],
  ["4%", "BUTTERFAT", "Churned at four per cent: enough to hold a scoop, low enough to taste the milk."],
  ["2×", "DAILY", "Made twice daily at 06:00 and 14:00. Sold the same day, never frozen twice."],
  ["03", "SHOPS", "Three neighbourhood shops. Each gets its own delivery before noon."],
];

export default function Page() {
  return (
    <main className="site" id="top">
      <section className="hero">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="COLD / 5, home">
            COLD <span aria-hidden="true">/</span> 5
          </a>
          <span className="hero__meta">ICE CREAM · FOUR PER CENT BUTTERFAT</span>
          <span className="hero__meta hero__meta--desk">CHURNED 06:00 &amp; 14:00 · 03 SHOPS</span>
        </header>

        <div className="hero__body">
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__line" text="FIVE" split="chars" stagger={45} />
            <TextReveal as="span" className="hero__line" text="FLAVOURS." split="chars" stagger={42} />
            <TextReveal
              as="span"
              className="hero__line hero__line--accent"
              text="NOT FIFTY."
              split="chars"
              stagger={44}
            />
          </h1>

          <aside className="hero__side">
            <p className="hero__lead">
              Five flavours. Four per cent butterfat. Made twice daily and carried to
              three neighbourhood shops before noon. That is the entire range.
            </p>
            <a className="button" href="#scoops">
              See the five <span aria-hidden="true">↓</span>
            </a>
            <HeroCone />
          </aside>
        </div>

        <div className="hero__foot">
          <span>SCROLL / SCOOP → TUB → COUNTER</span>
          <span aria-hidden="true" className="hero__rule" />
          <span>NO. 5 / FIVE FLAVOURS</span>
        </div>
      </section>

      <section className="intro" id="method">
        <span className="eyebrow">01 / The rule</span>
        <div className="intro__body">
          <Reveal as="h2" variant="up" className="intro__heading">
            If you cannot taste the milk,
            <br />
            it is not ice cream.
          </Reveal>
          <Reveal as="p" variant="up" delay={120} className="intro__copy">
            We churn at four per cent butterfat. The base is milk, cream and sugar in
            quantities we can write down. Nothing is aerated, nothing is pumped full of
            air, and nothing sits in a freezer between churn and counter. Each batch is
            made twice daily and hands off to one of three shops the same morning.
          </Reveal>
        </div>
        <div className="intro__rule" aria-hidden="true" />
      </section>

      <ScoopStack />

      <section className="story" id="tubs">
        <header className="story__head">
          <span className="eyebrow">03 / The tubs</span>
          <Reveal as="h2" variant="up" className="story__title">
            FIVE LABELS.
            <br />
            FULL DISCLOSURE.
          </Reveal>
          <p>
            Every tub carries its flavour, its churn time and the butterfat figure on
            the front. One litre, six servings, no fine print on the back. The raspberry
            tub is the only one with a coloured border.
          </p>
        </header>

        <div className="story__quote">
          <Parallax distance={80} axis="y">
            <span aria-hidden="true">“</span>
            <p>
              A scoop should start to slump before you finish the sentence. If it holds
              its edge all afternoon, there is too much fat in it.
            </p>
          </Parallax>
        </div>

        <TubLabels />
      </section>

      <section className="particulars" id="particulars">
        <div className="particulars__head">
          <span className="eyebrow">04 / The particulars</span>
          <Reveal as="h2" variant="up">
            On the counter.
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
            Pick a number. One to five.
          </Reveal>
          <p>
            Tell us the flavour and how many litres you need. The 06:00 churn goes out in
            the morning, the 14:00 churn in the afternoon, and we write the time on the
            lid.
          </p>
          <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
            Order a tub <span aria-hidden="true">↗</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </div>

        <footer className="footer">
          <div className="footer__row">
            <span>COLD / 5 · ICE CREAM</span>
            <span>5 FLAVOURS · 4% BUTTERFAT · 03 NEIGHBOURHOOD SHOPS</span>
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
