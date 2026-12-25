"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { ConstructionSheet, ConstructionSheetStack } from "./artwork";

const SPEC = [
  { term: "Collections", value: "03 — Walk, Feed, Rest" },
  { term: "Sizes", value: "42, from toy to giant" },
  { term: "Covers", value: "Washable at 30°C, line dry" },
  { term: "Hardware", value: "Swivel clasp, 120 kg static load" },
  { term: "Dispatch", value: "Two working days" },
  { term: "Season", value: "2026 line" },
];

export function Details() {
  return (
    <section className="details" id="details">
      <div className="wrap">
        <div className="section-head">
          <span className="eyebrow">04 / The particulars</span>
        </div>

        <div className="details__grid">
          <div className="details__story">
            <TextReveal
              as="h2"
              className="details__title"
              text="Built for the walk. Made for the wash."
              split="words"
              stagger={62}
            />
            <Reveal as="p" className="details__body" delay={320}>
              A lead gets wet. A bowl gets knocked over. A bed gets slept in twice a day. We design for
              that, not for a photograph: flat seams, spare parts, and washable covers you can remove
              with one hand while the dog waits at the door.
            </Reveal>
            <Reveal as="p" className="details__body details__body--small" delay={420}>
              Every piece is cut in 42 sizes and stocked in three collections. If a clasp or a cover
              wears out, it is sold on its own. The 2026 line is the fourth season of that promise.
            </Reveal>
          </div>

          <div className="spec" aria-label="Product specifications">
            {SPEC.map((row, index) => (
              <Reveal className="spec__row" key={row.term} delay={index * 70} variant="right">
                <span className="spec__term">{row.term}</span>
                <span className="spec__value">{row.value}</span>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal className="construction">
          <div className="construction__head">
            <span className="eyebrow">Construction sheet / 03</span>
            <span className="eyebrow">Drawn at the bench, not in a studio</span>
          </div>
          <ConstructionSheet className="construction__svg construction__svg--wide" />
          <ConstructionSheetStack className="construction__svg construction__svg--stack" />
        </Reveal>

        <Reveal className="closing">
          <p className="closing__eyebrow">The 2026 line is open for orders</p>
          <h2 className="closing__title">Three collections. One good dog.</h2>
          <span className="cta cta--large" role="link" aria-disabled="true" data-demo-cta>
            Request the catalogue <span aria-hidden="true">→</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </Reveal>
      </div>
    </section>
  );
}
