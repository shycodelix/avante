"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { FabricBoltArt } from "./baby-illustrations";

const SPEC = [
  { term: "Size system", value: "01 — three stages, 0-24 months" },
  { term: "Stage one", value: "0-3 months" },
  { term: "Stage two", value: "3-12 months" },
  { term: "Stage three", value: "12-24 months" },
  { term: "Fibre", value: "GOTS-certified organic cotton" },
  { term: "Knits", value: "190 gsm interlock · 240 gsm rib" },
  { term: "Hardware", value: "Nickel-free snaps, two-way zip" },
  { term: "Origin", value: "Knitted and sewn in Porto" },
];

export function Details() {
  return (
    <section className="details" id="system">
      <div className="wrap">
        <div className="section-head">
          <span className="eyebrow">03 / The particulars</span>
        </div>

        <div className="details__grid">
          <div className="details__story">
            <TextReveal
              as="h2"
              className="details__title"
              text="Organic cotton, from field to fold."
              split="words"
              stagger={60}
            />
            <Reveal as="p" className="details__body" delay={320}>
              We buy GOTS-certified organic cotton from one co-operative: no synthetic pesticides, no
              conventional dye house. The fibre is knitted into 190 gsm interlock for the body and a
              240 gsm rib for the cuffs, then coloured in low-water batches.
            </Reveal>
            <Reveal as="p" className="details__body details__body--small" delay={420}>
              The 01 size system is not three unrelated pattern blocks. It is one neckline, one snap
              pitch, and one shoulder line at three lengths — 0-3, 3-12, and 12-24 months — so a
              garment that is handed on still fits the way the first one did.
            </Reveal>
            <Reveal className="details__bolt" delay={500} variant="scale">
              <FabricBoltArt />
            </Reveal>
          </div>

          <div className="spec" aria-label="Product specifications">
            {SPEC.map((row, index) => (
              <Reveal className="spec__row" key={row.term} delay={index * 55} variant="right">
                <span className="spec__term">{row.term}</span>
                <span className="spec__value">{row.value}</span>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal className="closing">
          <p className="closing__eyebrow">The 01 system, in three stages</p>
          <h2 className="closing__title">The first size is free to outgrow.</h2>
          <span className="cta cta--large" role="link" aria-disabled="true" data-demo-cta>
            Request a fabric swatch <span aria-hidden="true">→</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </Reveal>
      </div>
    </section>
  );
}
