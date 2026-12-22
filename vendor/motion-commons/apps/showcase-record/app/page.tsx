import { Reveal, TextReveal } from "@motion-commons/motion";
import { VinylChapter } from "./components/vinyl-chapter";
import { TrackTimeline } from "./components/track-timeline";
import { SleevePlates } from "./components/sleeve-plates";
import { MatrixBand } from "./components/matrix-band";

export default function Page() {
  return (
    <main className="site">
      <div className="shell">
        <header className="masthead">
          <a className="masthead__brand" href="#top" aria-label="SIDE A home">
            SIDE<span>A</span>
          </a>
          <div className="masthead__meta">
            <span className="eyebrow">Chicago, IL · Est. 2019</span>
            <span className="eyebrow">Catalogue SA—001 / SA—018</span>
          </div>
        </header>
      </div>

      <section className="hero shell" id="top">
        <div className="hero__top">
          <span className="eyebrow">Independent label / One format</span>
          <span className="eyebrow">33⅓ rpm since the first pressing</span>
        </div>

        <TextReveal
          as="h1"
          className="hero__title"
          text="EIGHTEEN RECORDS. ONE SPEED."
          split="words"
          mode="inView"
          stagger={90}
          duration={820}
        />

        <div className="hero__foot">
          <p className="hero__lead">
            SIDE A is a Chicago label with one format: 33⅓ rpm vinyl. Eighteen
            titles in the catalogue, cut loud and pressed in runs of 500. Every
            sleeve is printed in two colours and collated by hand.
          </p>
          <a className="button" href="#grooves">
            Turn the record <span aria-hidden="true">↓</span>
          </a>
        </div>

        <div className="hero__cue">
          <span>Scroll / side A to side B</span>
          <span className="hero__cue-line" aria-hidden="true" />
        </div>
      </section>

      <div className="ticker shell" aria-label="Label facts">
        <span>SA—001 / SA—018</span>
        <span>33⅓ RPM</span>
        <span>2026 ROSTER</span>
        <span>PRESSED IN CHICAGO</span>
      </div>

      <VinylChapter />
      <TrackTimeline />
      <SleevePlates />
      <MatrixBand />

      <section className="ledger shell" id="catalogue">
        <div className="ledger__head">
          <div>
            <span className="eyebrow">04 / Catalogue</span>
            <Reveal as="h2" className="section-title" variant="up">
              Nothing pressed twice.
            </Reveal>
          </div>
          <p className="ledger__note">
            The 2026 roster is five acts, one release each. When a run is gone,
            the matrix is retired. The catalogue stops at eighteen and stays
            there.
          </p>
        </div>

        <table className="ledger__table">
          <tbody>
            <tr>
              <th scope="row">Releases</th>
              <td>18 titles, SA—001 through SA—018</td>
            </tr>
            <tr>
              <th scope="row">Speed</th>
              <td>33⅓ rpm, cut at half speed from the master tapes</td>
            </tr>
            <tr>
              <th scope="row">Pressing plant</th>
              <td>
                Lakeshore Press, Chicago — 180 g black vinyl, hand-stamped
                matrix, 500 per title
              </td>
            </tr>
            <tr>
              <th scope="row">2026 roster</th>
              <td>
                Alma Grey / Noor &amp; The Shift / Dusk Transit / The Quiet Hour
                / Velvet Static
              </td>
            </tr>
            <tr>
              <th scope="row">Sleeves</th>
              <td>Two-colour silkscreen, 300 g board, numbered on the back</td>
            </tr>
          </tbody>
        </table>

        <div className="ledger__foot">
          <a
            className="button button--accent"
            href="mailto:orders@sidea.records?subject=SIDE%20A%20catalogue"
          >
            Request the catalogue <span aria-hidden="true">↗</span>
          </a>
          <span className="eyebrow">Chicago · 33⅓ · No repress</span>
        </div>
      </section>

      <footer className="site-footer shell">
        <span>SIDE A · Chicago, IL</span>
        <span className="site-footer__credit">
          Original vector artwork —{" "}
          <a href="https://ramezhany.github.io/motion-commons/">
            Motion Commons index
          </a>{" "}
          · <a href="https://github.com/ramezhany/motion-commons">GitHub</a>{" "}
          · <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
        </span>
      </footer>
    </main>
  );
}
