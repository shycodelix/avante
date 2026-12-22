import { Reveal } from "@motion-commons/motion";
import { Hero } from "./components/hero";
import { Angles } from "./components/angles";
import { Chapters } from "./components/chapters";
import { Plates } from "./components/plates";

const SPECIFICATION = [
  { label: "Front", value: "9 mm block acetate, cut and tumbled" },
  { label: "Lens", value: "42 mm width / 18 mm bridge, base curve 6" },
  { label: "Weight", value: "22 g, complete with lenses" },
  { label: "Collection", value: "02 — 600 numbered pairs" },
];

export default function Page() {
  return (
    <main>
      <Hero />
      <Angles />
      <Chapters />
      <Plates />

      <section className="spec" id="spec">
        <div className="spec__head">
          <p className="eyebrow">05 / Specification</p>
          <Reveal variant="clip" threshold={0.08}>
            <h2>
              Nine millimetres.
              <br />
              Nothing extra.
            </h2>
          </Reveal>
          <p className="spec__intro">
            Collection 02 is one front, one bridge, and two temples. The block is
            milled to a flat profile, the lenses are set level, and the fit is
            adjusted by hand before a pair is numbered.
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
            <h3>Materials &amp; finish</h3>
            <p>
              The acetate arrives as a 9 mm slab, is cut on a two-axis mill, then
              tumbled for 48 hours. Hinges are set with brass pins. The finish is
              a flat polish, not a lacquer.
            </p>
            <dl className="spec__facts">
              <div>
                <dt>Edition</dt>
                <dd>600 pairs, numbered inside the temple</dd>
              </div>
              <div>
                <dt>Fit</dt>
                <dd>18 mm bridge / 145 mm temple</dd>
              </div>
              <div>
                <dt>Included</dt>
                <dd>Hard case, cloth, adjustment card</dd>
              </div>
            </dl>
          </div>
        </div>

        <a className="cta cta--end" href="mailto:atelier@frame02.com">
          Reserve a pair — 240 EUR <span aria-hidden="true">↗</span>
        </a>

        <footer className="foot">
          <div className="foot__brand">
            <span>FRAME / 02 — Collection 02</span>
            <span>Acetate, lens, fit.</span>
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
