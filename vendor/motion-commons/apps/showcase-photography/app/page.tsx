import {
  ImageReveal,
  Reveal,
  TextReveal,
} from "@motion-commons/motion";
import { SeriesWalk } from "./components/series-walk";
import { GalleryRail } from "./components/gallery-rail";
import { SceneArt, type SceneKind } from "./components/scene-art";

const prints: Array<{
  plate: string;
  title: string;
  meta: string;
  kind: SceneKind;
  wide?: boolean;
  direction: "up" | "left" | "right";
  delay?: number;
}> = [
  {
    plate: "01",
    title: "LOW TIDE / CASCAIS",
    meta: "06:14 · ISO 100 · F11 · 40 × 50 CM",
    kind: "tide",
    wide: true,
    direction: "up",
  },
  {
    plate: "02",
    title: "NORTH WINDOW / COPENHAGEN",
    meta: "09:02 · ISO 200 · F8 · 60 × 75 CM",
    kind: "window",
    direction: "right",
    delay: 120,
  },
  {
    plate: "03",
    title: "NIGHT TRANSIT / LISBON",
    meta: "23:58 · ISO 800 · F2.8 · 40 × 50 CM",
    kind: "transit",
    direction: "left",
    delay: 160,
  },
  {
    plate: "04",
    title: "NIGHT TRANSIT / BERLIN",
    meta: "01:15 · ISO 1600 · F4 · 40 × 50 CM",
    kind: "night",
    wide: true,
    direction: "up",
    delay: 100,
  },
];

const contactSheet = [
  { frame: "01A", series: "LOW TIDE", place: "Cascais", exif: "6×6 · F11 · 1/125", kind: "tide" as SceneKind },
  { frame: "02C", series: "NORTH WINDOW", place: "Copenhagen", exif: "6×7 · F8 · 1/60", kind: "window" as SceneKind },
  { frame: "03F", series: "NIGHT TRANSIT", place: "Lisbon", exif: "35mm · F2.8 · 1/15", kind: "transit" as SceneKind },
  { frame: "04B", series: "NIGHT TRANSIT", place: "Berlin", exif: "35mm · F4 · 8s", kind: "night" as SceneKind },
  { frame: "01D", series: "LOW TIDE", place: "Cascais", exif: "6×6 · F16 · 1/60", kind: "tide" as SceneKind },
  { frame: "02A", series: "NORTH WINDOW", place: "Copenhagen", exif: "6×7 · F5.6 · 1/30", kind: "window" as SceneKind },
];

export default function Page() {
  return (
    <main className="site">
      <div className="shell">
        <header className="masthead">
          <a className="masthead__brand" href="#top" aria-label="STILL / HERE home">
            STILL<span> / </span>HERE
          </a>
          <div className="masthead__meta">
            <span className="eyebrow">Portfolio / Vol. 03</span>
            <span className="eyebrow">Lisbon · Copenhagen</span>
          </div>
        </header>
      </div>

      <section className="hero shell" id="top">
        <div className="hero__top">
          <span className="eyebrow">Silver gelatin / 2024—2026</span>
          <span className="eyebrow">24 prints / 3 series</span>
        </div>

        <TextReveal
          as="h1"
          className="hero__title"
          text="A PLACE, HELD STILL."
          split="words"
          mode="inView"
          stagger={75}
          duration={820}
        />

        <div className="hero__foot">
          <p className="hero__lead">
            Twenty-four prints made across two years: salt flats at first
            light, rooms measured by winter light, and the last buses in two
            cities. Every print is an edition of twelve, plus two artist
            proofs. Numbered and packed by hand.
          </p>
          <a className="button" href="#series">
            See the series <span aria-hidden="true">↓</span>
          </a>
        </div>

        <div className="hero__cue">
          <span>Scroll to view the work</span>
          <span className="hero__cue-line" aria-hidden="true" />
        </div>
      </section>

      <div className="band shell">
        <span>24 PRINTS / 3 SERIES</span>
        <span>EDITION OF 12 + 2 AP</span>
        <span>HAND PRINTED / NUMBERED</span>
        <span>2024—2026</span>
      </div>

      <SeriesWalk />

      <section className="gallery" id="prints">
        <div className="shell">
          <div className="section-head section-head--split">
            <div>
              <span className="eyebrow">02 / The prints</span>
              <Reveal as="h2" className="section-title" variant="up" duration={800}>
                The frame is the evidence.
              </Reveal>
            </div>
            <p className="section-head__note">
              Nothing is composited. Eight frames per series, developed and
              printed in batches of four, with the border left visible so the
              edge of the negative stays part of the work.
            </p>
          </div>

          <GalleryRail />

          <div className="gallery__plates"><div className="print-grid">
              {prints.map((print) => (
                <ImageReveal
                  key={print.plate}
                  className={`print-wrap${print.wide ? " print-wrap--wide" : ""}`}
                  direction={print.direction}
                  delay={print.delay}
                  duration={900}
                >
                  <article className={`print print--${print.kind}`}>
                    <div className="print__mat">
                      <SceneArt kind={print.kind} />
                    </div>
                    <div className="print__caption">
                      <span className="print__index">PLATE {print.plate}</span>
                      <span className="print__title">{print.title}</span>
                      <span className="print__meta">{print.meta}</span>
                    </div>
                  </article>
                </ImageReveal>
              ))}
            </div>
          </div>

          <div className="contact-sheet">
            <div className="contact-sheet__head">
              <span className="eyebrow">Contact sheet / proof set</span>
              <p>
                Six frames from the working sheets. Captions carry the series,
                place, and EXIF as filed in the studio binder.
              </p>
            </div>
            <div className="contact-sheet__grid">
              {contactSheet.map((cell) => (
                <figure className="contact-cell" key={cell.frame}>
                  <div className="contact-cell__frame">
                    <SceneArt kind={cell.kind} />
                  </div>
                  <figcaption>
                    <span className="contact-cell__frame-no">{cell.frame}</span>
                    <span className="contact-cell__series">{cell.series}</span>
                    <span className="contact-cell__place">{cell.place}</span>
                    <span className="contact-cell__exif">{cell.exif}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="close" id="editions">
        <div className="shell">
          <div className="section-head section-head--split">
            <div>
              <span className="eyebrow">03 / Editions</span>
              <Reveal as="h2" className="section-title" variant="up">
                Made in small numbers.
              </Reveal>
            </div>
            <p className="section-head__note">
              Each sheet is printed, signed and numbered in the studio where
              the work was made. Nothing is printed to order in bulk.
            </p>
          </div>

          <table className="specs">
            <tbody>
              <tr>
                <th scope="row">Collection</th>
                <td>
                  24 prints: LOW TIDE 8, NORTH WINDOW 8, NIGHT TRANSIT 8.
                </td>
              </tr>
              <tr>
                <th scope="row">Edition</th>
                <td>
                  12 prints per image, plus 2 artist proofs. Signed and numbered
                  on the verso; certificate included.
                </td>
              </tr>
              <tr>
                <th scope="row">Material</th>
                <td>
                  308 gsm natural-white cotton rag, pigment inks, printed in
                  batches of four. 40 × 50 cm; NORTH WINDOW at 60 × 75 cm.
                </td>
              </tr>
              <tr>
                <th scope="row">Studios</th>
                <td>
                  Lisbon, Rua da Boavista 118 · Copenhagen, Refshalevej 163A.
                  Viewings by appointment, Thursday to Saturday.
                </td>
              </tr>
              <tr>
                <th scope="row">Commissions</th>
                <td>
                  Four slots open for Q1 2027: interiors and coastal work,
                  printed at 40 × 50 cm or larger.
                </td>
              </tr>
            </tbody>
          </table>

          <div className="close__foot">
            <a
              className="button button--accent"
              href="mailto:editions@stillhere.photo?subject=Edition%20list%20request"
            >
              Request the edition list <span aria-hidden="true">↗</span>
            </a>
            <span className="eyebrow">STILL / HERE — VOL. 03 / 2026</span>
          </div>
        </div>
      </section>

      <footer className="site-footer shell">
        <span>STILL / HERE · Lisbon · Copenhagen</span>
        <span className="site-footer__credit">
          Original vector artwork · Built with Motion Commons ·{" "}
          <a href="https://ramezhany.github.io/motion-commons/">Index</a>
          {" · "}
          <a href="https://github.com/RamezHany/motion-commons">GitHub</a>
          {" · "}
          <a href="https://github.com/sponsors/RamezHany">Sponsor</a>
        </span>
      </footer>
    </main>
  );
}
