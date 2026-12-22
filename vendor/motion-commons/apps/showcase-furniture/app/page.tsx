import { Reveal } from "@motion-commons/motion";
import { Hero } from "./components/hero";
import { Room } from "./components/room";
import { Plates } from "./components/plates";

const SPECIFICATION = [
  { label: "Timber", value: "Solid ash (Fraxinus excelsior), FAS grade" },
  { label: "Joint", value: "Through mortise and tenon, drawbored" },
  { label: "Seat height", value: "450 mm" },
  { label: "Overall", value: "420 W × 460 D × 780 H mm" },
  { label: "Finish", value: "Hardwax oil, two coats, no lacquer" },
  { label: "Lead time", value: "Six weeks from order" },
];

export default function Page() {
  return (
    <main>
      <Hero />
      <Room />
      <Plates />

      <section className="spec" id="spec">
        <div className="spec__head">
          <p className="eyebrow">04 / Specification</p>
          <Reveal variant="clip" threshold={0.08}>
            <h2>
              COLLECTION 03.
              <br />
              MADE TO ORDER.
            </h2>
          </Reveal>
          <p className="spec__intro">
            One chair, one board lot, one maker. The seat and legs are cut so
            the grain runs through the piece, and the frame is assembled dry
            before it is ever glued.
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
            <h3>In the workshop</h3>
            <p>
              The tenons are cut to 12 mm with an 8° shoulder, fitted by hand,
              then locked with a 6 mm walnut pin. We finish with two coats of
              hardwax oil, so a mark can be sanded back without stripping the
              whole chair.
            </p>
            <dl className="spec__facts">
              <div>
                <dt>Collection</dt>
                <dd>03 / fourth run</dd>
              </div>
              <div>
                <dt>Output</dt>
                <dd>12 chairs a month</dd>
              </div>
              <div>
                <dt>Delivery</dt>
                <dd>Crated and assembled</dd>
              </div>
            </dl>
          </div>
        </div>

        <span className="cta cta--end" role="link" aria-disabled="true" data-demo-cta>
          Commission the 03 chair — from €680 <span aria-hidden="true">↗</span>
        </span><span className="demo-note">Demo — not bookable</span>

        <footer className="foot">
          <div className="foot__brand">
            <span>JOIN / 03 — Bristol, UK</span>
            <span>Solid ash. Mortise and tenon. Six weeks.</span>
          </div>
          <div className="foot__credit">
            <span>Original art and code · Built with Motion Commons.</span>
            <nav className="foot__links" aria-label="Project links">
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
