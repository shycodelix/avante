import { Reveal } from "@motion-commons/motion";
import { Engagements } from "./components/engagements";
import { Hero } from "./components/hero";
import { Plates } from "./components/plates";

const SERVICES = [
  {
    number: "01",
    title: "Brand systems",
    detail:
      "Positioning, naming, identity grids, type scales, and asset libraries built for teams of twenty or two.",
  },
  {
    number: "02",
    title: "Campaigns",
    detail:
      "One idea, engineered for film, retail, and paid media. Delivered as a kit with every crop and cut specified.",
  },
  {
    number: "03",
    title: "Motion",
    detail:
      "Transition sets, timing rules, and reusable components shipped alongside the identity, never as an afterthought.",
  },
];

const STATS = [
  { value: "12", label: "markets" },
  { value: "06", label: "studios" },
  { value: "01", label: "standard" },
];

export default function Page() {
  return (
    <main className="site">
      <Hero />
      <Engagements />
      <Plates />

      <section className="close" id="contact">
        <div className="close__head">
          <p className="eyebrow">04 / Engagement</p>
          <Reveal variant="clip" threshold={0.08}>
            <h2>
              ONE STANDARD.
              <br />
              SIX STUDIOS.
            </h2>
          </Reveal>
        </div>

        <div className="close__grid">
          <div className="services">
            {SERVICES.map((service, index) => (
              <Reveal
                key={service.number}
                className="service"
                variant="up"
                delay={index * 90}
              >
                <span className="service__num">{service.number}</span>
                <div>
                  <h3>{service.title}</h3>
                  <p>{service.detail}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="stats">
            {STATS.map((stat) => (
              <div className="stats__row" key={stat.label}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>

        <a className="cta cta--end" href="mailto:newwork@fieldwork.studio">
          Start a project <span aria-hidden="true">↗</span>
        </a>

        <footer className="foot">
          <span>FIELDWORK / 2026 — Brand systems, campaigns, motion.</span>
          <span className="foot__credit">
            Original drawings &amp; code · Built with Motion Commons ·{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Index</a>
            {" · "}
            <a href="https://github.com/RamezHany/motion-commons">GitHub</a>
            {" · "}
            <a href="https://github.com/sponsors/RamezHany">Sponsor</a>
          </span>
        </footer>
      </section>
    </main>
  );
}
