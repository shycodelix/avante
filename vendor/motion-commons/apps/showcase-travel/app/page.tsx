import { Reveal, TextReveal } from "@motion-commons/motion";
import { CompassArt, FactIcon, HeroArt, StampArt } from "./components/art";
import { DepartureBoard } from "./components/departure-board";
import { Postcards } from "./components/postcards";
import { RoutePin } from "./components/route-pin";

const particulars = [
  {
    number: "01",
    name: "Twelve trips",
    detail: "One departure a month, each built around a season rather than a sales calendar.",
    icon: "trips",
  },
  {
    number: "02",
    name: "Eight people",
    detail: "The maximum on every trip. Two leaders travel with the group, plus one local fixer.",
    icon: "people",
  },
  {
    number: "03",
    name: "2026 dates",
    detail: "Every departure, group size, and day count is published before the calendar turns.",
    icon: "dates",
  },
  {
    number: "04",
    name: "Rooms included",
    detail: "Single rooms at no supplement. Flights are arranged with you, never bundled.",
    icon: "rooms",
  },
];

export default function Page() {
  return (
    <main className="site">
      <section className="hero" id="top">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="NORTH / SOUTH, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>NORTH / SOUTH</span>
          </a>
          <span className="hero__meta">Small-group travel / 2026</span>
          <span className="hero__meta">12 trips · max 8 people</span>
        </header>

        <div className="hero__body">
          <div className="hero__copy">
            <h1 className="hero__title">
              <TextReveal as="span" className="hero__line" text="TWELVE" split="chars" stagger={55} />
              <TextReveal as="span" className="hero__line" text="TRIPS." split="chars" stagger={50} />
              <TextReveal
                as="span"
                className="hero__line hero__line--accent"
                text="EIGHT SEATS."
                split="chars"
                stagger={46}
              />
            </h1>

            <div className="hero__foot">
              <p className="hero__lead">
                We run twelve departures a year, each capped at eight people. The routes follow
                the season — ice in February, tiles in April, lanterns in November — and the
                dates are published before you have to ask.
              </p>
              <a className="button" href="#departures">
                See the 2026 dates <span aria-hidden="true">↘</span>
              </a>
            </div>
          </div>

          <figure className="hero__plate">
            <HeroArt className="hero__art" />
            <figcaption className="hero__plate-cap">
              <StampArt className="hero__stamp" />
              <span>Fig. 01 / Airmail stack — Reykjavík · Lisbon · Kyoto</span>
            </figcaption>
          </figure>
        </div>

        <div className="hero__cue">
          <span>Scroll / Route → Postcards → Departures</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="intro" id="approach">
        <Reveal variant="up">
          <div className="intro__aside">
            <span className="eyebrow">01 / The approach</span>
            <CompassArt className="intro__art" />
          </div>
        </Reveal>
        <div>
          <h2>A route,<br />not a list.</h2>
          <p>
            Every trip has a beginning, a middle, and an end in a particular season. We draw
            the line first, then find the rooms, tables, and guides that belong on it. Nothing
            is added to fill a day.
          </p>
        </div>
      </section>

      <section className="route-section" id="route">
        <div className="route-section__head">
          <span className="eyebrow">02 / The itinerary</span>
          <p>
            Three chapters of the 2026 calendar, read in order. Scroll to draw the line from
            the north Atlantic to the Pacific — one stop at a time.
          </p>
        </div>
        <RoutePin />
      </section>

      <section className="postcards-section" id="postcards">
        <div className="postcards__head">
          <span className="eyebrow">03 / The postcards</span>
          <div>
            <h2>Seen,<br />not sold.</h2>
            <p>
              The three things you remember from each place: the weather, the street, and the
              hour the light changes. Drawn as postage plates, not stock photographs.
            </p>
          </div>
        </div>
        <Postcards />
        <div className="postcards__bridge" aria-hidden="true">
          <span>Reykjavík → Lisbon → Kyoto</span>
          <span>Then the board · twelve dated seats</span>
        </div>
      </section>

      <section className="departures" id="departures">
        <DepartureBoard />
      </section>

      <section className="facts" id="facts">
        <div className="facts__head">
          <span className="eyebrow">05 / The particulars</span>
          <h2>Eight, never nine.</h2>
        </div>
        <ul className="facts__list">
          {particulars.map((item) => (
            <Reveal as="li" className="fact" key={item.number} variant="up">
              <span className="fact__number">{item.number}</span>
              <FactIcon kind={item.icon} className="fact__icon" />
              <span className="fact__name">{item.name}</span>
              <span className="fact__detail">{item.detail}</span>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="endcap" id="enquire">
        <h2>Go with eight,<br />not eighty.</h2>
        <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
          Request the 2026 calendar <span aria-hidden="true">↗</span>
        </span><span className="demo-note">Demo — not bookable</span>
      </section>

      <footer className="footer">
        <span className="footer__brand">NORTH / SOUTH / Small-group travel, twelve times a year</span>
        <span>2026 dates · 8 seats maximum · Reykjavík / Lisbon / Kyoto</span>
        <span className="footer__credit">
          Original vector artwork —{" "}
          <a href="https://ramezhany.github.io/motion-commons/">Motion Commons index</a>
          {" · "}
          <a href="https://github.com/ramezhany/motion-commons">GitHub</a>
          {" · "}
          <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
        </span>
      </footer>
    </main>
  );
}
