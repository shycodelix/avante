import { Reveal } from "@motion-commons/motion";
import { Hero } from "./components/hero";
import { Flip } from "./components/flip";
import { Spots } from "./components/spots";
import { Plates } from "./components/plates";
import { SpecIcon } from "./components/skate-art";

const SPECIFICATION = [
  { label: "Deck", value: "7-ply maple, 8.0 × 31.5 in" },
  { label: "Shape", value: "14 mm concave, medium kick" },
  { label: "Wheels", value: "52 mm, 99a" },
  { label: "Trucks", value: "139 mm, cast aluminium" },
  { label: "Team", value: "Six riders, four deck runs a year" },
  { label: "Tested on", value: "Ledges, stairs, and bowls" },
];

const ROSTER = [
  "I. Reyes",
  "M. Okafor",
  "T. Lind",
  "J. Park",
  "S. Vega",
  "D. Cole",
];

const FACTS = [
  { label: "Deck", value: "€79", kind: "deck" as const },
  { label: "Complete", value: "€189", kind: "wheel" as const },
  { label: "Ships", value: "Within 48 hours", kind: "box" as const },
];

export default function Page() {
  return (
    <main>
      <Hero />
      <Flip />
      <Spots />
      <Plates />

      <section className="spec" id="spec">
        <div className="spec__head">
          <p className="eyebrow">05 / Specification</p>
          <Reveal variant="clip">
            <h2>
              ONE SHAPE.
              <br />
              SIX RIDERS.
            </h2>
          </Reveal>
          <p className="spec__intro">
            Four runs a year, drawn around the places we actually skate. Every
            shape is ridden by the team before it goes on sale. If it does not
            hold up at the ledge, it does not ship.
          </p>
        </div>

        <div className="spec__grid">
          <table className="spec-table">
            <tbody>
              {SPECIFICATION.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="spec__notes">
            <h3>Team of six</h3>
            <ol className="roster">
              {ROSTER.map((name, index) => (
                <li key={name}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {name}
                </li>
              ))}
            </ol>
            <dl className="spec__facts">
              {FACTS.map((fact) => (
                <div key={fact.label}>
                  <dt>
                    <SpecIcon kind={fact.kind} />
                    {fact.label}
                  </dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <span className="cta cta--end" role="link" aria-disabled="true" data-demo-cta>
          Shop the deck — €79 <span aria-hidden="true">↗</span>
        </span><span className="demo-note">Demo — not bookable</span>

        <footer className="foot">
          <span>CURB — Skateboards / Bristol, UK</span>
          <span className="foot__credit">
            Original vector drawings —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">
              Motion Commons index
            </a>{" "}
            · <a href="https://github.com/ramezhany/motion-commons">GitHub</a>{" "}
            · <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
        </footer>
      </section>
    </main>
  );
}
