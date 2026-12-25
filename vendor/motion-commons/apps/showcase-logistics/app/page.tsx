import { Reveal } from "@motion-commons/motion";
import { Hero } from "./components/hero";
import { RouteMap } from "./components/route-map";
import { Handoff } from "./components/handoff";
import { Manifests } from "./components/manifests";

const NUMBERS = [
  {
    figure: "01 network",
    label: "One book, one timetable",
    note: "Every lane is published in a single schedule. No broker, no second booking, no hand-off you have to chase.",
  },
  {
    figure: "14 hubs",
    label: "Placed on the line, not around it",
    note: "Each hub sits on a linehaul route, so a box changes trucks without changing direction.",
  },
  {
    figure: "98% on-time",
    label: "Inside the quoted slot",
    note: "Measured against the slot we gave you, not a generous window we invent after the fact.",
  },
  {
    figure: "24h tracking",
    label: "Open for a full day",
    note: "Scan events stay visible for 24 hours after delivery, with the hub and the driver recorded.",
  },
];

export default function Page() {
  return (
    <main className="site">
      <Hero />

      <section className="intro" id="approach">
        <Reveal variant="up" threshold={0.08}>
          <p className="eyebrow">01 / The network</p>
        </Reveal>
        <div className="intro__body">
          <Reveal variant="clip" threshold={0.08}>
            <h2>
              One line.
              <br />
              No guesswork.
            </h2>
          </Reveal>
          <p>
            We publish the lane, the slot, and the hub before the truck moves.
            Fourteen hubs are placed on the line itself, so a consignment
            changes vehicles without changing direction — and every scan is
            yours to see.
          </p>
        </div>
      </section>

      <section className="chapter" id="route">
        <RouteMap />
      </section>

      <section className="chapter" id="handoffs">
        <Handoff />
      </section>

      <Manifests />

      <section className="facts" id="numbers">
        <div className="facts__head">
          <p className="eyebrow">05 / The numbers</p>
          <Reveal variant="clip">
            <h2>
              What we
              <br />
              will answer for.
            </h2>
          </Reveal>
        </div>

        <ul className="facts__grid">
          {NUMBERS.map((item, index) => (
            <Reveal as="li" className="fact" variant="up" delay={index * 70} key={item.figure}>
              <span className="fact__index">0{index + 1}</span>
              <span className="fact__figure">{item.figure}</span>
              <span className="fact__label">{item.label}</span>
              <p>{item.note}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="endcap" id="quote">
        <p className="eyebrow">06 / Lanes</p>
        <h2>
          Tell us the
          <br />
          destination.
        </h2>
        <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
          Request a lane quote <span aria-hidden="true">↗</span>
        </span><span className="demo-note">Demo — not bookable</span>
      </section>

      <footer className="footer">
        <div className="footer__row">
          <span>ROUTE / 01 — Freight network, Rotterdam</span>
          <span>01 network · 14 hubs · 98% on-time · 24h tracking</span>
        </div>
        <div className="footer__credit">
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
