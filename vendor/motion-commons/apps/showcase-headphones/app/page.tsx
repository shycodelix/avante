import { Reveal } from "@motion-commons/motion";
import { Hero } from "./components/hero";
import { Spectrum } from "./components/spectrum";
import { Chamber } from "./components/chamber";
import { Plates } from "./components/plates";

const SPECIFICATION = [
  { label: "Driver", value: "9 mm dynamic, closed back" },
  { label: "Battery", value: "40 h with ANC on / 52 h off" },
  { label: "Weight", value: "250 g, without cable" },
  { label: "Isolation", value: "ANC at -32 dB" },
  { label: "Series", value: "09 — first run of 900" },
];

export default function Page() {
  return (
    <main>
      <Hero />
      <Spectrum />
      <Chamber />
      <Plates />

      <section className="spec" id="spec">
        <div className="spec__head">
          <p className="eyebrow">05 / Specification</p>
          <Reveal variant="clip" threshold={0.08}>
            <h2>
              NINE MILLIMETRES.
              <br />
              NO DECORATION.
            </h2>
          </Reveal>
          <p className="spec__intro">
            Series 09 is built around one driver and one sealed chamber. The
            battery, the pads, and the hinge are placed to serve that chamber.
            Everything else was left off.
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
            <h3>Build &amp; control</h3>
            <p>
              Each cup is folded from 1.2 mm aluminium with one seam and no
              internal paint. The 9 mm driver is matched in pairs before it is
              fitted; the ANC filter is tuned in the sealed chamber, not in
              software alone.
            </p>
            <dl className="spec__facts">
              <div>
                <dt>Charge</dt>
                <dd>USB-C, 0–80% in 90 minutes</dd>
              </div>
              <div>
                <dt>Pads</dt>
                <dd>18 mm memory foam, flat leather face</dd>
              </div>
              <div>
                <dt>Included</dt>
                <dd>1.5 m cable, hard cup, charge lead</dd>
              </div>
            </dl>
          </div>
        </div>

        <a className="cta cta--end" href="mailto:orders@aural9.com">
          Order — 320 EUR <span aria-hidden="true">↗</span>
        </a>

        <footer className="foot">
          <div className="foot__brand">
            <span>AURAL / 9 — Series 09</span>
            <span>Original art and code · Built with Motion Commons.</span>
          </div>
          <nav className="foot__links" aria-label="Project links">
            <a href="https://ramezhany.github.io/motion-commons/">Index ↗</a>
            <a href="https://github.com/RamezHany/motion-commons">GitHub ↗</a>
            <a href="https://github.com/sponsors/RamezHany">Sponsor ↗</a>
          </nav>
        </footer>
      </section>
    </main>
  );
}
