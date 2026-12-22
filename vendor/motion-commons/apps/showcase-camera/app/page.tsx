import { Reveal } from "@motion-commons/motion";
import { Hero } from "./components/hero";
import { Aperture } from "./components/aperture";
import { Chapters } from "./components/chapters";
import { Plates } from "./components/plates";

const SPECIFICATION = [
  { label: "Sensor", value: "35 mm full-frame, 24 MP" },
  { label: "Output", value: "6000 × 4000, 14-bit RAW" },
  { label: "Lenses", value: "05 primes: 21 / 28 / 35 / 50 / 85 mm" },
  { label: "Aperture", value: "f/1.4 – f/16, eight straight blades" },
  { label: "Body", value: "620 g, 1.4 mm magnesium shell" },
  { label: "Shutter", value: "1/8000 – 30 s, mechanical" },
];

export default function Page() {
  return (
    <main>
      <Hero />
      <Aperture />
      <Chapters />
      <Plates />

      <section className="spec" id="spec">
        <div className="spec__head">
          <p className="eyebrow">05 / Specification</p>
          <Reveal variant="clip">
            <h2>
              THIRTY-FIVE MILLIMETRES.
              <br />
              NOTHING TO SPARE.
            </h2>
          </Reveal>
          <p className="spec__intro">
            LENS / 35 is one body and five primes made for the same frame. The
            numbers below are the whole specification. There is no second
            version and no accessory kit.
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
            <h3>Made as a set</h3>
            <p>
              The 35 mm stack and the five primes are tested together. Focus is
              calibrated to the mount at 0.7 m and at infinity, and each body
              leaves with the reading written into it.
            </p>
            <dl className="spec__facts">
              <div>
                <dt>In the box</dt>
                <dd>Body, 35 mm f/2 prime, one battery, one strap</dd>
              </div>
              <div>
                <dt>Finish</dt>
                <dd>Bead-blasted magnesium, ivory markings</dd>
              </div>
              <div>
                <dt>Series</dt>
                <dd>Object 35 — first run of 350</dd>
              </div>
            </dl>
          </div>
        </div>

        <span className="cta cta--end" role="link" aria-disabled="true" data-demo-cta>
          Reserve a body — 2,450 EUR <span aria-hidden="true">↗</span>
        </span><span className="demo-note">Demo — not bookable</span>

        <footer className="foot">
          <span>LENS / 35 — Object 35</span>
          <span>Body. Glass. Grip.</span>
        </footer>
        <div className="credit">
          <span>
            Original art, copy and code — no borrowed assets. Built with Motion Commons.
          </span>
          <nav aria-label="Project links">
            <a href="https://ramezhany.github.io/motion-commons/">
              Motion Commons index ↗
            </a>
            <a href="https://github.com/ramezhany/motion-commons">GitHub ↗</a>
            <a href="https://github.com/sponsors/ramezhany">Sponsor ↗</a>
          </nav>
        </div>
      </section>
    </main>
  );
}
