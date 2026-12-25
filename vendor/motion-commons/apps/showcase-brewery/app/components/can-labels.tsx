"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";

const beers = [
  {
    code: "01",
    mark: "4",
    name: "House Ale",
    style: "PALE ALE",
    abv: "4.8%",
    ibu: "28 IBU",
    line: "Bread crust, soft bitterness, poured at 8°C. The one we drink ourselves.",
  },
  {
    code: "02",
    mark: "C",
    name: "Copper",
    style: "AMBER ALE",
    abv: "5.4%",
    ibu: "36 IBU",
    line: "Munich malt gives the amber. The finish is dry, so the second half is easy.",
  },
  {
    code: "03",
    mark: "B",
    name: "Bitter Four",
    style: "IPA",
    abv: "4.2%",
    ibu: "48 IBU",
    line: "Resin and grapefruit peel with a clean exit. Built for the second can.",
  },
  {
    code: "04",
    mark: "N",
    name: "Night Shift",
    style: "DARK ALE",
    abv: "6.2%",
    ibu: "22 IBU",
    line: "Roast, cocoa and quiet carbonation. The only beer we pour after dark.",
  },
];

/** Four CSS-drawn cans, each uncovered behind a moving clip edge. */
export function CanLabels() {
  return (
    <div className="cans">
      {beers.map((beer, index) => (
        <article className="can" key={beer.code}>
          <Parallax className="can__drift" distance={40} reverse={index % 2 === 1}>
            <span aria-hidden="true">{beer.code}</span>
          </Parallax>

          <ImageReveal
            className="can__reveal"
            direction={index === 1 || index === 2 ? "right" : "up"}
            duration={900}
            delay={index * 80}
          >
            <div className="can-label">
              <div className="can-label__top">
                <span>
                  {beer.code} / 04
                </span>
                <span>YEAST / 4</span>
              </div>

              <div className="can-label__art" aria-hidden="true">
                <div className="can-art">
                  <span className="can-art__rim" />
                  <span className="can-art__lid">
                    <i />
                  </span>
                  <span className="can-art__body">
                    <span className="can-art__seam" />
                    <span className="can-art__band">
                      <strong>{beer.mark}</strong>
                      <em>{beer.style}</em>
                    </span>
                    <span className="can-art__note">BREW NO. 004 · 330 ML</span>
                  </span>
                  <span className="can-art__base" />
                </div>
              </div>

              <div className="can-label__meta">
                <span>{beer.abv} ABV</span>
                <span>{beer.ibu}</span>
                <span>330 ML</span>
              </div>
            </div>
          </ImageReveal>

          <h3 className="can__title">{beer.name}</h3>
          <p className="can__copy">{beer.line}</p>
        </article>
      ))}
    </div>
  );
}
