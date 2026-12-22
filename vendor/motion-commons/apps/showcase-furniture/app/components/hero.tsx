"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";

/** Original measured elevation of the 03 chair: posts, seat, splayed legs,
 *  through-tenon, walnut pin, dimension lines and leader labels. */
export function ChairDrawing() {
  return (
    <svg
      className="chair-drawing"
      viewBox="0 0 560 560"
      role="img"
      aria-label="Measured drawing of the 03 chair with dimension lines and joinery callouts"
    >
      <defs>
        <pattern
          id="chair-hatch"
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="9" stroke="currentColor" strokeWidth="1.2" />
        </pattern>
      </defs>

      <g className="drawing-ink" fill="none" stroke="currentColor">
        {/* Ground and hatch */}
        <line x1="30" y1="505" x2="530" y2="505" strokeWidth="3" />
        {Array.from({ length: 25 }, (_, i) => (
          <line
            key={i}
            x1={30 + i * 20}
            y1="505"
            x2={18 + i * 20}
            y2="521"
            strokeWidth="1.2"
          />
        ))}

        {/* Back frame */}
        <path d="M168 290 L182 82" strokeWidth="4" />
        <path d="M352 290 L342 82" strokeWidth="4" />
        <path d="M176 82 Q262 68 344 82" strokeWidth="13" strokeLinecap="round" />
        {[212, 244, 276, 308].map((x) => (
          <path key={x} d={`M${x} 104 L${x} 268`} strokeWidth="6" />
        ))}

        {/* Legs, stretchers, seat */}
        <path d="M156 316 L146 502" strokeWidth="13" strokeLinecap="square" />
        <path d="M364 316 L374 502" strokeWidth="13" strokeLinecap="square" />
        <path d="M178 316 L176 496" strokeWidth="8" opacity="0.45" />
        <path d="M342 316 L344 496" strokeWidth="8" opacity="0.45" />
        <rect x="150" y="424" width="220" height="12" fill="var(--oak-soft)" strokeWidth="2" />
        <rect x="140" y="290" width="240" height="26" fill="var(--oak-soft)" strokeWidth="2" />
        <rect x="324" y="290" width="56" height="26" fill="url(#chair-hatch)" strokeWidth="2" />

        {/* Through tenon + drawbore pin */}
        <rect x="338" y="295" width="22" height="16" fill="var(--paper)" strokeWidth="2" />
        <circle cx="349" cy="303" r="4.5" fill="var(--walnut)" stroke="none" />

        {/* Dimension lines */}
        <g strokeWidth="1.6">
          <line x1="500" y1="82" x2="500" y2="505" />
          <line x1="492" y1="82" x2="508" y2="82" />
          <line x1="492" y1="505" x2="508" y2="505" />
          <line x1="100" y1="290" x2="100" y2="505" />
          <line x1="92" y1="290" x2="108" y2="290" />
          <line x1="92" y1="505" x2="108" y2="505" />
          <line x1="140" y1="540" x2="380" y2="540" />
          <line x1="140" y1="532" x2="140" y2="548" />
          <line x1="380" y1="532" x2="380" y2="548" />
        </g>
      </g>

      {/* Grain follows the seat board */}
      <g className="drawing-oak" fill="none" stroke="currentColor" strokeWidth="1.5">
        {[296, 302, 309].map((y, i) => (
          <path key={y} d={`M148 ${y} Q250 ${y - 4 + i} 318 ${y} T336 ${y}`} />
        ))}
      </g>

      {/* Leader lines and callouts */}
      <g className="drawing-ink" fill="none" stroke="currentColor" strokeWidth="1.3">
        <path d="M174 106 L182 106" />
        <path d="M174 274 L150 292" />
        <path d="M386 300 L356 303" />
        <path d="M386 344 L362 312" />
      </g>
      <g className="drawing-ink">
        <circle cx="182" cy="106" r="3" fill="var(--ink)" />
        <circle cx="150" cy="292" r="3" fill="var(--ink)" />
        <circle cx="356" cy="303" r="3" fill="var(--ink)" />
        <circle cx="362" cy="312" r="3" fill="var(--ink)" />
      </g>

      <g className="drawing-oak">
        <text className="drawing-label" x="24" y="112">
          01 / BACK POST — ASH
        </text>
        <text className="drawing-label" x="24" y="268">
          02 / SEAT — ONE BOARD
        </text>
        <text className="drawing-label" x="400" y="306" textAnchor="end">
          04 / WALNUT
        </text>
      </g>
      <g className="drawing-walnut">
        <text className="drawing-label" x="400" y="350" textAnchor="end">
          03 / TENON
        </text>
      </g>
      <g className="drawing-walnut">
        <text className="drawing-dim" x="500" y="294" transform="rotate(-90 500 294)" textAnchor="middle">
          780 MM
        </text>
        <text className="drawing-dim" x="100" y="398" transform="rotate(-90 100 398)" textAnchor="middle">
          450
        </text>
        <text className="drawing-dim" x="260" y="556" textAnchor="middle">
          420 MM
        </text>
      </g>
    </svg>
  );
}

export function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero__bar">
        <span className="brand">
          JOIN<i className="brand__slash" aria-hidden="true">/</i>03
        </span>
        <span className="hero__meta">Furniture maker — Bristol, UK</span>
        <span className="hero__meta">Workshop est. 2014</span>
      </div>

      <div className="hero__body">
        <Reveal variant="fade" delay={60}>
          <p className="eyebrow">Collection 03 — solid ash — made to order</p>
        </Reveal>

        <TextReveal
          as="h1"
          className="hero__title"
          text="EVERY JOINT HAS A JOB."
          split="words"
          stagger={90}
          duration={780}
        />

        <Reveal variant="up" delay={520}>
          <p className="hero__sub">
            A chair cut from solid ash and held together with through
            mortise-and-tenon joints. No veneers, no visible fixings. Six weeks
            from order to delivery.
          </p>
        </Reveal>

        <Reveal variant="up" delay={660}>
          <a className="cta" href="#joint">
            See how it is joined <span aria-hidden="true">↓</span>
          </a>
        </Reveal>
      </div>

      <div className="hero__stage">
        <div className="hero__stage-head">
          <span className="eyebrow">03 / The 03 chair</span>
          <span className="hero__stage-scale">Front elevation · 1:10</span>
        </div>
        <ChairDrawing />
      </div>

      <div className="hero__foot">
        <span>01 / JOIN</span>
        <span>Scroll to advance</span>
        <span>03 — Made to order</span>
      </div>
    </section>
  );
}
