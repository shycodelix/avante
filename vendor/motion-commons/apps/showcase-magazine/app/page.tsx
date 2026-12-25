import { Reveal, TextReveal } from "@motion-commons/motion";
import { CoverPlates } from "./components/cover-plates";
import { RouteDiagram } from "./components/drawings";
import { IssueSpread } from "./components/issue-spread";

const facts = [
  { value: "06", label: "ISSUES / YEAR", note: "Every other month, without fail" },
  { value: "180", label: "PAGES / ISSUE", note: "No inserts, no sponsored pages" },
  { value: "04", label: "CORRESPONDENTS", note: "Reporting from four cities" },
  { value: "2", label: "FORMATS", note: "Print and digital, same day" },
];

const correspondents = [
  { city: "LISBON", beat: "Adaptive reuse, housing, the edges of the city" },
  { city: "ROTTERDAM", beat: "Ports, water, infrastructure at scale" },
  { city: "MEXICO CITY", beat: "Public space and building without permission" },
  { city: "OSAKA", beat: "Detail, craft, and the maintenance of things" },
];

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <header className="topbar">
          <a className="mark" href="#top" aria-label="SECTION, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>SECTION</span>
          </a>
          <nav className="topbar__nav" aria-label="Primary">
            <a href="#issue">CURRENT ISSUE</a>
            <a href="#archive">ARCHIVE</a>
            <a href="#about">ABOUT</a>
            <a href="#subscribe">SUBSCRIBE</a>
          </nav>
          <span className="topbar__meta">LISBON / EST. 2018</span>
        </header>

        <div className="hero__body">
          <p className="eyebrow">ISSUE 21 / SPRING 2026 — THE GROUND FLOOR</p>
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__line" text="BUILDINGS" split="chars" stagger={32} />
            <TextReveal
              as="span"
              className="hero__line hero__line--indent"
              text="ARE"
              split="chars"
              stagger={40}
            />
            <TextReveal
              as="span"
              className="hero__line hero__line--accent"
              text="ARGUMENTS."
              split="chars"
              stagger={28}
            />
          </h1>

          <div className="hero__foot">
            <p className="hero__lead">
              SECTION is an independent architecture magazine. Six issues a year, 180 pages
              each, reported from four cities — for people who read plans for pleasure.
            </p>
            <a className="button" href="#issue">
              READ ISSUE 21 <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        <div className="hero__folio" aria-hidden="true">
          <span>SECTION / 21</span>
          <span>180 PP</span>
          <span>PLAN · ELEVATION · SECTION</span>
          <span>PRINT + DIGITAL</span>
        </div>
      </section>

      <section className="facts" id="about" aria-label="Publication facts">
        {facts.map((fact, index) => (
          <Reveal as="div" className="fact" key={fact.label} variant="up" delay={index * 90}>
            <strong>{fact.value}</strong>
            <span className="fact__label">{fact.label}</span>
            <span className="fact__note">{fact.note}</span>
          </Reveal>
        ))}
      </section>

      <section className="intro" id="issue">
        <span className="eyebrow">00 / EDITORIAL POSITION</span>
        <div className="intro__content">
          <Reveal as="h2" className="intro__title" variant="up">
            A plan is an argument about movement. We publish the drawings and the doubts.
          </Reveal>
          <Reveal as="p" variant="up" delay={120}>
            Every issue takes one building type apart in public: the first room, the
            structural joke, the detail nobody maintained. We print the measured drawing
            next to the interview. Neither is allowed to edit the other.
          </Reveal>
        </div>
      </section>

      <IssueSpread />

      <section className="covers" id="archive">
        <div className="covers__head">
          <span className="eyebrow">01 / RECENT ISSUES</span>
          <div>
            <h2>
              Three covers.
              <br />
              No renderings.
            </h2>
            <p>
              Each cover is typeset and ruled in-house. The number is the only image:
              six issues a year, printed in one run, wrapped in uncoated paper.
            </p>
          </div>
        </div>
        <CoverPlates />
      </section>

      <section className="network">
        <span className="eyebrow">02 / FOUR CORRESPONDENTS</span>
        <div>
          <div className="network__list">
            {correspondents.map((item, index) => (
              <Reveal
                as="div"
                className="network__row"
                key={item.city}
                variant="right"
                delay={index * 80}
              >
                <span className="network__index">0{index + 1}</span>
                <h3>{item.city}</h3>
                <p>{item.beat}</p>
              </Reveal>
            ))}
          </div>
          <div className="network__map">
            <div className="network__cities" aria-label="Correspondents by city">
              {correspondents.map((item, index) => (
                <article className="network__city-card" key={`m-${item.city}`}>
                  <strong>0{index + 1} / {item.city}</strong>
                  <span>
                    {item.city === "LISBON"
                      ? "38°43′N / 9°08′W"
                      : item.city === "ROTTERDAM"
                        ? "51°55′N / 4°29′E"
                        : item.city === "MEXICO CITY"
                          ? "19°26′N / 99°08′W"
                          : "34°41′N / 135°30′E"}
                  </span>
                  <p>{item.beat}</p>
                </article>
              ))}
            </div>
            <RouteDiagram />
            <p>
              Correspondents file measured drawings with the copy. The route between cities
              is the magazine&apos;s only map — four desks, one issue.
            </p>
          </div>
        </div>
      </section>

      <section className="subscribe" id="subscribe">
        <span className="eyebrow">03 / SUBSCRIPTIONS</span>
        <h2>Read the issue before it lands.</h2>
        <p>
          €24 for a single issue. €132 for six, posted in a paper wrap with digital access
          on publication day. Printed in Ghent, shipped from Lisbon.
        </p>
        <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
          SUBSCRIBE <span aria-hidden="true">↗</span>
        </span><span className="demo-note">Demo — not bookable</span>
      </section>

      <footer className="footer">
        <span>SECTION — INDEPENDENT ARCHITECTURE MAGAZINE</span>
        <span className="footer__credit">
          Original drawings and code · Built with Motion Commons.{" "}
          <a href="https://ramezhany.github.io/motion-commons/">Index ↗</a> ·{" "}
          <a href="https://github.com/RamezHany/motion-commons">GitHub ↗</a> ·{" "}
          <a href="https://github.com/sponsors/RamezHany">Sponsor ↗</a>
        </span>
        <span>Six issues / 180 pages / print + digital</span>
      </footer>
    </main>
  );
}
