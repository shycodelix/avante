import { Reveal, TextReveal } from "@motion-commons/motion";
import { ApproachScene } from "./components/approach-scene";
import { HeroPlate } from "./components/hero-plate";
import { WorkPlates } from "./components/work-plates";

const projects = [
  {
    year: "2016",
    name: "Cloth Hall",
    place: "Kortrijk",
    detail: "4,200 m² / brick shell retained, roof lights added",
  },
  {
    year: "2019",
    name: "Basin 7",
    place: "Rotterdam",
    detail: "1,850 m² / grain silo converted to workspace",
  },
  {
    year: "2022",
    name: "School Yard Annex",
    place: "Utrecht",
    detail: "960 m² / daylight retrofit, no demolition",
  },
  {
    year: "2025",
    name: "Tin Works",
    place: "Sheffield",
    detail: "6,100 m² / original frame kept, volume inset",
  },
];

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="AXIS, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>AXIS</span>
          </a>
          <span className="hero__meta">Architecture / Existing Buildings</span>
          <span className="hero__meta">Rotterdam · Est. 2011</span>
        </header>

        <div className="hero__body">
          <div className="hero__main">
            <h1 className="hero__title">
              <TextReveal as="span" className="hero__line" text="Keep" split="chars" stagger={45} />
              <TextReveal as="span" className="hero__line" text="the walls." split="chars" stagger={35} />
              <TextReveal
                as="span"
                className="hero__line hero__line--accent"
                text="Change the life."
                split="chars"
                stagger={24}
              />
            </h1>

            <div className="hero__foot">
              <p className="hero__lead">
                We work inside buildings that already stand. Every project starts with a
                measured daylight study and a survey of the fabric we intend to keep.
              </p>
              <a className="button" href="#work">
                See selected work <span aria-hidden="true">↘</span>
              </a>
            </div>
          </div>

          <figure className="hero__plate">
            <HeroPlate />
            <figcaption>Fig. 01 / Section AA — Cloth Hall, Kortrijk</figcaption>
          </figure>
        </div>

        <div className="hero__cue">
          <span>Scroll / Approach → Threshold → Interior</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="intro grid-12" id="method">
        <span className="eyebrow">01 / Method</span>
        <div className="grid-12__body">
          <h2>Three moves. One building.</h2>
          <p>
            We approach the site, find the threshold, and only then draw the interior.
            The order is deliberate: what survives decides what we build.
          </p>
        </div>
      </section>

      <ApproachScene />

      <section className="plates" id="work">
        <header className="plates__head grid-12">
          <span className="eyebrow">02 / Drawing Set</span>
          <div className="grid-12__body">
            <h2>Work, reduced to three plates.</h2>
            <p>
              Survey, section, and light. Nothing here is a rendering — each plate is
              drawn from measurements taken on site.
            </p>
          </div>
        </header>
        <WorkPlates />
      </section>

      <section className="closing" id="projects">
        <div className="closing__head grid-12">
          <span className="eyebrow">03 / Built Work</span>
          <div className="grid-12__body">
            <h2>Standing evidence.</h2>
            <p>Four completed projects. Each one kept its original structure.</p>
          </div>
        </div>

        <div className="projects">
          {projects.map((project) => (
            <Reveal as="div" className="project" key={project.name} variant="up">
              <span className="project__year">{project.year}</span>
              <span className="project__name">{project.name}</span>
              <span className="project__place">{project.place}</span>
              <span className="project__detail">{project.detail}</span>
            </Reveal>
          ))}
        </div>

        <div className="endcap">
          <h2>Got a building that deserves a second life?</h2>
          <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
            Start a project <span aria-hidden="true">↗</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </div>

        <footer className="footer">
          <span>AXIS / Architecture in existing buildings · Rotterdam</span>
          <span className="footer__credit">
            Original drawings &amp; code · Built with Motion Commons ·{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Index</a>
            {" · "}
            <a href="https://github.com/RamezHany/motion-commons">GitHub</a>
            {" · "}
            <a href="https://github.com/sponsors/RamezHany">Sponsor</a>
          </span>
        </footer>
      </section>
    </main>
  );
}
