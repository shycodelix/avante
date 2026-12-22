import { Reveal } from "@motion-commons/motion";
import { Hero } from "./components/hero";
import { Movement } from "./components/movement";
import { Plates } from "./components/plates";

const SPECIFICATION = [
  { label: "Case", value: "39 mm diameter · 11.2 mm height · brushed 316L steel" },
  { label: "Movement", value: "Calibre M39 · automatic · 28,800 vph (4 Hz) · 25 jewels" },
  { label: "Reserve", value: "72 hours · single barrel · bi-directional rotor" },
  { label: "Water", value: "100 m / 10 ATM · screw-down crown · flat gasket" },
  { label: "Crystal", value: "Domed sapphire · anti-reflective coating on the inner face" },
  { label: "Strap", value: "20 mm calf leather · quick-release steel bracelet optional" },
] as const;

export default function Page() {
  return (
    <main>
      <Hero />
      <Movement />
      <Plates />

      <section className="spec" id="specification">
        <div className="spec__head">
          <p className="eyebrow">04 / 04 — Specification &amp; allocation</p>
          <Reveal variant="clip">
            <h2>
              ONE CALIBRE.
              <br />
              ONE NUMBER.
            </h2>
          </Reveal>
          <p className="spec__intro">
            Every M39 is assembled, regulated in five positions, and given its
            own number before it leaves the bench. Runs are limited to 250
            pieces; the number is engraved on the caseback, not printed on the
            box.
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
              Series 01 is allocated in writing. Each watch is delivered with a
              regulation sheet recording its rate in five positions and its
              amplitude at full wind.
            </p>
            <dl className="spec__facts">
              <div>
                <dt>Edition</dt>
                <dd>Numbered 001–250</dd>
              </div>
              <div>
                <dt>Regulation</dt>
                <dd>−2 / +4 s per day</dd>
              </div>
              <div>
                <dt>Warranty</dt>
                <dd>5 years, transferable</dd>
              </div>
            </dl>
          </div>
        </div>

        <span className="cta cta--end" role="link" aria-disabled="true" data-demo-cta>
          Request an allocation — 2,400 EUR <span aria-hidden="true">↗</span>
        </span><span className="demo-note">Demo — not bookable</span>

        <footer className="foot">
          <span>MERIDIAN — Series 01</span>
          <span className="foot__credit">
            Original technical drawings —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">
              Motion Commons index
            </a>{" "}
            · <a href="https://github.com/ramezhany/motion-commons">GitHub</a>{" "}
            · <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
          <span>39 mm · 72 h · 28,800 vph · 100 m</span>
        </footer>
      </section>
    </main>
  );
}
