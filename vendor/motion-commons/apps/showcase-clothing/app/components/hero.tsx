"use client";

import Link from "next/link";
import { Reveal, TextReveal } from "@motion-commons/motion";

function PatternPlate() {
  return (
    <svg className="hero__plate-svg" viewBox="0 0 200 260" fill="none" aria-hidden="true">
      <rect width="200" height="260" fill="#0c0c0a" stroke="rgba(239,236,225,0.26)" />
      {/* graded jacket front with seam allowances */}
      <path
        d="M48 36h104l12 22v128l-20 40H56l-20-40V58l12-22Z"
        fill="none"
        stroke="#d9ff21"
        strokeWidth="1.5"
        strokeDasharray="5 4"
        transform="rotate(-8 100 130)"
      />
      <path
        d="M58 48h84l8 16v118l-14 28H64l-14-28V64l8-16Z"
        fill="#efece1"
        stroke="#efece1"
        transform="rotate(-8 100 130)"
      />
      <path d="M100 48v162" stroke="#0c0c0a" strokeWidth="1" strokeDasharray="2 3" transform="rotate(-8 100 130)" />
      <path d="M58 68h84" stroke="#0c0c0a" strokeWidth="1.1" transform="rotate(-8 100 130)" />
      <path d="M58 100h-10M142 100h10" stroke="#d9ff21" strokeWidth="2" transform="rotate(-8 100 130)" />
      <rect x="72" y="112" width="26" height="12" stroke="#0c0c0a" fill="none" transform="rotate(-8 100 130)" />
      <text x="14" y="246" fill="rgba(239,236,225,0.55)" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.16em" }}>
        01 / 05 · GRADED
      </text>
    </svg>
  );
}

export function Hero() {
  return (
    <>
      <header className="bar">
        <span className="bar__mark">
          FORM <i>&amp;</i> SEAM
        </span>
        <span className="bar__meta">Run 05 / AW26 / Bristol</span>
        <span className="bar__meta bar__meta--right">Cut to order</span>
      </header>

      <section className="hero">
        <div className="hero__main">
          <div className="hero__copy">
            <p className="eyebrow">Pattern cutting / small runs / traceable cloth</p>
            <h1 className="hero__title">
              <TextReveal as="span" text="PATTERN FIRST." stagger={55} duration={760} />
              <TextReveal as="span" text="NOTHING WASTED." stagger={55} duration={760} />
            </h1>
            <Reveal as="p" className="hero__sub" variant="up" delay={420}>
              We cut, sew and finish each garment in runs of 24 to 60 pieces. Every
              cloth is traceable to the mill that wove it.
            </Reveal>
          </div>
          <div className="hero__plate" aria-hidden="true">
            <PatternPlate />
          </div>
        </div>

        <div className="hero__foot">
          <Link className="cta" href="#process">
            See the process
          </Link>
          <span className="hero__foot-note">
            Patterns graded in-house / Labels numbered by hand
          </span>
        </div>
      </section>
    </>
  );
}
