"use client";

import { ImageReveal, Parallax, Reveal } from "@motion-commons/motion";

const pieces = [
  {
    no: "01",
    name: "Work jacket",
    cloth: "12.5 oz dry canvas / Portugal",
    cut: "Boxy body, dropped shoulder",
    shape: "jacket" as const,
  },
  {
    no: "02",
    name: "Field trouser",
    cloth: "9 oz twill / Japan",
    cut: "Straight leg, high rise",
    shape: "trouser" as const,
  },
  {
    no: "03",
    name: "Utility shirt",
    cloth: "6.5 oz poplin / Lancashire",
    cut: "Two pockets, one pleat",
    shape: "shirt" as const,
  },
];

function JacketPattern() {
  return (
    <svg className="pattern-svg" viewBox="0 0 200 250" fill="none" aria-hidden="true">
      <rect width="200" height="250" fill="#191916" />
      {/* grain line */}
      <path d="M100 18v214" stroke="#d9ff21" strokeWidth="1" strokeDasharray="4 5" opacity="0.7" />
      <text x="104" y="30" fill="#d9ff21" style={{ fontFamily: "var(--font-mono)", fontSize: 7, letterSpacing: "0.12em" }}>
        GRAIN
      </text>
      {/* back panel */}
      <path
        d="M58 40h84l6 18v110l-14 28H66l-14-28V58l6-18Z"
        fill="#efece1"
        stroke="#efece1"
        strokeWidth="1"
      />
      {/* centre back seam */}
      <path d="M100 40v156" stroke="#0c0c0a" strokeWidth="1" strokeDasharray="2 3" />
      {/* shoulder / yoke */}
      <path d="M58 58h84" stroke="#0c0c0a" strokeWidth="1.2" />
      <path d="M70 58l8-12M130 58l-8-12" stroke="#0c0c0a" strokeWidth="1" />
      {/* sleeve attachment notches */}
      <path d="M58 78h-8M142 78h8M58 120h-8M142 120h8" stroke="#d9ff21" strokeWidth="1.5" />
      {/* pocket welt */}
      <rect x="72" y="108" width="28" height="10" stroke="#0c0c0a" strokeWidth="1" fill="none" />
      <path d="M72 113h28" stroke="#0c0c0a" strokeWidth="0.8" />
      {/* hem stitch */}
      <path d="M66 188h68" stroke="#0c0c0a" strokeWidth="1" strokeDasharray="3 2" />
      {/* stitch detail lines */}
      <path d="M66 44h68M74 196h52" stroke="#0c0c0a" strokeWidth="0.7" opacity="0.5" />
      <text x="14" y="236" fill="rgba(239,236,225,0.55)" style={{ fontFamily: "var(--font-mono)", fontSize: 8, letterSpacing: "0.14em" }}>
        FRONT · BACK · SLEEVE
      </text>
      {/* small sleeve piece */}
      <path d="M16 160l22-40 10 6-16 48-16-14Z" fill="#efece1" stroke="#0c0c0a" strokeWidth="0.8" opacity="0.85" />
    </svg>
  );
}

function TrouserPattern() {
  return (
    <svg className="pattern-svg" viewBox="0 0 200 250" fill="none" aria-hidden="true">
      <rect width="200" height="250" fill="#191916" />
      <path d="M100 16v218" stroke="#d9ff21" strokeWidth="1" strokeDasharray="4 5" opacity="0.7" />
      {/* front rise / leg */}
      <path
        d="M72 36h56l8 14v40l-6 12 10 120H110l-10-72-10 72H60l10-120-6-12V50l8-14Z"
        fill="#efece1"
        stroke="#efece1"
      />
      {/* crotch curve */}
      <path d="M100 90c-8 18-14 34-18 52M100 90c8 18 14 34 18 52" stroke="#0c0c0a" strokeWidth="1.2" />
      {/* waistband */}
      <path d="M72 36h56v10H72z" stroke="#0c0c0a" strokeWidth="1" fill="none" />
      <path d="M72 46h56" stroke="#0c0c0a" strokeWidth="0.8" strokeDasharray="2 2" />
      {/* side seam notches */}
      <path d="M72 70h-8M128 70h8M66 140h-8M134 140h8" stroke="#d9ff21" strokeWidth="1.5" />
      {/* inseam stitch */}
      <path d="M92 142v70M108 142v70" stroke="#0c0c0a" strokeWidth="0.9" strokeDasharray="3 2" />
      {/* hem */}
      <path d="M70 220h26M104 220h26" stroke="#0c0c0a" strokeWidth="1.2" />
      <text x="14" y="236" fill="rgba(239,236,225,0.55)" style={{ fontFamily: "var(--font-mono)", fontSize: 8, letterSpacing: "0.14em" }}>
        FRONT · BACK · WAIST
      </text>
      {/* pocket bag scrap */}
      <path d="M158 48h28v36l-14 10-14-10V48Z" fill="#efece1" stroke="#0c0c0a" strokeWidth="0.8" opacity="0.85" />
      <path d="M164 56h16M164 64h16" stroke="#0c0c0a" strokeWidth="0.7" />
    </svg>
  );
}

function ShirtPattern() {
  return (
    <svg className="pattern-svg" viewBox="0 0 200 250" fill="none" aria-hidden="true">
      <rect width="200" height="250" fill="#191916" />
      <path d="M100 18v214" stroke="#d9ff21" strokeWidth="1" strokeDasharray="4 5" opacity="0.7" />
      {/* body */}
      <path
        d="M62 52h76l8 16v118l-12 20H66l-12-20V68l8-16Z"
        fill="#efece1"
        stroke="#efece1"
      />
      {/* collar stand */}
      <path d="M78 40h44l6 12H72l6-12Z" fill="#efece1" stroke="#0c0c0a" strokeWidth="1" />
      <path d="M84 46h32" stroke="#0c0c0a" strokeWidth="0.8" />
      {/* placket */}
      <rect x="94" y="64" width="12" height="120" stroke="#0c0c0a" strokeWidth="1" fill="none" />
      <circle cx="100" cy="78" r="2" fill="#0c0c0a" />
      <circle cx="100" cy="100" r="2" fill="#0c0c0a" />
      <circle cx="100" cy="122" r="2" fill="#0c0c0a" />
      <circle cx="100" cy="144" r="2" fill="#0c0c0a" />
      {/* pockets */}
      <rect x="68" y="88" width="22" height="26" stroke="#0c0c0a" strokeWidth="1" fill="none" />
      <rect x="110" y="88" width="22" height="26" stroke="#0c0c0a" strokeWidth="1" fill="none" />
      <path d="M68 94h22M110 94h22" stroke="#0c0c0a" strokeWidth="0.8" />
      {/* yoke seam */}
      <path d="M62 68h76" stroke="#0c0c0a" strokeWidth="1.1" />
      {/* sleeve notches */}
      <path d="M62 100h-8M138 100h8" stroke="#d9ff21" strokeWidth="1.5" />
      {/* hem stitch */}
      <path d="M66 198h68" stroke="#0c0c0a" strokeWidth="1" strokeDasharray="3 2" />
      {/* back pleat mark */}
      <path d="M100 68v24" stroke="#0c0c0a" strokeWidth="1" />
      <path d="M94 80h12" stroke="#d9ff21" strokeWidth="1" />
      <text x="14" y="236" fill="rgba(239,236,225,0.55)" style={{ fontFamily: "var(--font-mono)", fontSize: 8, letterSpacing: "0.14em" }}>
        BODY · COLLAR · POCKET
      </text>
    </svg>
  );
}

const artMap = {
  jacket: JacketPattern,
  trouser: TrouserPattern,
  shirt: ShirtPattern,
};

export function Collection() {
  return (
    <section className="collection" id="collection">
      <div className="collection__head">
        <Reveal as="h2" className="collection__title" variant="left">
          Three pieces.
          <br />
          One cloth story.
        </Reveal>
        <Reveal as="p" className="collection__intro" variant="up" delay={140}>
          Cut 04 is built for repair. Seams stay accessible, labels come off without
          tearing, and spare buttons ship with every piece.
        </Reveal>
      </div>

      <div className="collection__field">
        <Parallax distance={170} className="collection__ghost">
          <span aria-hidden="true">SEAM</span>
        </Parallax>
        <div className="collection__grid">
          {pieces.map((piece, index) => {
            const Art = artMap[piece.shape];
            return (
              <article className="plate" key={piece.no}>
                <ImageReveal
                  direction="up"
                  duration={950}
                  delay={index * 130}
                  className="plate__image"
                >
                  <div className="plate__canvas">
                    <Art />
                    <span className="plate__corner" aria-hidden="true" />
                    <span className="plate__size">No. {piece.no}</span>
                  </div>
                </ImageReveal>
                <div className="plate__body">
                  <h3 className="plate__name">{piece.name}</h3>
                  <p className="plate__cloth">{piece.cloth}</p>
                  <p className="plate__cut">{piece.cut}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
