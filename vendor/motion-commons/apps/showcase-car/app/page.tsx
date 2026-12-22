import { Reveal } from "@motion-commons/motion";
import { Hero } from "./components/hero";
import { Drive } from "./components/drive";
import { Chapters } from "./components/chapters";
import { Plates } from "./components/plates";

const SPECIFICATION = [
  { label: "Performance", value: "0–100 km/h in 3.4 s · 480 hp · governed at 260 km/h" },
  { label: "Range", value: "620 km WLTP · 92 kWh usable · 800 V architecture" },
  { label: "Charging", value: "10–80% in 18 min · 250 kW peak · plug at the rear left" },
  { label: "Drive", value: "Dual motor · all-wheel drive · torque vectoring" },
  { label: "Body", value: "4,892 × 1,963 × 1,455 mm · 2,950 mm wheelbase · Cd 0.21" },
  { label: "Cabin", value: "37 dB at 100 km/h · single display · one-pedal driving" },
] as const;

export default function Page() {
  return (
    <main>
      <Hero />
      <Drive />
      <Chapters />
      <Plates />

      <section className="spec" id="specification">
        <div className="spec__head">
          <p className="eyebrow">05 / 05 — Specification &amp; allocation</p>
          <Reveal variant="clip" threshold={0.08}>
            <h2>
              ONE CAR.
              <br />
              ONE CONFIGURATION.
            </h2>
          </Reveal>
          <p className="spec__intro">
            The 01 is sold in one specification. No option list, no trim walk,
            no engine choice. What changes is the number on the build sheet and
            the date you take delivery.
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
            <h3>Allocation</h3>
            <p>
              Build slots are released in quarterly blocks. Each car is shipped
              with its own battery report: cell balance, measured capacity, and
              the charging curve recorded before it left the line.
            </p>
            <dl className="spec__facts">
              <div>
                <dt>From</dt>
                <dd>68,000 EUR</dd>
              </div>
              <div>
                <dt>Warranty</dt>
                <dd>8 years / 160,000 km, battery</dd>
              </div>
              <div>
                <dt>Delivery</dt>
                <dd>Q3 onwards</dd>
              </div>
            </dl>
          </div>
        </div>

        <span className="cta cta--end" role="link" aria-disabled="true" data-demo-cta>
          Reserve build slot — from 68,000 EUR <span aria-hidden="true">↗</span>
        </span><span className="demo-note">Demo — not bookable</span>

        <footer className="foot">
          <span>VOLT / 01 — Series 01</span>
          <span className="foot__credit">
            Original vector drawings —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">
              Motion Commons index
            </a>{" "}
            · <a href="https://github.com/ramezhany/motion-commons">GitHub</a>{" "}
            · <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
          <span>One configuration, built to order</span>
        </footer>
      </section>
    </main>
  );
}
