import { ImageReveal, Reveal } from "@motion-commons/motion";

/** Ballistic weave plate — 8×8 draft with warp/weft callouts. */
function WeaveArt() {
  return (
    <svg className="plate-art" viewBox="0 0 240 240" aria-hidden="true">
      <rect width="240" height="240" fill="#1a1f28" />
      {Array.from({ length: 8 }, (_, row) =>
        Array.from({ length: 8 }, (_, col) => {
          const dark = (row + col) % 2 === 0;
          return (
            <rect
              key={`${row}-${col}`}
              x={16 + col * 26}
              y={16 + row * 26}
              width="24"
              height="24"
              fill={dark ? "#3a4252" : "#5b6578"}
            />
          );
        }),
      )}
      <rect x="16" y="16" width="208" height="208" fill="none" stroke="#6d778c" strokeWidth="1" />
      <path d="M16 120h208M120 16v208" stroke="#7dd3fc" strokeWidth="1" strokeDasharray="4 5" opacity="0.7" />
      <text x="20" y="228" fill="#7dd3fc" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em" }}>
        WARP × WEFT / 1680 D
      </text>
    </svg>
  );
}

/** Ripstop grid with a stopped tear accent. */
function RipstopArt() {
  return (
    <svg className="plate-art" viewBox="0 0 240 240" aria-hidden="true">
      <rect width="240" height="240" fill="#1a1f28" />
      {Array.from({ length: 7 }, (_, i) => (
        <g key={i}>
          <line x1={20 + i * 32} y1="20" x2={20 + i * 32} y2="220" stroke="#6d778c" strokeWidth="1" />
          <line x1="20" y1={20 + i * 32} x2="220" y2={20 + i * 32} stroke="#6d778c" strokeWidth="1" />
        </g>
      ))}
      <rect x="20" y="20" width="200" height="200" fill="none" stroke="#8a93a3" strokeWidth="1.2" />
      <rect x="116" y="116" width="32" height="32" fill="#7dd3fc" opacity="0.9" />
      <path d="M84 132h32M148 132h32M132 84v32M132 148v32" stroke="#7dd3fc" strokeWidth="2" />
      <text x="20" y="232" fill="#7dd3fc" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em" }}>
        5 MM GRID / TEAR STOP
      </text>
    </svg>
  );
}

/** Alloy buckle, strap and rivet study. */
function HardwareArt() {
  return (
    <svg className="plate-art" viewBox="0 0 240 240" aria-hidden="true">
      <rect width="240" height="240" fill="#1a1f28" />
      <rect x="12" y="96" width="216" height="48" fill="#21252c" stroke="#565d6d" strokeWidth="1.5" />
      <rect x="56" y="72" width="128" height="96" fill="none" stroke="#c6c7c2" strokeWidth="3" />
      <rect x="112" y="72" width="4" height="96" fill="#c6c7c2" />
      <circle cx="72" cy="56" r="6" fill="#c6c7c2" />
      <circle cx="120" cy="56" r="6" fill="#c6c7c2" />
      <circle cx="168" cy="56" r="6" fill="#c6c7c2" />
      <path d="M120 168v28M108 188h24" stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" />
      <text x="20" y="228" fill="#7dd3fc" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em" }}>
        BUCKLE · RIVET · PULL
      </text>
    </svg>
  );
}

export function MaterialPlates() {
  return (
    <section className="plates" id="material">
      <div className="shell">
        <div className="plates__head">
          <span className="eyebrow">04 / The materials</span>
          <Reveal as="h2" className="section-title" variant="up">
            Nothing decorative.
          </Reveal>
          <p>
            Every surface has a job. The shell resists abrasion, the lining
            stops a tear, and the hardware takes the load. If a panel does not
            do one of those things, it is not on the 04.
          </p>
        </div>

        <div className="plates__stage"><div className="plates__grid">
            <ImageReveal className="plates__wrap" direction="up" duration={900}>
              <article className="plate">
                <span className="plate__cat">SHELL / 1680 D</span>
                <WeaveArt />
                <div className="plate__text">
                  <span className="plate__title">Ballistic weave.</span>
                  <span className="plate__sub">
                    Woven tight, coated twice, rated to 1,200 mm.
                  </span>
                </div>
              </article>
            </ImageReveal>

            <ImageReveal
              className="plates__wrap"
              direction="right"
              delay={130}
              duration={900}
            >
              <article className="plate">
                <span className="plate__cat">LINING / RIPSTOP</span>
                <RipstopArt />
                <div className="plate__text">
                  <span className="plate__title">Tear stops here.</span>
                  <span className="plate__sub">
                    A 5 mm grid keeps a snag from becoming a rip.
                  </span>
                </div>
              </article>
            </ImageReveal>

            <ImageReveal
              className="plates__wrap"
              direction="up"
              delay={260}
              duration={900}
            >
              <article className="plate">
                <span className="plate__cat">HARDWARE / ALLOY</span>
                <HardwareArt />
                <div className="plate__text">
                  <span className="plate__title">Metal where it matters.</span>
                  <span className="plate__sub">
                    Six buckles, one zip, no plastic clips.
                  </span>
                </div>
              </article>
            </ImageReveal>
          </div>
        </div>
      </div>
    </section>
  );
}
