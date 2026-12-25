import { ImageReveal, Parallax, Reveal, TextReveal } from "@motion-commons/motion";
import { FilmStrip, Sprockets } from "./components/film-strip";
import { FormatStoryboard } from "./components/format-storyboards";
import { ShotSequence } from "./components/shot-sequence";

const FACTS = [
  { value: "24", label: "FPS" },
  { value: "12", label: "CREWS" },
  { value: "03", label: "FORMATS" },
  { value: "2026", label: "SLATE" },
];

const FORMATS = [
  {
    number: "01",
    title: "DOCUMENTARY",
    spec: "4K / LONG FORM",
    art: "doc",
    detail:
      "Long observation, small crew. We stay long enough for the room to forget the camera and for the scene to change on its own.",
    delivery: "SHOOT 4—8 WEEKS / EDIT 10 WEEKS",
  },
  {
    number: "02",
    title: "NARRATIVE",
    spec: "35MM / 2.39:1",
    art: "narrative",
    detail:
      "Shot on film where the story asks for weight. One camera, a tight rehearsal, and enough stock to protect the take.",
    delivery: "PREP 6 WEEKS / SHOOT 12 DAYS",
  },
  {
    number: "03",
    title: "BRANDED",
    spec: "24 FPS / 6—60S",
    art: "branded",
    detail:
      "The same crew discipline on a shorter clock. Six to sixty seconds, built frame by frame against a fixed delivery spec.",
    delivery: "SHOOT 2 DAYS / DELIVERY 10 DAYS",
  },
];

const SLATE = [
  {
    code: "F24—01",
    title: "THE LONG SHORE",
    format: "Documentary / 4K",
    window: "Delivery Q2 2026",
    status: "IN EDIT",
  },
  {
    code: "F24—02",
    title: "NIGHT SHIFT",
    format: "Narrative / 35mm",
    window: "Principal photography, September",
    status: "PREP",
  },
  {
    code: "F24—03",
    title: "OPEN WATER",
    format: "Branded / 24 fps",
    window: "Six films, rolling delivery",
    status: "SHOOTING",
  },
];

const DELIVERY = [
  {
    item: "DAILIES",
    spec: "24 fps proxies with synced sound",
    turn: "Within 12 hours of wrap",
  },
  {
    item: "MASTERS",
    spec: "4K file, 35mm scan, Rec.709 and DCP",
    turn: "On the agreed delivery date",
  },
  {
    item: "ARCHIVE",
    spec: "Labelled drives plus the edit project",
    turn: "Held for five years",
  },
];

export default function Page() {
  return (
    <main className="site">
      <div className="shell">
        <header className="masthead">
          <a className="masthead__brand" href="#top" aria-label="FRAME / 24 home">
            FRAME<span>/24</span>
          </a>
          <div className="masthead__meta">
            <span className="eyebrow">Film studio</span>
            <span className="eyebrow">2026 slate / open for briefs</span>
          </div>
        </header>
      </div>

      <section className="hero shell" id="top">
        <div className="hero__top">
          <span className="eyebrow">Documentary / narrative / branded</span>
          <span className="eyebrow">London · Lisbon · since 2011</span>
        </div>

        <TextReveal
          as="h1"
          className="hero__title"
          text="EVERY FRAME EARNS ITS PLACE."
          split="words"
          mode="inView"
          stagger={90}
          duration={820}
        />

        <div className="hero__foot">
          <Reveal as="p" className="hero__lead" variant="up" delay={240}>
            FRAME / 24 is a film studio with twelve crews working in three
            formats. We shoot at 24 frames a second, rehearse hard, and cut what
            holds up when the music is off.
          </Reveal>
          <Reveal variant="up" delay={360}>
            <a className="button" href="#sequence">
              See how a shot moves <span aria-hidden="true">↓</span>
            </a>
          </Reveal>
        </div>

        <div className="hero__cue">
          <span>Scroll from slate to take to cut</span>
          <span className="hero__cue-line" aria-hidden="true" />
        </div>
      </section>

      <div className="band shell">
        {FACTS.map((fact) => (
          <div className="band__cell" key={fact.label}>
            <span className="band__value">{fact.value}</span>
            <span className="eyebrow">{fact.label}</span>
          </div>
        ))}
      </div>

      <ShotSequence />

      <FilmStrip
        className="shell filmstrip--between"
        label="FRAME / 24 · ONE SHOT, THREE STATES"
        frames={["SLATE", "TAKE", "CUT"]}
      />

      <section className="formats" id="formats">
        <div className="shell">
          <div className="section-head">
            <span className="eyebrow">03 / Three formats</span>
            <Reveal as="h2" className="section-title" variant="up" duration={800}>
              One standard. Three ways to shoot it.
            </Reveal>
            <p className="section-head__note">
              The crew, the camera and the schedule change. The discipline does
              not: a clear frame, a clean sound track, and a file that opens
              years later.
            </p>
          </div>

          <div className="formats__plates">
            <Parallax className="formats__ghost" distance={200} axis="y" reverse>
              <span aria-hidden="true">24</span>
            </Parallax>

            <div className="plate-grid">
              {FORMATS.map((format, index) => (
                <ImageReveal
                  key={format.number}
                  className="plate-wrap"
                  direction={index === 1 ? "left" : "up"}
                  duration={900}
                  delay={index * 140}
                >
                  <article className="plate">
                    <div className="plate__top">
                      <span className="eyebrow">
                        {format.number} / {format.spec}
                      </span>
                      <span className="plate__mark" aria-hidden="true" />
                    </div>

                    <div className="frame-art">
                      <FormatStoryboard art={format.art as "doc" | "narrative" | "branded"} />
                    </div>

                    <div className="plate__foot">
                      <h3>{format.title}</h3>
                      <p>{format.detail}</p>
                      <span className="plate__meta">{format.delivery}</span>
                    </div>
                  </article>
                </ImageReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <FilmStrip
        className="shell filmstrip--between"
        label="FRAME / 24 · THREE WAYS TO SHOOT IT"
        frames={["DOCUMENTARY", "NARRATIVE", "BRANDED"]}
      />

      <section className="slate" id="slate">
        <div className="shell">
          <div className="section-head section-head--split">
            <div>
              <span className="eyebrow">04 / 2026 slate</span>
              <Reveal as="h2" className="section-title" variant="up">
                Three films in motion.
              </Reveal>
            </div>
            <p className="section-head__note">
              One film in the edit, one in preparation, one shooting on a rolling
              delivery. Each has a named producer and a fixed delivery window.
            </p>
          </div>

          <ul className="slate__list">
            {SLATE.map((film) => (
              <li key={film.code}>
                <span className="slate__code">
                  <Sprockets count={7} />
                  {film.code}
                </span>
                <span className="slate__title">{film.title}</span>
                <span className="slate__format">{film.format}</span>
                <span className="slate__window">{film.window}</span>
                <span className="slate__status">{film.status}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="delivery" id="delivery">
        <div className="shell">
          <div className="section-head section-head--split">
            <div>
              <span className="eyebrow">05 / Delivery</span>
              <Reveal as="h2" className="section-title" variant="up">
                What you receive.
              </Reveal>
            </div>
            <p className="section-head__note">
              No hidden hand-offs and no mystery files. The spec below is the
              spec in the contract.
            </p>
          </div>

          <ul className="delivery__list">
            {DELIVERY.map((row) => (
              <li key={row.item}>
                <span className="eyebrow">{row.item}</span>
                <span className="delivery__spec">{row.spec}</span>
                <span className="delivery__turn">{row.turn}</span>
              </li>
            ))}
          </ul>

          <div className="close">
            <Reveal as="h2" className="close__title" variant="up">
              Bring the brief. We will bring the crew.
            </Reveal>
            <div className="close__foot">
              <a
                className="button button--accent"
                href="mailto:slate@frame24.studio?subject=FRAME%2024%20brief"
              >
                Start a project <span aria-hidden="true">↗</span>
              </a>
              <span className="eyebrow">FRAME / 24 / 12 CREWS</span>
            </div>
          </div>
        </div>
      </section>

      <footer className="site-footer shell">
        <div className="site-footer__row">
          <span>FRAME / 24 · London · Lisbon</span>
          <span>24 fps · 03 formats · 2026 slate</span>
        </div>
        <div className="site-footer__credit">
          <span>Original drawings and code · Built with Motion Commons.</span>
          <nav className="footer__links" aria-label="Project links">
            <a href="https://ramezhany.github.io/motion-commons/">Index ↗</a>
            <a href="https://github.com/RamezHany/motion-commons">GitHub ↗</a>
            <a href="https://github.com/sponsors/RamezHany">Sponsor ↗</a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
