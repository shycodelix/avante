import { Reveal } from "@motion-commons/motion";
import { Hero } from "./components/hero";
import { WheelScrub } from "./components/wheel-scrub";
import { Chapters } from "./components/chapters";
import { Plates } from "./components/plates";
import { GeometrySheet } from "./components/bike-art";

const SPECIFICATION = [
  { label: "Frame", value: "6061-T6 aluminium · hand welded · 2026 geometry" },
  { label: "Weight", value: "11 kg complete · size 54 · no pedals" },
  { label: "Drivetrain", value: "2 × 11 · 22 speeds · 10–42 t cassette" },
  { label: "Geometry", value: "72.5° head · 73.5° seat · 1,012 mm wheelbase" },
  { label: "Wheels", value: "700c · 32 mm tyres · 24 mm internal rim" },
  { label: "Brakes", value: "Hydraulic disc · 160 mm front / 140 mm rear" },
  { label: "Sizes", value: "49 · 51 · 54 · 56 · 58 · 61 cm" },
] as const;

export default function Page() {
  return (
    <main>
      <Hero />
      <WheelScrub />
      <Chapters />
      <Plates />

      <section className="spec" id="specification">
        <div className="spec__head">
          <p className="eyebrow">05 / 05 — Specification &amp; build slots</p>
          <Reveal variant="clip">
            <h2>
              ONE BIKE.
              <br />
              NO OPTIONS LIST.
            </h2>
          </Reveal>
          <p className="spec__intro">
            The SPOKE comes in one specification and six sizes. What changes is
            the number on the build sheet and the date you collect it. Every
            frame is welded, aligned, and checked as a complete bicycle before
            it is packed.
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
            <div className="spec__sheet">
              <GeometrySheet />
            </div>
            <h3>Build slots</h3>
            <p>
              Frames are released in quarterly blocks. Each bicycle ships with
              its own geometry print, alignment record, and the weight measured
              before it left the bench — not a catalogue figure.
            </p>
            <dl className="spec__facts">
              <div>
                <dt>From</dt>
                <dd>2,490 EUR</dd>
              </div>
              <div>
                <dt>Frame warranty</dt>
                <dd>6 years</dd>
              </div>
              <div>
                <dt>First delivery</dt>
                <dd>Spring 2026</dd>
              </div>
            </dl>
          </div>
        </div>

        <span className="cta cta--end" role="link" aria-disabled="true" data-demo-cta>
          Request a build slot — from 2,490 EUR <span aria-hidden="true">↗</span>
        </span><span className="demo-note">Demo — not bookable</span>

        <footer className="foot">
          <span>SPOKE — Series 01</span>
          <span>6061 · 11 kg · 22 speeds · 2026</span>
          <span>One specification, built to order</span>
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
