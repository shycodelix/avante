import {
  ImageReveal,
  Reveal,
  TextReveal,
} from "@motion-commons/motion";
import { Worlds } from "./components/worlds";
import { LevelMap } from "./components/level-map";
import { PlatePixelField, StudioRosterArt } from "./components/pixel-art";

export default function Page() {
  return (
    <main className="site">
      <div className="shell">
        <header className="masthead">
          <a className="masthead__brand" href="#top" aria-label="PIXEL / FORGE home">
            PIXEL<span> / </span>FORGE
          </a>
          <div className="masthead__meta">
            <span className="eyebrow">Independent game studio</span>
            <span className="eyebrow">Montréal, QC · Est. 2018</span>
          </div>
        </header>
      </div>

      <section className="hero shell" id="top">
        <div className="hero__top">
          <span className="eyebrow">Studio file / 2026</span>
          <span className="eyebrow">12 people / 1 engine / 3 titles</span>
        </div>

        <TextReveal
          as="h1"
          className="hero__title"
          text="WE BUILD WORLDS THAT FIGHT BACK."
          split="words"
          mode="inView"
          stagger={70}
          duration={780}
        />

        <div className="hero__foot">
          <p className="hero__lead">
            HOLLOW SIGNAL ships in 2026. You descend a basalt quarry, cut your
            own routes, and carry the light you find. Every change stays changed
            until the run ends. No publisher, no padding, no map.
          </p>
          <a className="button" href="#worlds">
            Enter the worlds <span aria-hidden="true">↓</span>
          </a>
        </div>

        <div className="hero__cue">
          <span>Scroll to traverse</span>
          <span className="hero__cue-line" aria-hidden="true" />
        </div>
      </section>

      <div className="band shell">
        <span>HOLLOW SIGNAL / Q3 2026</span>
        <span>12 PEOPLE / SELF-FUNDED</span>
        <span>FORGE/1 / 64³ CHUNKS</span>
        <span>PC FIRST / CONSOLE LATER</span>
      </div>

      <Worlds />
      <LevelMap />

      <section className="story" id="notes">
        <div className="shell">
          <div className="section-head section-head--split">
            <div>
              <span className="eyebrow">03 / Field notes</span>
              <Reveal as="h2" className="section-title" variant="up" duration={800}>
                Built block by block.
              </Reveal>
            </div>
            <p className="section-head__note">
              Each sector is streamed in 64³ chunks, lit by one fixed sun angle,
              and tested on a six-year-old laptop. We cut anything that needs a
              loading screen. What remains is a world you can hold in your head.
            </p>
          </div>

          <div className="story__plates"><div className="plate-grid">
              <ImageReveal className="plate-wrap" direction="up" duration={900}>
                <article className="plate plate--one">
                  <div className="plate__top">
                    <span className="plate__index">PLATE 01 / BASALT GRID</span>
                    <span className="plate__coords">45.50° N / 73.57° W</span>
                  </div>
                  <div className="plate__field" aria-hidden="true">
                    <PlatePixelField variant="basalt" />
                  </div>
                  <p className="plate__note">
                    Quarry sector, chunk 04-12. Eight-metre step height, sun
                    fixed at 14:00.
                  </p>
                </article>
              </ImageReveal>

              <ImageReveal
                className="plate-wrap"
                direction="right"
                delay={120}
                duration={900}
              >
                <article className="plate plate--two">
                  <div className="plate__top">
                    <span className="plate__index">PLATE 02 / CABLE RUN</span>
                    <span className="plate__coords">DEPTH −240 M</span>
                  </div>
                  <div className="plate__field" aria-hidden="true">
                    <PlatePixelField variant="cable" />
                  </div>
                  <p className="plate__note">
                    Hollow sector. Service corridors at four widths; light
                    sources are carryable and finite.
                  </p>
                </article>
              </ImageReveal>

              <ImageReveal
                className="plate-wrap plate-wrap--wide"
                direction="up"
                delay={160}
                duration={900}
              >
                <article className="plate plate--three">
                  <div className="plate__top">
                    <span className="plate__index">PLATE 03 / THE SPIRE</span>
                    <span className="plate__coords">ALTITUDE +1,800 M</span>
                  </div>
                  <div className="plate__field" aria-hidden="true">
                    <PlatePixelField variant="spire" />
                  </div>
                  <p className="plate__note">
                    Signal sector. A dead relay tower, climbed on foot, one
                    floor per save point.
                  </p>
                </article>
              </ImageReveal>
            </div>
          </div>
        </div>
      </section>

      <section className="close" id="studio">
        <div className="shell">
          <div className="section-head section-head--split">
            <div>
              <span className="eyebrow">04 / The studio</span>
              <Reveal as="h2" className="section-title" variant="up">
                Twelve people. No publisher.
              </Reveal>
            </div>
            <p className="section-head__note">
              Five engineers, three artists, two designers, one composer, one
              producer. We fund the work ourselves, set the schedule ourselves,
              and ship when it is finished.
            </p>
          </div>

          <StudioRosterArt />

          <table className="specs">
            <tbody>
              <tr>
                <th scope="row">Titles</th>
                <td>
                  HOLLOW SIGNAL (2026) · DRIFT LINE (2027) · IRON MERIDIAN (in
                  preproduction)
                </td>
              </tr>
              <tr>
                <th scope="row">Release</th>
                <td>
                  HOLLOW SIGNAL, Q3 2026 on PC. Console version follows after
                  the first balance pass.
                </td>
              </tr>
              <tr>
                <th scope="row">Engine</th>
                <td>
                  FORGE/1, built in house: 64³ voxel chunk streaming, one fixed
                  sun, 8 ms frame budget, 60 fps target on mid-range hardware.
                </td>
              </tr>
              <tr>
                <th scope="row">Team</th>
                <td>
                  12 people in Montréal. Self-funded since 2018; no outside
                  publisher and no live-service roadmap.
                </td>
              </tr>
            </tbody>
          </table>

          <div className="close__foot">
            <a
              className="button button--accent"
              href="mailto:build@pixel-forge.studio?subject=HOLLOW%20SIGNAL%20build%20request"
            >
              Request the 2026 build <span aria-hidden="true">↗</span>
            </a>
            <span className="eyebrow">PIXEL / FORGE — FILE 2026.01</span>
          </div>
        </div>
      </section>

      <footer className="site-footer shell">
        <div className="site-footer__brand">
          <span>PIXEL / FORGE · Montréal, QC</span>
          <span>Original art and code · Built with Motion Commons.</span>
        </div>
        <nav className="site-footer__links" aria-label="Project links">
          <a href="https://ramezhany.github.io/motion-commons/">Index ↗</a>
          <a href="https://github.com/RamezHany/motion-commons">GitHub ↗</a>
          <a href="https://github.com/sponsors/RamezHany">Sponsor ↗</a>
        </nav>
      </footer>
    </main>
  );
}
