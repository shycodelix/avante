import { Reveal, TextReveal } from "@motion-commons/motion";
import { CutChapters } from "./components/cut-chapters";
import { ChairPlate, HeroFigure } from "./components/shop-art";
import { StylePlates } from "./components/style-plates";

const facts = [
  {
    value: "11",
    label: "11 stylists",
    detail: "Each one cuts the whole head. No junior doing the blow-dry and no handover at the basin.",
  },
  {
    value: "45",
    label: "45min cut",
    detail: "Consultation, cut, wash and finish. The chair is booked for forty-five minutes, start to finish.",
  },
  {
    value: "06",
    label: "06 days",
    detail: "Open Tuesday through Sunday. Mondays are for sharpening, rebooking and cleaning the floor.",
  },
  {
    value: "SAT",
    label: "walk-in Saturdays",
    detail: "No appointment before 15:00 on Saturdays. Come in, take a chair, wait with a coffee.",
  },
];

const services = [
  { name: "THE CUT", time: "45 MIN", price: "£72", note: "Consultation, cut, wash, finish" },
  { name: "THE RE-CUT", time: "30 MIN", price: "£48", note: "Same shape, between appointments" },
  { name: "THE FRINGE", time: "15 MIN", price: "£18", note: "Dry trim, no wash" },
  { name: "THE RESET", time: "75 MIN", price: "£110", note: "Full change of length or shape" },
];

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="CUT / 11, home">
            <span className="mark__glyph" aria-hidden="true">/</span>
            <span>CUT / 11</span>
          </a>
          <span className="hero__meta">Hair / London E2</span>
          <span className="hero__meta">Tuesday — Sunday</span>
        </header>

        <div className="hero__body">
          <div className="hero__copy">
            <p className="hero__kicker">The shop for one good haircut</p>
            <h1 className="hero__title">
              <TextReveal as="span" className="hero__word" text="CUT" split="chars" stagger={80} />
              <TextReveal
                as="span"
                className="hero__word hero__word--slash"
                text="/ 11"
                split="chars"
                stagger={90}
              />
            </h1>

            <Reveal as="p" className="hero__statement" variant="clip" delay={280}>
              Eleven hands. One standard.
            </Reveal>

            <div className="hero__foot">
              <p className="hero__lead">
                We cut hair, not personalities. One fixed price, one forty-five minute chair,
                and a shape you can still wear six weeks later.
              </p>
              <a className="button button--accent" href="#details">
                Book a chair <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          <figure className="hero__figure">
            <HeroFigure />
            <figcaption>Fig. 01 — Dry section at the chair</figcaption>
          </figure>
        </div>

        <div className="hero__cue">
          <span>Scroll / The cut → The work → The chair</span>
          <span className="hero__cue-rule" aria-hidden="true" />
          <span>EST. 2014</span>
        </div>
      </section>

      <section className="intro" id="standard">
        <span className="eyebrow">01 / Standard</span>
        <div className="intro__body">
          <Reveal as="h2" className="intro__title" variant="up">
            A cut that works <em>on day forty.</em>
          </Reveal>
          <div className="intro__copy">
            <Reveal as="p" variant="up" delay={90}>
              Every appointment starts with how the hair falls when it is dry. We remove
              weight before we remove length, then check the shape from three angles at the
              mirror before anything is washed.
            </Reveal>
            <Reveal as="p" variant="up" delay={180}>
              Eleven stylists work to the same brief. No hard sell at the basin, no product
              shelf between you and the door, and no charge for the second look in the
              mirror.
            </Reveal>
          </div>
        </div>
      </section>

      <section className="interlude" aria-label="The chair at Unit 11">
        <div className="interlude__head">
          <span className="eyebrow">02 / The room</span>
          <p>Eleven chairs, one mirror wall, and a forty-five minute clock on the shelf.</p>
        </div>
        <ChairPlate />
      </section>

      <section className="cut" id="cut">
        <header className="section-head">
          <span className="eyebrow">03 / The cut</span>
          <div>
            <h2>
              Fringe, layers,
              <br />
              finish. In order.
            </h2>
            <p>
              Scroll the chair. Three decisions make the shape; each one is shown as it
              happens, with the running order held on the left.
            </p>
          </div>
        </header>
        <CutChapters />
      </section>

      <section className="work" id="work">
        <div className="work__compose">
          <header className="section-head work__head">
            <span className="eyebrow">04 / The work</span>
            <div>
              <h2>
                Three shapes.
                <br />
                No house style.
              </h2>
              <p>
                Plates from the chair: what was asked for, what was cut, and what it does
                after six weeks of ordinary wear.
              </p>
            </div>
          </header>
          <StylePlates />
        </div>
      </section>

      <section className="details" id="details">
        <header className="details__head">
          <span className="eyebrow">05 / The chair</span>
          <h2>
            The numbers,
            <br />
            without the small print.
          </h2>
        </header>

        <div className="facts">
          {facts.map((fact, index) => (
            <Reveal as="article" className="fact" variant="up" delay={index * 80} key={fact.label}>
              <span className="fact__value">{fact.value}</span>
              <span className="fact__label">{fact.label}</span>
              <p className="fact__detail">{fact.detail}</p>
            </Reveal>
          ))}
        </div>

        <div className="price-list">
          <div className="price-list__head">
            <span className="eyebrow">Services</span>
            <span className="price-list__note">FIXED PRICES / NO PRODUCT UPSELL</span>
          </div>
          <ol className="price-list__rows">
            {services.map((service) => (
              <Reveal as="li" className="price-row" variant="left" key={service.name}>
                <span className="price-row__name">{service.name}</span>
                <span className="price-row__note">{service.note}</span>
                <span className="price-row__time">{service.time}</span>
                <span className="price-row__price">{service.price}</span>
              </Reveal>
            ))}
          </ol>
        </div>

        <div className="address">
          <div className="address__block">
            <span className="eyebrow">Find us</span>
            <p>
              Unit 11, 24 Vyner Street
              <br />
              London E2 9DG
            </p>
          </div>
          <div className="address__block">
            <span className="eyebrow">Hours</span>
            <p>
              Tue — Fri &nbsp; 09:00 — 19:00
              <br />
              Sat &nbsp; 09:00 — 15:00 &nbsp; / &nbsp; walk-ins
              <br />
              Sun &nbsp; 10:00 — 16:00
            </p>
          </div>
          <div className="address__block">
            <span className="eyebrow">Contact</span>
            <p>
              chair@cut11.example
              <br />
              +44 20 7000 0011
            </p>
          </div>
        </div>

        <div className="endcap">
          <h2>
            Take a chair.
            <br />
            Leave with a shape.
          </h2>
          <div className="endcap__side">
            <p>
              Book a named stylist or take your chances on Saturday. Either way the chair
              is yours for forty-five minutes, and the cut is finished before you pay.
            </p>
            <span className="button" role="link" aria-disabled="true" data-demo-cta>
              Request an appointment <span aria-hidden="true">↗</span>
            </span><span className="demo-note">Demo — not bookable</span>
          </div>
        </div>

        <footer className="footer">
          <span>CUT / 11 — Hair / London E2</span>
          <span className="footer__credit">
            Original vector drawings —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Motion Commons index</a>
            {" · "}
            <a href="https://github.com/ramezhany/motion-commons">GitHub</a>
            {" · "}
            <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
          <span>11 stylists · 45min cut · 06 days · walk-in Saturdays</span>
        </footer>
      </section>
    </main>
  );
}
