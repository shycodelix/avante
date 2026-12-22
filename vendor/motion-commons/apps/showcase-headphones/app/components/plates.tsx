"use client";

import { ImageReveal, Reveal } from "@motion-commons/motion";

export function Plates() {
  return (
    <section className="drivers" id="drivers">
      <div className="drivers__head">
        <span className="eyebrow">04 / The driver</span>
        <h2>Small cone. Long hours.</h2>
        <p>
          Three views of the parts you never see: the 9 mm cone, the cup it sits
          in, and the hinge that keeps both aligned to your ear.
        </p>
      </div>

      <div className="drivers__band" aria-hidden="true">
        <span>9 mm DYNAMIC</span>
        <span>MATCHED PAIRS</span>
        <span>SEALED REAR</span>
        <span>40 H BATTERY</span>
        <span>250 G COMPLETE</span>
      </div>

      <div className="plates">
        <figure className="plate">
          <ImageReveal className="plate__reveal" direction="left" duration={900}>
            <div className="plate__canvas">
              <div className="art">
                <span className="art__label">Plate 01 / Cone, front view</span>
                <svg className="art-svg" viewBox="0 0 200 200" aria-hidden="true">
                  <circle className="art-svg__rim" cx="100" cy="100" r="78" />
                  <circle className="art-svg__rim-mid" cx="100" cy="100" r="58" />
                  <circle className="art-svg__rim-inner" cx="100" cy="100" r="36" />
                  <circle className="art-svg__dome" cx="100" cy="100" r="14" />
                  <circle className="art-svg__core" cx="100" cy="100" r="5" />
                  {Array.from({ length: 12 }, (_, i) => {
                    const a = (Math.PI * 2 * i) / 12;
                    return (
                      <line
                        key={i}
                        className="art-svg__spoke"
                        x1={100 + Math.cos(a) * 18}
                        y1={100 + Math.sin(a) * 18}
                        x2={100 + Math.cos(a) * 52}
                        y2={100 + Math.sin(a) * 52}
                      />
                    );
                  })}
                </svg>
                <span className="art__caption">9 mm / matched in pairs</span>
              </div>
            </div>
          </ImageReveal>
          <figcaption>01 — Aluminium rim, no decorative cap</figcaption>
        </figure>

        <figure className="plate">
          <ImageReveal
            className="plate__reveal"
            direction="up"
            duration={900}
            delay={120}
          >
            <div className="plate__canvas">
              <div className="art">
                <span className="art__label">Plate 02 / Cup, section</span>
                {/* Full-plate cup section — line art only, fills cream plate like 01. */}
                <svg className="art-svg" viewBox="0 0 200 200" aria-hidden="true">
                  {/* Outer shell silhouette */}
                  <path
                    className="art-svg__shell"
                    d="M 28 22 H 172 V 178 H 28 Z"
                    fill="none"
                  />
                  {/* Shell wall (section cut) */}
                  <path
                    className="art-svg__shell"
                    d="M 28 22 H 172 V 38 H 44 V 162 H 172 V 178 H 28 Z"
                    fill="none"
                  />
                  {/* Damper chamber */}
                  <rect
                    className="art-svg__shell"
                    x="52"
                    y="54"
                    width="100"
                    height="42"
                    fill="none"
                  />
                  <circle className="art-svg__rim-inner" cx="102" cy="75" r="14" />
                  <circle className="art-svg__dome" cx="102" cy="75" r="5" />
                  {/* Pad section */}
                  <path
                    className="art-svg__shell"
                    d="M 52 138 H 152 V 162 H 52 Z"
                    fill="none"
                  />
                  <path
                    className="art-svg__rim-mid"
                    d="M 60 146 H 144 M 60 154 H 144"
                    fill="none"
                  />
                  {/* Dimension ticks — wall line inset so 1.2 MM sits clear */}
                  <line className="art-svg__spoke" x1="186" y1="22" x2="186" y2="178" />
                  <line className="art-svg__spoke" x1="182" y1="22" x2="190" y2="22" />
                  <line className="art-svg__spoke" x1="182" y1="178" x2="190" y2="178" />
                  <text className="art-svg__anno" x="56" y="48">
                    SHELL
                  </text>
                  {/* DAMPER below the chamber stroke — not struck by the box bottom. */}
                  <text className="art-svg__anno" x="56" y="118">
                    DAMPER
                  </text>
                  <text className="art-svg__anno" x="56" y="132">
                    PAD
                  </text>
                  <text className="art-svg__anno" x="172" y="104" transform="rotate(90 172 104)">
                    1.2 MM
                  </text>
                </svg>
                <span className="art__caption">1.2 mm wall / sealed rear</span>
              </div>
            </div>
          </ImageReveal>
          <figcaption>02 — One seam, no internal paint</figcaption>
        </figure>

        <figure className="plate">
          <ImageReveal
            className="plate__reveal"
            direction="right"
            duration={900}
            delay={240}
          >
            <div className="plate__canvas">
              <div className="art">
                <span className="art__label">Plate 03 / Hinge, side view</span>
                {/* Full-plate hinge/yoke/cup — line art filling the cream plate. */}
                <svg className="art-svg" viewBox="0 0 200 200" aria-hidden="true">
                  {/* Headband arc */}
                  <path
                    className="art-svg__band-line"
                    d="M 18 36 Q 100 8 182 36"
                    fill="none"
                    strokeWidth="8"
                    strokeLinecap="round"
                  />
                  {/* Yoke drop */}
                  <path
                    className="art-svg__yoke-line"
                    d="M 100 28 L 100 78 L 128 112"
                    fill="none"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Pivot — thin ring (not plate-01 rim stroke) so labels stay clear */}
                  <circle className="art-svg__pivot" cx="128" cy="112" r="12" />
                  <circle className="art-svg__rim-inner" cx="128" cy="112" r="4" fill="none" />
                  {/* Cup body outline */}
                  <path
                    className="art-svg__shell"
                    d="M 128 126
                       C 148 132, 168 142, 174 158
                       L 174 186
                       L 108 176
                       L 108 148
                       Z"
                    fill="none"
                  />
                  {/* Inner pad line */}
                  <path
                    className="art-svg__rim-mid"
                    d="M 118 142 L 160 154 L 160 176 L 118 168 Z"
                    fill="none"
                  />
                  {/* Cable stub */}
                  <path
                    className="art-svg__rim-mid"
                    d="M 174 172 C 186 176, 192 182, 196 190"
                    fill="none"
                  />
                  {/* Annotation ticks */}
                  <line className="art-svg__spoke" x1="40" y1="78" x2="96" y2="78" />
                  <text className="art-svg__anno" x="40" y="74">
                    YOKE
                  </text>
                  {/* Leader + label clear of the pivot disc */}
                  <line className="art-svg__spoke" x1="140" y1="108" x2="152" y2="98" />
                  <text className="art-svg__anno" x="154" y="96">
                    PIVOT
                  </text>
                  <text className="art-svg__anno" x="112" y="196">
                    CUP / PAD
                  </text>
                </svg>
                <span className="art__caption">250 g complete / 40 h battery</span>
              </div>
            </div>
          </ImageReveal>
          <figcaption>03 — Holds alignment through the long session</figcaption>
        </figure>
      </div>

      <Reveal as="div" className="drivers__note" variant="up">
        <p>
          Each driver is measured at 1 kHz before fitment. Cups that miss the
          pair tolerance by more than 1.5 dB are rejected. The hinge is machined
          as one piece with the yoke so the cup never drifts off the ear axis.
        </p>
      </Reveal>
    </section>
  );
}
