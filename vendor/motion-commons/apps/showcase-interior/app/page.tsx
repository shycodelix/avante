import { Reveal } from "@motion-commons/motion";
import { Hero } from "./components/hero";
import { RoomAssembly } from "./components/room";
import { MaterialPlates } from "./components/plates";

const PRACTICE = [
  {
    figure: "07 rooms",
    label: "A year, not a season",
    note: "Seven commissions at a time. Each one has a named designer and a fixed build window.",
  },
  {
    figure: "4-week concept",
    label: "Drawn before it is bought",
    note: "Plans, a material sheet, and one revision round. Nothing is ordered until week four closes.",
  },
  {
    figure: "local makers",
    label: "Within 80 km of site",
    note: "Cabinets, boards, and plaster are made by firms we can visit on a Tuesday afternoon.",
  },
  {
    figure: "2026 portfolio",
    label: "Published once, in full",
    note: "Seven finished rooms, photographed in use rather than staged empty for a deadline.",
  },
];

export default function Page() {
  return (
    <main className="site">
      <Hero />

      <section className="intro" id="approach">
        <div className="intro__aside">
          <Reveal variant="up">
            <p className="eyebrow">01 / The studio</p>
          </Reveal>
          <span className="intro__figure" aria-hidden="true">
            07
          </span>
          <p className="intro__aside-note">Seven rooms · four-week concept · local makers</p>
        </div>
        <div className="intro__body">
          <Reveal variant="clip">
            <h2>
              Fewer rooms.
              <br />
              Longer held.
            </h2>
          </Reveal>
          <div className="intro__copy">
            <p>
              We work in plane and proportion before we work in objects. A room is
              drawn once, at full scale, then built with people we know by name.
              Seven a year is not a limit we advertise — it is the number we can
              stand behind.
            </p>
            <p>
              The first week is measured lines. The second is material. By week
              four the sheet is fixed — and the makers already know their cut list.
            </p>
          </div>
        </div>
      </section>

      <section className="chapter" id="assembly">
        <RoomAssembly />
      </section>

      <MaterialPlates />

      <section className="facts" id="practice">
        <div className="facts__head">
          <p className="eyebrow">04 / The practice</p>
          <Reveal variant="clip">
            <h2>
              The whole
              <br />
              commitment.
            </h2>
          </Reveal>
          <p>
            The numbers are public because they are the promise. Seven rooms,
            four weeks of drawing, makers nearby, and one portfolio at the end
            of the year — nothing held back for a catalogue.
          </p>
        </div>

        <ul className="facts__grid">
          {PRACTICE.map((item, index) => (
            <Reveal as="li" className="fact" variant="up" delay={index * 70} key={item.figure}>
              <span className="fact__index">0{index + 1}</span>
              <span className="fact__figure">{item.figure}</span>
              <span className="fact__label">{item.label}</span>
              <p>{item.note}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="endcap" id="enquire">
        <p className="eyebrow">05 / Commissions</p>
        <h2>
          Seven places
          <br />
          left in 2026.
        </h2>
        <span className="button button--light" role="link" aria-disabled="true" data-demo-cta>
          Request the 2026 portfolio <span aria-hidden="true">↗</span>
        </span><span className="demo-note">Demo — not bookable</span>
      </section>

      <footer className="footer">
        <span>ROOM / 07 — Interior studio, Copenhagen</span>
        <span className="footer__credit">
          Original plane studies —{" "}
          <a href="https://RamezHany.github.io/motion-commons/">
            Motion Commons index
          </a>{" "}
          · <a href="https://github.com/RamezHany/motion-commons">GitHub</a>{" "}
          · <a href="https://github.com/sponsors/RamezHany">Sponsor</a>
        </span>
      </footer>
    </main>
  );
}
