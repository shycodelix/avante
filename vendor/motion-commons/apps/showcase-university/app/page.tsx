import { Reveal, TextReveal } from "@motion-commons/motion";
import { FactGlyph, ProspectusStamp, StudioPlate } from "./components/artwork";
import { CurriculumPin } from "./components/curriculum-pin";
import { TermCounter } from "./components/term-counter";
import { WorkPlates } from "./components/work-plates";

export default function Page() {
  return (
    <main className="site" id="top">
      <div className="shell">
        <header className="masthead">
          <a className="wordmark" href="#top" aria-label="INSTITUTE, home">
            INSTITUTE<span className="wordmark__mark" aria-hidden="true" />
          </a>
          <div className="masthead__meta">
            <span className="label">Copenhagen · Independent since 2011</span>
            <span className="label">Applications open / 2026 intake</span>
          </div>
        </header>

        <section className="hero">
          <div className="hero__copy">
            <div className="hero__top">
              <span className="label">Design school / Three terms</span>
              <span className="label">Twelve places per cohort</span>
            </div>

            <TextReveal
              as="h1"
              className="hero__title"
              text="MAKE IT. THEN DEFEND IT."
              split="words"
              stagger={105}
              duration={760}
            />

            <div className="hero__foot">
              <p className="hero__lead">
                INSTITUTE is an independent design school in Copenhagen. Three
                terms, eighteen mentors, twelve places in the cohort. You leave
                with work you can explain in public.
              </p>
              <a className="button" href="#curriculum">
                See the three terms <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>

          <div className="hero__visual">
            <StudioPlate className="hero__plate" />
            <span className="label hero__visual-cap">
              Studio instrument / Compass study
            </span>
          </div>

          <div className="hero__cue" aria-hidden="true">
            <span>Scroll to begin term one</span>
            <span className="hero__cue-rule" />
          </div>
        </section>

        <div className="facts" aria-label="School at a glance">
          <div className="facts__item">
            <FactGlyph kind="terms" />
            <span className="facts__number">03</span>
            <span className="label">Terms</span>
          </div>
          <div className="facts__item">
            <FactGlyph kind="mentors" />
            <span className="facts__number">18</span>
            <span className="label">Mentors</span>
          </div>
          <div className="facts__item">
            <FactGlyph kind="seats" />
            <span className="facts__number">12</span>
            <span className="label">Cohort places</span>
          </div>
          <div className="facts__item">
            <FactGlyph kind="intake" />
            <span className="facts__number">26</span>
            <span className="label">Intake</span>
          </div>
        </div>

        <section className="intro" aria-label="Curriculum introduction">
          <span className="label">01 / Curriculum</span>
          <Reveal as="h2" className="section-title">
            Build a practice, not a portfolio.
          </Reveal>
          <p className="intro__note">
            Twelve weeks of foundations, twelve in the studio with practising
            designers, twelve on a thesis you set yourself. Every term ends in
            a room full of people who will ask why.
          </p>
        </section>
      </div>

      <CurriculumPin />

      <div className="shell">
        <TermCounter />
        <WorkPlates />

        <section className="apply" id="apply" aria-label="Apply">
          <div className="apply__head">
            <div>
              <span className="label">04 / Apply</span>
              <Reveal as="h2" className="section-title">
                Twelve seats. One cohort.
              </Reveal>
            </div>
            <div className="apply__aside">
              <p className="apply__note">
                We read portfolios, not grades. Tell us what you made, what you
                changed after critique, and what you would make next.
              </p>
              <ProspectusStamp className="apply__stamp" />
            </div>
          </div>

          <table className="ledger">
            <tbody>
              <tr>
                <th scope="row">Terms</th>
                <td>
                  Three terms of twelve weeks: foundations, studio, thesis.
                </td>
              </tr>
              <tr>
                <th scope="row">Mentors</th>
                <td>
                  Eighteen practising designers, one for every two students.
                </td>
              </tr>
              <tr>
                <th scope="row">Cohort</th>
                <td>
                  Twelve places. Small enough that every desk is known by name.
                </td>
              </tr>
              <tr>
                <th scope="row">Intake</th>
                <td>
                  2026 intake. Applications reviewed on a rolling basis.
                </td>
              </tr>
              <tr>
                <th scope="row">Teaching</th>
                <td>
                  Monday to Thursday, 09:00–17:00. Fridays are for making.
                </td>
              </tr>
              <tr>
                <th scope="row">Location</th>
                <td>
                  Refshalevej 12, Copenhagen. One studio, one critique room.
                </td>
              </tr>
            </tbody>
          </table>

          <div className="apply__foot">
            <a
              className="button button--accent"
              href="mailto:admissions@institute.school?subject=2026%20intake"
            >
              Request the prospectus <span aria-hidden="true">↗</span>
            </a>
            <span className="label">
              2026 intake · Twelve places · Copenhagen
            </span>
          </div>
        </section>

        <footer className="footer">
          <span className="footer__brand">INSTITUTE</span>
          <span className="label footer__place">
            Independent design school · Copenhagen
          </span>
          <span className="footer__credit label">
            © 2026 INSTITUTE · Built with{" "}
            <a href="https://ramezhany.github.io/motion-commons/">
              Motion Commons index
            </a>
            {" · "}
            <a href="https://github.com/RamezHany/motion-commons">GitHub</a>
            {" · "}
            <a href="https://github.com/sponsors/RamezHany">Sponsor</a>
          </span>
        </footer>
      </div>
    </main>
  );
}
