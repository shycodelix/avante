import { Reveal, TextReveal } from "@motion-commons/motion";
import { ServiceScene } from "./components/service-scene";
import { MenuCards } from "./components/menu-cards";
import { ServiceLedger } from "./components/service-ledger";
import { ClosingMark, RoomPlanArt, TableSettingArt } from "./components/art";

export default function Page() {
  return (
    <main className="site" id="top">
      <section className="hero">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="TABLE / NINE, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>TABLE / NINE</span>
          </a>
          <span className="hero__meta">Nine courses · One room</span>
          <span className="hero__meta hero__meta--hide-sm">19:00 / 21:30 · Tue—Sat</span>
        </header>

        <div className="hero__body">
          <div className="hero__copy">
            <h1 className="hero__title">
              <TextReveal as="span" className="hero__line" text="NINE" split="chars" stagger={60} />
              <TextReveal as="span" className="hero__line" text="COURSES." split="chars" stagger={42} />
              <TextReveal
                as="span"
                className="hero__line hero__line--accent"
                text="ONE ROOM."
                split="chars"
                stagger={30}
              />
            </h1>

            <div className="hero__foot">
              <p className="hero__lead">
                Two sittings each evening. The menu is rewritten every Tuesday to follow what arrives;
                the room, the pass, and the forty-two seats stay exactly where they are.
              </p>
              <a className="button" href="#menu">
                Read the menu <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          <figure className="hero__art">
            <TableSettingArt className="hero__art-svg" />
            <figcaption>Fig. 01 — The room, seen from above</figcaption>
          </figure>
        </div>

        <div className="hero__cue">
          <span>Scroll · Nine plates · Four movements</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="room" id="room">
        <span className="eyebrow">01 / The room</span>
        <div className="room__body">
          <div className="room__lead">
            <h2>
              Forty-two
              <br />
              seats. No
              <br />
              two sittings.
            </h2>
            <div className="room__columns">
              <Reveal as="p" variant="up" delay={80}>
                One counter, twelve tables, an open pass. Service begins at 19:00 and again at 21:30.
                Everyone eats the same nine courses, in the same order, from the same kitchen.
              </Reveal>
              <Reveal as="div" className="room__note" variant="left" delay={180}>
                <span>SEASONAL / WRITTEN TUESDAY</span>
                <span>KITCHEN OPEN / 17:30</span>
                <span>NO À LA CARTE</span>
              </Reveal>
            </div>
          </div>
          <figure className="room__plan">
            <RoomPlanArt className="room__plan-svg" />
            <figcaption>Fig. 02 — 42 seats / 12 tables / 1 counter</figcaption>
          </figure>
        </div>
      </section>

      <ServiceScene />

      <section className="menu" id="menu">
        <header className="menu__head">
          <span className="eyebrow">02 / The menu</span>
          <h2>
            Four movements.
            <br />
            Nine courses.
          </h2>
          <p>
            A service has a shape: something cold, something from the fire, something sweet at the
            end. The ingredients change. The order does not.
          </p>
        </header>
        <MenuCards />
      </section>

      <ServiceLedger />

      <section className="endcap" id="reserve">
        <Reveal as="div" className="endcap__inner" variant="up">
          <span className="eyebrow">04 / Reserve</span>
          <h2>
            Two sittings.
            <br />
            One room.
          </h2>
          <p>
            Reservations open on the first of each month for the month after. Forty-two seats,
            twelve tables, one counter. No exceptions.
          </p>
          <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
            Reserve a table <span aria-hidden="true">↗</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </Reveal>
        <ClosingMark className="endcap__mark" />
        <footer className="footer">
          <div className="footer__row">
            <span>TABLE / NINE — Nine course tasting room</span>
            <span>Tuesday—Saturday · 19:00 &amp; 21:30 · Seasonal menu</span>
          </div>
          <div className="footer__credit">
            <span>Original art and code · Built with Motion Commons.</span>
            <nav className="footer__links" aria-label="Project links">
              <a href="https://ramezhany.github.io/motion-commons/">Index ↗</a>
              <a href="https://github.com/RamezHany/motion-commons">GitHub ↗</a>
              <a href="https://github.com/sponsors/RamezHany">Sponsor ↗</a>
            </nav>
          </div>
        </footer>
      </section>
    </main>
  );
}
