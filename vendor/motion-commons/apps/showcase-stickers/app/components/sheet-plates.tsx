"use client";

import { ImageReveal, Parallax, Reveal } from "@motion-commons/motion";
import { sheets } from "./data";
import { Glyph } from "./glyph";

const featured = [sheets[0], sheets[1], sheets[5]];

export function SheetPlates() {
  return (
    <section className="sheets" id="sheets">
      <div className="sheets__head">
        <Reveal as="h2" className="sheets__title" variant="left" threshold={0.08}>
          Drawn, not generated.
          <br />
          Printed, not posted loose.
        </Reveal>
        <Reveal as="p" className="sheets__intro" variant="up" delay={140} threshold={0.08}>
          Line work is inked at 600 dpi, screened in three spot colours, then
          laminated. The backing sheet pulls off clean in one piece.
        </Reveal>
      </div>

      <div className="sheets__field">
        <Parallax distance={180} className="sheets__ghost">
          <span aria-hidden="true">VINYL</span>
        </Parallax>
        <div className="sheets__grid">
          {featured.map((sheet, index) => (
            <article className="sheet-card" key={sheet.no}>
              <ImageReveal
                direction="left"
                duration={900}
                delay={index * 120}
                className="sheet-card__image"
              >
                <div className="sheet-card__canvas">
                  <span className="sheet-card__cut" aria-hidden="true" />
                  <span className="sheet-card__reg sheet-card__reg--tl" aria-hidden="true" />
                  <span className="sheet-card__reg sheet-card__reg--tr" aria-hidden="true" />
                  <span className="sheet-card__reg sheet-card__reg--bl" aria-hidden="true" />
                  <span className="sheet-card__reg sheet-card__reg--br" aria-hidden="true" />
                  <Glyph kind={sheet.kind} tone={sheet.tone} />
                  <span className="sheet-card__no">{sheet.no}</span>
                  <span className="sheet-card__stamp">PACK OF TEN / DIE-CUT VINYL</span>
                </div>
              </ImageReveal>
              <div className="sheet-card__body">
                <h3>{sheet.name}</h3>
                <p>
                  {sheet.size} / matte laminate / 180 micron
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
