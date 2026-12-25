import { Reveal, TextReveal } from "@motion-commons/motion";
import { CasePlates } from "./components/case-plates";
import { ProcessPin } from "./components/process-pin";
import { SpecimenScrub } from "./components/specimen-scrub";

const facts = [
  { value: "08", label: "PEOPLE", note: "One floor, one team" },
  { value: "04", label: "DISCIPLINES", note: "No outsourced decisions" },
  { value: "12", label: "WEEKS", note: "Fixed scope, fixed team" },
  { value: "01", label: "AT A TIME", note: "Full attention, no rotation" },
];

const disciplines = [
  { name: "Identity", note: "Marks, type, colour — and the rules that keep them honest." },
  { name: "Digital", note: "Sites and products drawn from the same system as the print." },
  { name: "Editorial", note: "Books and reports with an argument worth 300 pages." },
  { name: "Environment", note: "Signage and space, drawn at 1:1 and checked on site." },
];

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <header className="topbar">
          <a className="mark" href="#top" aria-label="GRID / 08, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>GRID / 08</span>
          </a>
          <nav className="topbar__nav" aria-label="Primary">
            <a href="#studio">STUDIO</a>
            <a href="#method">METHOD</a>
            <a href="#work">WORK</a>
            <a href="#contact">CONTACT</a>
          </nav>
          <span className="topbar__place">COPENHAGEN / 55.67°N</span>
        </header>

        <div className="hero__body">
          <p className="eyebrow">INDEPENDENT DESIGN STUDIO / EST. 2016</p>
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__line" text="IDENTITY" split="chars" stagger={30} />
            <TextReveal
              as="span"
              className="hero__line hero__line--indent"
              text="BUILT TO"
              split="chars"
              stagger={26}
            />
            <TextReveal
              as="span"
              className="hero__line hero__line--accent"
              text="WORK."
              split="chars"
              stagger={34}
            />
          </h1>

          <div className="hero__foot">
            <p className="hero__lead">
              Eight designers, four disciplines, one twelve-week engagement at a time. We
              write the rules first, then prove them on the hardest page in the building.
            </p>
            <a className="button" href="#contact">
              START A PROJECT <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        <div className="hero__rule" aria-hidden="true">
          <span />
          <span />
          <span />
          <span className="is-live" />
        </div>

        <div className="hero__cue">
          <span>SCROLL / EXAMINE / DECIDE</span>
          <span aria-hidden="true">↓</span>
        </div>
      </section>

      <section className="facts" id="studio" aria-label="Studio facts">
        {facts.map((fact, index) => (
          <Reveal as="div" className="fact" key={fact.label} variant="up" delay={index * 90} threshold={0.08}>
            <strong>{fact.value}</strong>
            <span className="fact__label">{fact.label}</span>
            <span className="fact__note">{fact.note}</span>
          </Reveal>
        ))}
      </section>

      <SpecimenScrub />

      <section className="intro" id="approach">
        <span className="eyebrow">00 / POSITION</span>
        <div className="intro__content">
          <TextReveal
            as="h2"
            className="intro__title"
            text="We design the rules, then we prove them in public."
            split="words"
            mode="inView"
            stagger={55}
          />
          <Reveal as="p" variant="up" threshold={0.08}>
            A brand is not a drawing. It is a set of decisions repeated under pressure —
            on a spreadsheet, a truck, a ticket stub. Our work is measured by how little
            explanation it needs in year three.
          </Reveal>
          <div className="intro__proof" aria-hidden="true">
            <svg className="proof-svg" viewBox="0 0 640 120" preserveAspectRatio="none">
              <g fill="none" stroke="currentColor" strokeWidth="1.2">
                {Array.from({ length: 13 }, (_, i) => (
                  <path key={`v${i}`} d={`M${i * 50 + 20} 12v96`} className="proof-grid" />
                ))}
                {Array.from({ length: 5 }, (_, i) => (
                  <path key={`h${i}`} d={`M20 ${i * 24 + 12}h600`} className="proof-grid" />
                ))}
                <rect x="70" y="28" width="140" height="64" className="proof-block" />
                <rect x="240" y="28" width="90" height="28" className="proof-accent" />
                <rect x="240" y="64" width="200" height="28" className="proof-block" />
                <rect x="470" y="28" width="120" height="64" className="proof-accent" />
              </g>
            </svg>
            <span>01 / SPECIMEN RESOLVED → 02 / METHOD IN MOTION</span>
          </div>
        </div>
      </section>

      <div id="method">
        <ProcessPin />
      </div>

      <section className="cases" id="work">
        <div className="cases__head">
          <span className="eyebrow">03 / SELECTED WORK</span>
          <div>
            <h2>
              Three systems.
              <br />
              Still in use.
            </h2>
            <p>
              Each plate is drawn from the delivered work: a mark, a page, and a route
              through a room. No renderings, no invented surfaces.
            </p>
          </div>
        </div>
        <CasePlates />
      </section>

      <section className="capabilities" id="disciplines">
        <span className="eyebrow">04 / FOUR DISCIPLINES</span>
        <div className="capabilities__list">
          {disciplines.map((item, index) => (
            <Reveal as="div" className="capability" key={item.name} variant="clip" delay={index * 80} threshold={0.08}>
              <span className="capability__index">0{index + 1}</span>
              <h3>{item.name}</h3>
              <p>{item.note}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="endcap" id="contact">
        <span className="eyebrow">05 / NEXT ENGAGEMENT</span>
        <h2>Got a system that needs to hold?</h2>
        <p>Booking two projects for Q2 2027. Send the problem, not a brief.</p>
        <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
          WRITE TO THE STUDIO <span aria-hidden="true">↗</span>
        </span><span className="demo-note">Demo — not bookable</span>
      </section>

      <footer className="footer">
        <div className="footer__brand">
          <span>GRID / 08 — INDEPENDENT DESIGN STUDIO</span>
          <span>Original art and code · Built with Motion Commons.</span>
        </div>
        <nav className="footer__links" aria-label="Project links">
          <a href="/motion-commons/">Back to index</a>
          <a href="https://github.com/RamezHany/motion-commons">GitHub</a>
          <a href="https://github.com/sponsors/RamezHany">Sponsor</a>
        </nav>
      </footer>
    </main>
  );
}
