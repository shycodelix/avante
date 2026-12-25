import { Reveal, TextReveal } from "@motion-commons/motion";
import { CompartmentStudy } from "./components/compartment-study";
import { MaterialPlates } from "./components/material-plates";
import { PackBlueprint } from "./components/pack-blueprint";
import { CarryModes } from "./components/carry-modes";

export default function Page() {
  return (
    <main className="site">
      <div className="shell">
        <header className="masthead">
          <a className="masthead__brand" href="#top" aria-label="CARRY / 04 home">
            CARRY<span className="masthead__slash"> / </span>04
          </a>
          <div className="masthead__meta">
            <span className="eyebrow">Pack workshop · Edition 04</span>
            <span className="eyebrow">22 L · 1680 D · 04 modes</span>
          </div>
        </header>
      </div>

      <section className="hero shell" id="top">
        <div className="hero__top">
          <span className="eyebrow">01 / The pack</span>
          <span className="eyebrow">One bag. Everything in its place.</span>
        </div>

        <TextReveal
          as="h1"
          className="hero__title"
          text="EVERYTHING, IN ITS PLACE."
          split="words"
          mode="inView"
          stagger={90}
          duration={850}
        />

        <div className="hero__lower">
          <div className="hero__lead-block">
            <p className="hero__lead">
              CARRY / 04 is a 22-litre pack cut from 1680D ballistic weave.
              Three compartments, an 4-litre laptop sleeve, and four ways to
              carry it. No loose ends, no digging at the door.
            </p>
            <div className="hero__actions">
              <a className="button" href="#bays">
                Open the system <span aria-hidden="true">↓</span>
              </a>
              <a
                className="text-link"
                href="mailto:desk@carry04.com?subject=CARRY%2F04%20order"
              >
                Order edition 04 <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          <div className="pack-figure">
            <div className="pack-figure__frame">
              <PackBlueprint />
            </div>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll / open the compartments</span>
          <span className="hero__cue-line" aria-hidden="true" />
        </div>
      </section>

      <div className="ticker shell" aria-label="Pack facts">
        <span>22 L CAPACITY</span>
        <span>1680 D SHELL</span>
        <span>04 CARRY MODES</span>
        <span>4 L LAPTOP SLEEVE</span>
      </div>

      <CompartmentStudy />
      <CarryModes />
      <MaterialPlates />

      <section className="details shell" id="details">
        <div className="details__head">
          <div>
            <span className="eyebrow">05 / Particulars</span>
            <Reveal as="h2" className="section-title" variant="up">
              Built once. Built right.
            </Reveal>
          </div>
          <p className="details__note">
            One size, one colourway, one reason for every panel. The 04 is
            sewn in a small run of 400 and finished by hand at the last station.
          </p>
        </div>

        <table className="details__table">
          <tbody>
            <tr>
              <th scope="row">Capacity</th>
              <td>22 L total — 16 L main bay, 4 L laptop bay, 2 L front pocket</td>
            </tr>
            <tr>
              <th scope="row">Shell</th>
              <td>1680D ballistic weave, double-coated, 1,200 mm water column</td>
            </tr>
            <tr>
              <th scope="row">Laptop</th>
              <td>4 L padded sleeve, suspended 18 mm off the base, fits 16-inch</td>
            </tr>
            <tr>
              <th scope="row">Carry modes</th>
              <td>04 — backpack, shoulder, hand, cross-body</td>
            </tr>
            <tr>
              <th scope="row">Weight</th>
              <td>1.28 kg empty · 46 × 30 × 16 cm</td>
            </tr>
            <tr>
              <th scope="row">Guarantee</th>
              <td>10 years on seams, zips, and hardware</td>
            </tr>
          </tbody>
        </table>

        <div className="details__foot">
          <a
            className="button button--accent"
            href="mailto:desk@carry04.com?subject=CARRY%2F04%20order"
          >
            Configure your 04 <span aria-hidden="true">↗</span>
          </a>
          <span className="eyebrow">Edition 04 · 400 made · Ships in 3 days</span>
        </div>
      </section>

      <footer className="site-footer shell">
        <span>CARRY / 04 · Pack workshop</span>
        <span>Carry less. Find it faster.</span>
        <span className="footer__credit">
          Original vector drawings —{" "}
          <a href="https://ramezhany.github.io/motion-commons/">
            Motion Commons index
          </a>{" "}
          · <a href="https://github.com/ramezhany/motion-commons">GitHub</a> ·{" "}
          <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
        </span>
      </footer>
    </main>
  );
}
