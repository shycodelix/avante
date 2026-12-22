"use client";

import { Reveal, ScrollScrub } from "@motion-commons/motion";

const fabrics = [
  { name: "Dry canvas", mill: "Portugal", weight: "12.5 oz" },
  { name: "Twill", mill: "Japan", weight: "9 oz" },
  { name: "Poplin", mill: "Lancashire", weight: "6.5 oz" },
];

const sizes = [
  { size: "XS", chest: "46", length: "66" },
  { size: "S", chest: "50", length: "69" },
  { size: "M", chest: "54", length: "72" },
  { size: "L", chest: "58", length: "75" },
  { size: "XL", chest: "62", length: "78" },
];

export function Details() {
  return (
    <section className="details" id="details">
      <ScrollScrub className="details__scrub">
        {(progress) => (
          <>
            <div className="details__scrub-head">
              <span>Run 05 / list closes 19 January</span>
              <span>{String(Math.round(progress * 100)).padStart(3, "0")}%</span>
            </div>
            <div className="details__scrub-track">
              <div
                className="details__scrub-fill"
                style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }}
              />
            </div>
          </>
        )}
      </ScrollScrub>

      <div className="details__content">
        <div className="details__lead">
          <Reveal as="h2" className="details__title" variant="up">
            The next cut.
          </Reveal>
          <Reveal as="p" className="details__copy" variant="up" delay={110}>
            Sixty pieces: twenty jackets, twenty trousers, twenty shirts. Names go
            on the list in the order they arrive.
          </Reveal>
          <a className="cta cta--large" href="mailto:cut@formandseam.studio">
            Request a place on the list
          </a>
        </div>

        <div className="details__tables">
          <div className="spec">
            <h3 className="spec__title">Fabric / mill</h3>
            <table>
              <tbody>
                {fabrics.map((fabric) => (
                  <tr key={fabric.name}>
                    <th scope="row">{fabric.name}</th>
                    <td>{fabric.mill}</td>
                    <td>{fabric.weight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="spec">
            <h3 className="spec__title">Sizes / cm</h3>
            <table>
              <tbody>
                {sizes.map((row) => (
                  <tr key={row.size}>
                    <th scope="row">{row.size}</th>
                    <td>{row.chest}</td>
                    <td>{row.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="spec__note">Chest / front length. Measured flat, +/- 1 cm.</p>
          </div>
        </div>
      </div>

      <footer className="footer">
        <div className="footer__brand">
          <span>FORM &amp; SEAM / Cut in Bristol</span>
          <span className="footer__credit">
            Built with Motion Commons ·{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Back to index</a>
          </span>
        </div>
        <nav className="footer__links" aria-label="Project links">
          <a href="https://ramezhany.github.io/motion-commons/">Motion Commons</a>
          <a href="https://github.com/RamezHany/motion-commons">GitHub</a>
        </nav>
      </footer>
    </section>
  );
}
