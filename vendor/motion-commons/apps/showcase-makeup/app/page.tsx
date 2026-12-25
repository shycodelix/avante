import { Reveal, TextReveal } from "@motion-commons/motion";
import { ShadeStrip } from "./components/shade-strip";
import { ColourChapters } from "./components/colour-chapters";
import { CompactPlates } from "./components/compact-plates";
import { PanStudyArt, ShadeCardSvg } from "./components/illustrations";

const facts = [
  {
    value: "24",
    label: "24 shades",
    detail: "Numbered 01 to 24, from veil to depth. No seasonal edits, no discontinued numbers.",
  },
  {
    value: "06",
    label: "6 formulas",
    detail: "Sheer, build, matte, satin, glow and cover. Each one mixed for a single job.",
  },
  {
    value: "01",
    label: "refillable compacts",
    detail: "An aluminium shell you keep. The pan drops out, the shell stays in your bag.",
  },
  {
    value: "02",
    label: "02 finishes",
    detail: "Matte reads flat and dry. Satin holds a low, even light. Nothing glitters.",
  },
];

const ritual = [
  {
    step: "01",
    title: "Prime",
    copy: "Press a thin base over clean skin. Let it settle for forty seconds before pigment touches it.",
  },
  {
    step: "02",
    title: "Build",
    copy: "Tap the pan with a firm brush. Two thin layers beat one thick one. Stop when the skin still shows.",
  },
  {
    step: "03",
    title: "Keep",
    copy: "Slide the empty pan out and seat the next one. Wipe the mirror, close the shell, carry on.",
  },
];

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="PIGMENT, home">
            <span className="mark__swatch" aria-hidden="true" />
            <span>PIGMENT</span>
          </a>
          <span className="hero__meta">Colour system / No. 02</span>
          <span className="hero__meta">Mixed in small runs</span>
        </header>

        <div className="hero__body">
          <p className="hero__kicker">Pigment study — shades 01 through 24</p>
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__word" text="PIGMENT" split="chars" stagger={55} />
            <TextReveal
              as="span"
              className="hero__word hero__word--sub"
              text="COLOUR SYSTEM"
              split="chars"
              stagger={32}
            />
          </h1>

          <Reveal as="p" className="hero__statement" variant="clip" delay={260}>
            Colour, with nothing to hide behind.
          </Reveal>

          <div className="hero__foot">
            <p className="hero__lead">
              A working range rather than a trend cycle. Every pan is mixed, pressed and
              numbered in the same run, and every shell is built to outlast the colour
              inside it.
            </p>
            <a className="button" href="#spectrum">
              Enter the spectrum <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll / Spectrum → Method → Objects</span>
          <span className="hero__cue-rule" aria-hidden="true" />
          <span>01 — 24</span>
        </div>
      </section>

      <section className="intro" id="system">
        <span className="eyebrow">01 / System</span>
        <div className="intro__body">
          <Reveal as="h2" className="intro__title" variant="up">
            Skin first. <em>Pigment second.</em>
          </Reveal>
          <div className="intro__copy">
            <Reveal as="p" variant="up" delay={90}>
              We make one range and keep it in stock. Undertones are labelled, coverage is
              stated, and the number on the pan is the number on the card. No shade is
              renamed between seasons.
            </Reveal>
            <Reveal as="p" variant="up" delay={180}>
              The compact is bought once. Pans are pressed to fit a single shell, so a
              replacement takes ten seconds and produces no packaging waste beyond the
              paper sleeve.
            </Reveal>
          </div>
        </div>
        <Reveal as="figure" className="intro__art" variant="right" delay={120}>
          <PanStudyArt />
          <figcaption>Pan 07 / pressed, numbered, refillable.</figcaption>
        </Reveal>
      </section>

      <section className="spectrum" id="spectrum">
        <header className="section-head">
          <span className="eyebrow">02 / Spectrum</span>
          <div>
            <h2>
              Twenty-four shades.
              <br />
              One continuous line.
            </h2>
            <p>
              Scroll to travel the range. The readout follows the pan under the marker;
              the bar holds the full sequence, light to deep.
            </p>
          </div>
        </header>
        <ShadeStrip />
      </section>

      <section className="method" id="method">
        <header className="section-head section-head--tight section-head--method">
          <span className="eyebrow">03 / Method</span>
          <div className="method-head__grid">
            <div>
              <h2>
                Three moves.
                <br />
                No guesswork.
              </h2>
              <p>
                The same sequence for all six formulas. Change the pan, not the routine.
              </p>
            </div>
            <ol className="method-head__steps" aria-label="Three application moves">
              {ritual.map((item) => (
                <li key={item.step}>
                  <span>{item.step}</span>
                  <strong>{item.title}</strong>
                  <em>{item.copy}</em>
                </li>
              ))}
            </ol>
          </div>
        </header>
        <ColourChapters />
      </section>

      <section className="objects" id="objects">
        <header className="section-head">
          <span className="eyebrow">04 / Objects</span>
          <div>
            <h2>
              Made to be kept.
              <br />
              Made to be refilled.
            </h2>
            <p>
              Three things carry the system: the shell, the formula and the finish. Each
              is labelled with what it actually does.
            </p>
          </div>
        </header>
        <CompactPlates />
      </section>

      <section className="details" id="details">
        <header className="details__head">
          <span className="eyebrow">05 / Particulars</span>
          <h2>
            The whole range,
            <br />
            on one line.
          </h2>
        </header>

        <div className="facts">
          {facts.map((fact, index) => (
            <Reveal as="article" className="fact" variant="up" delay={index * 80} key={fact.label}>
              <span className="fact__value">{fact.value}</span>
              <span className="fact__label">{fact.label}</span>
              <p className="fact__detail">{fact.detail}</p>
            </Reveal>
          ))}
        </div>

        <div className="ritual">
          <div className="ritual__head">
            <span className="eyebrow">Application</span>
            <span className="ritual__note">THREE STEPS / UNDER TWO MINUTES</span>
          </div>
          <ol className="ritual__steps">
            {ritual.map((item) => (
              <Reveal as="li" className="ritual__step" variant="left" key={item.step}>
                <span className="ritual__number">{item.step}</span>
                <span className="ritual__title">{item.title}</span>
                <span className="ritual__copy">{item.copy}</span>
              </Reveal>
            ))}
          </ol>
        </div>

        <div className="endcap">
          <h2>
            Find your number.
            <br />
            Keep the shell.
          </h2>
          <div className="endcap__side">
            <ShadeCardSvg className="endcap__card" />
            <p>
              Shade cards are mailed flat, with all twenty-four pans and both finishes, so
              the number you pick is the number you receive.
            </p>
            <span className="button button--accent" role="link" aria-disabled="true" data-demo-cta>
              Request a shade card <span aria-hidden="true">↗</span>
            </span><span className="demo-note">Demo — not bookable</span>
          </div>
        </div>

        <footer className="footer">
          <span>PIGMENT — Colour system No. 02</span>
          <span>24 shades · 6 formulas · 02 finishes · refillable compacts</span>
          <span className="footer__credit">
            Original vector artwork —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Motion Commons index</a>{" "}
            · <a href="https://github.com/ramezhany/motion-commons">GitHub</a> ·{" "}
            <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
        </footer>
      </section>
    </main>
  );
}
