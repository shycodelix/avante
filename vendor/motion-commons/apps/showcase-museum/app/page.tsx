import { Reveal, TextReveal } from "@motion-commons/motion";
import { HallWalk } from "./components/hall-walk";
import { ArtefactPlates } from "./components/artefact-plates";
import { FloorPlanArt, StatGlyph } from "./components/illustrations";

export default function Page() {
  return (
    <main className="site" id="top">
      <div className="shell">
        <header className="masthead">
          <a className="wordmark" href="#top" aria-label="ARCHIVE, home">
            ARCHIVE<span className="wordmark__mark" aria-hidden="true" />
          </a>
          <div className="masthead__meta">
            <span className="label">Rotterdam, NL · Est. 1998</span>
            <span className="label">Four galleries · 220 objects</span>
          </div>
        </header>

        <section className="hero">
          <div className="hero__top">
            <span className="label">Museum of design / Permanent collection</span>
            <span className="label">Rearranged every six weeks</span>
          </div>

          <TextReveal
            as="h1"
            className="hero__title"
            text="EVERY OBJECT IS AN ARGUMENT."
            split="words"
            stagger={95}
            duration={780}
          />

          <div className="hero__foot">
            <p className="hero__lead">
              ARCHIVE is a design museum in Rotterdam. Four galleries hold 220
              objects — chairs, signs, packaging and tools — in an arrangement
              that changes every six weeks.
            </p>
            <a className="button" href="#galleries">
              Walk the galleries <span aria-hidden="true">↓</span>
            </a>
          </div>

          <div className="hero__cue" aria-hidden="true">
            <span>Scroll to enter</span>
            <span className="hero__cue-rule" />
          </div>
        </section>

        <div className="facts" aria-label="Museum at a glance">
          <div className="facts__item">
            <StatGlyph kind="rooms" className="facts__glyph" />
            <span className="facts__number">04</span>
            <span className="label">Galleries</span>
          </div>
          <div className="facts__item">
            <StatGlyph kind="objects" className="facts__glyph" />
            <span className="facts__number">220</span>
            <span className="label">Objects on display</span>
          </div>
          <div className="facts__item">
            <StatGlyph kind="rotation" className="facts__glyph" />
            <span className="facts__number">06</span>
            <span className="label">Week rotation</span>
          </div>
          <div className="facts__item">
            <StatGlyph kind="hours" className="facts__glyph" />
            <span className="facts__number">W—S</span>
            <span className="label">Open Wednesday–Sunday</span>
          </div>
        </div>

        <section className="intro" aria-label="The floor">
          <span className="label">01 / The floor</span>
          <Reveal as="h2" className="section-title">
            Three rooms, in order.
          </Reveal>
          <p className="intro__note">
            Forms, signs, systems. A twenty-minute walk through the collection,
            reset every six weeks so the same object never sits in the same
            light twice.
          </p>
          <figure className="intro__plan">
            <FloorPlanArt />
            <figcaption className="label">Plan / three rooms, one floor</figcaption>
          </figure>
        </section>
      </div>

      <HallWalk />

      <div className="shell">
        <ArtefactPlates />

        <section className="visit" id="visit" aria-label="Visit">
          <div className="visit__head">
            <div>
              <span className="label">03 / Visit</span>
              <Reveal as="h2" className="section-title">
                Come and look slowly.
              </Reveal>
            </div>
            <p className="visit__note">
              The museum is open Wednesday–Sunday. No timed entry, no audio
              guide; the labels are short on purpose.
            </p>
          </div>

          <table className="ledger">
            <tbody>
              <tr>
                <th scope="row">Galleries</th>
                <td>Four rooms — 01 Forms, 02 Signs, 03 Systems, plus the study alcove.</td>
              </tr>
              <tr>
                <th scope="row">Collection</th>
                <td>220 objects on display, drawn from a holding of roughly 9,000.</td>
              </tr>
              <tr>
                <th scope="row">Rotation</th>
                <td>Every six weeks. The next arrangement is installed overnight.</td>
              </tr>
              <tr>
                <th scope="row">Hours</th>
                <td>
                  Open Wednesday–Sunday, 10:00–18:00. Thursday until 21:00.
                  Monday and Tuesday closed.
                </td>
              </tr>
              <tr>
                <th scope="row">Address</th>
                <td>Museumplein 8, 1071 DJ Rotterdam. Tram 5 or 25 to Museumplein.</td>
              </tr>
              <tr>
                <th scope="row">Admission</th>
                <td>€12 standard, €8 reduced. Under 18s free.</td>
              </tr>
            </tbody>
          </table>

          <div className="visit__foot">
            <a
              className="button button--accent"
              href="mailto:visit@archive.museum?subject=Plan%20a%20visit"
            >
              Plan your visit <span aria-hidden="true">↗</span>
            </a>
            <span className="label">Wednesday–Sunday · 10:00–18:00</span>
          </div>
        </section>

        <footer className="footer">
          <span className="footer__brand">ARCHIVE</span>
          <span className="label">Museum of design · Rotterdam</span>
          <span className="label">© 2026 ARCHIVE</span>
          <span className="footer__credit label">
            Original vector drawings —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Motion Commons index</a>{" "}
            · <a href="https://github.com/ramezhany/motion-commons">GitHub</a> ·{" "}
            <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
        </footer>
      </div>
    </main>
  );
}
