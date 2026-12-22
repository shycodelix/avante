import { Reveal, TextReveal } from "@motion-commons/motion";
import { RoastCurve } from "./components/roast-curve";
import { LotPlates } from "./components/lot-plates";

const notes = [
  {
    number: "01",
    name: "Kieni",
    origin: "Nyeri, Kenya",
    detail: "SL28, SL34 · washed · 1,800 m",
    taste: "Blackcurrant, cane sugar, bergamot peel.",
    roast: "Light / drop 202°C",
  },
  {
    number: "02",
    name: "La Soledad",
    origin: "Huila, Colombia",
    detail: "Caturra · honey · 1,750 m",
    taste: "Red apple, panela, cacao nib.",
    roast: "Medium / drop 208°C",
  },
  {
    number: "03",
    name: "Guji Halo",
    origin: "Guji, Ethiopia",
    detail: "74110, 74112 · natural · 2,050 m",
    taste: "Blueberry, rose, dark honey.",
    roast: "Light / drop 199°C",
  },
];

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="SLOW BURN, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>SLOW BURN</span>
          </a>
          <span className="hero__meta">Single origin / 12 kg batches</span>
          <span className="hero__meta">Portland · Since 2014</span>
        </header>

        <div className="hero__body">
          <div className="hero__copy">
            <h1 className="hero__title">
              <TextReveal as="span" className="hero__line" text="SLOW" split="chars" stagger={55} />
              <TextReveal as="span" className="hero__line" text="IS THE" split="chars" stagger={45} />
              <TextReveal
                as="span"
                className="hero__line hero__line--accent"
                text="POINT."
                split="chars"
                stagger={55}
              />
            </h1>

            <div className="hero__art" aria-hidden="true">
              <svg viewBox="0 0 240 280" fill="none" stroke="#1e1510">
                <g strokeOpacity="0.5">
                  <rect x="10" y="10" width="220" height="260" />
                  <path d="M10 30h12M10 10v20M230 30h-12M230 10v20M10 250h12M10 270v-20M230 250h-12M230 270v-20" />
                  <rect x="20" y="20" width="200" height="240" strokeDasharray="2 6" />
                </g>
                {/* drum roaster with beans */}
                <circle cx="120" cy="126" r="76" strokeWidth="2" />
                <circle cx="120" cy="126" r="64" strokeDasharray="3 5" />
                <path d="M120 50v152M44 126h152" strokeOpacity="0.5" />
                {[
                  [92, 104, -28], [132, 92, 20], [150, 132, -16], [104, 148, 26], [128, 158, -12], [80, 136, 14],
                ].map(([cx, cy, angle], i) => (
                  <g key={i} transform={`rotate(${angle} ${cx} ${cy})`}>
                    <ellipse cx={cx} cy={cy} rx="13" ry="9" fill="#b33c1e" stroke="#1e1510" />
                    <path d={`M${cx} ${cy - 8}c-4 4-4 12 0 16`} stroke="#f3ecdf" strokeWidth="1.5" />
                  </g>
                ))}
                {/* hopper and heat lines */}
                <path d="M84 24h72l-10 34H94L84 24Z" fill="#e9dfcc" strokeWidth="1.5" />
                <path d="M96 62l8 12M120 62v12M144 62l-8 12" stroke="#b33c1e" strokeWidth="2" />
                <path d="M60 226h120M60 220v12M180 220v12" />
                <path d="M60 226l7-4v8l-7-4zM180 226l-7-4v8l-7-4z" fill="#b33c1e" stroke="none" />
                <text x="60" y="248" fill="#b33c1e" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.14em" }}>
                  12 KG / DRUM 04
                </text>
              </svg>
            </div>
          </div>

          <div className="hero__foot">
            <p className="hero__lead">
              We buy single lots, roast in 12 kg batches, and print the profile on every
              bag. A brew guide ships with the beans — ratios, water temperature, and all.
            </p>
            <a className="button" href="#lots">
              See current lots <span aria-hidden="true">↘</span>
            </a>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll / Bean → Roast → Brew</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="intro" id="approach">
        <span className="eyebrow">01 / Approach</span>
        <div>
          <h2>One lot.<br />One profile.</h2>
          <p>
            Each coffee is bought on its own terms. We roast it once, write down the
            curve, and stop when the cup says stop — not when the clock does.
          </p>
        </div>
      </section>

      <section className="roast-section" id="roast">
        <header className="roast-section__head">
          <span className="eyebrow">02 / Roast Log</span>
          <h2>Heat, over time.</h2>
          <p>
            Scroll the curve: charge to drop in 11 minutes 30 seconds, on a 12 kg drum
            roaster.
          </p>
        </header>
        <RoastCurve />
      </section>

      <section className="lots" id="lots">
        <header className="lots__head">
          <span className="eyebrow">03 / Current Lots</span>
          <h2>Three bags.<br />Three answers.</h2>
          <p>
            Roasted to order, dated by hand. Every label carries the lot, the process,
            and the altitude it grew at.
          </p>
        </header>
        <LotPlates />
      </section>

      <section className="bridge" aria-labelledby="bridge-title">
        <Reveal as="div" className="bridge__inner" variant="up">
          <div>
            <span className="eyebrow bridge__label">Bean to cup</span>
            <h2 className="bridge__title" id="bridge-title">
              The last step is yours.
            </h2>
            <p className="bridge__note">
              Every bag ships with a brew guide pulled from the same roast log you just scrolled.
              Cherry to dripper, one line.
            </p>
          </div>
          <div className="bridge__figure" aria-hidden="true">
            <svg viewBox="0 0 640 180" fill="none" stroke="#1e1510">
              <g strokeWidth="1.5">
                {/* cherry */}
                <circle cx="46" cy="86" r="30" fill="#b33c1e" stroke="#1e1510" />
                <path d="M46 56c8-14 20-18 30-16-4 12-14 18-30 16ZM46 56c-8-14-20-18-30-16 4 12 14 18 30 16Z" fill="#e9dfcc" />
                <path d="M30 110c12 8 22 8 32 0" stroke="#f3ecdf" />
                {/* bean */}
                <ellipse cx="150" cy="86" rx="34" ry="24" fill="#6d3a20" />
                <path d="M150 64c-10 14-10 30 0 44" stroke="#f3ecdf" strokeWidth="2" />
                {/* grinder */}
                <path d="M238 42h60l-12 46h-36l-12-46Z" fill="#e9dfcc" />
                <path d="M250 88h36v52h-36z" />
                <circle cx="268" cy="108" r="10" />
                <path d="M258 128h20M262 108h12" stroke="#b33c1e" strokeWidth="2" />
                {/* dripper */}
                <path d="M360 48h92l-26 62h-40l-26-62Z" fill="#e9dfcc" />
                <path d="M382 64h48M376 80h60" strokeDasharray="3 5" />
                <path d="M406 110v24" stroke="#b33c1e" strokeWidth="2" />
                {/* cup */}
                <path d="M500 84h78v30c0 22-16 36-39 36s-39-14-39-36V84Z" fill="#f3ecdf" />
                <path d="M578 92h14c14 0 14 24 0 24h-14" />
                <path d="M520 72c-8-10-8-18 0-26M540 72c-8-10-8-18 0-26M560 72c-8-10-8-18 0-26" stroke="#b33c1e" />
                {/* arrows and axis */}
                <g strokeDasharray="4 5">
                  <path d="M82 86h30M188 86h38M304 86h40M460 86h32" />
                </g>
                <path d="M112 86l-8-5m8 5-8 5M226 86l-8-5m8 5-8 5M344 86l-8-5m8 5-8 5M492 86l-8-5m8 5-8 5" />
                <path d="M20 164h600M20 158v12M620 158v12" strokeOpacity="0.5" />
              </g>
              <g fill="#1e1510" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em" }}>
                <text x="20" y="180">CHERRY</text>
                <text x="126" y="180">BEAN</text>
                <text x="240" y="180">GRIND</text>
                <text x="372" y="180">BREW 1:16</text>
                <text x="520" y="180">93°C / 5 MIN</text>
              </g>
            </svg>
          </div>
        </Reveal>
      </section>

      <section className="notes" id="notes">
        <div className="notes__head">
          <span className="eyebrow">04 / Tasting Notes</span>
          <h2>What's in the cup.</h2>
        </div>

        <ul className="notes__list">
          {notes.map((note) => (
            <Reveal as="li" className="note" key={note.number} variant="up">
              <span className="note__number">{note.number}</span>
              <span className="note__name">{note.name}</span>
              <span className="note__origin">{note.origin}</span>
              <span className="note__detail">{note.detail}</span>
              <span className="note__taste">{note.taste}</span>
              <span className="note__roast">{note.roast}</span>
            </Reveal>
          ))}
        </ul>

        <div className="data">
          <span>BATCH 12 KG</span>
          <span>DRUM ROASTER</span>
          <span>DEVELOPMENT 3:20—3:50</span>
          <span>REST 5 DAYS</span>
          <span>BREW 1:16 / 93°C</span>
        </div>

        <div className="endcap">
          <h2>Want the next roast before it sells out?</h2>
          <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
            Join the roast list <span aria-hidden="true">↗</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </div>

        <footer className="footer">
          <span>SLOW BURN / Roast profiles · Brew guides · Dated by hand</span>
          <span className="footer__credit">
            Original vector artwork —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Motion Commons index</a>
            {" · "}<a href="https://github.com/ramezhany/motion-commons">GitHub</a>
            {" · "}<a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
        </footer>
      </section>
    </main>
  );
}
