"use client";

import Link from "next/link";
import { Reveal, TextReveal } from "@motion-commons/motion";
import { Glyph } from "./glyph";

export function Masthead() {
  return (
    <>
      <header className="bar">
        <span className="bar__mark">
          PACK <i>/</i> OF TEN
        </span>
        <span className="bar__meta">Ten sheets / drawn in Leeds</span>
        <span className="bar__meta bar__meta--right">Pack 011 / 2026</span>
      </header>

      <section className="hero">
        <div className="hero__main">
          <div className="hero__copy">
            <p className="eyebrow">Waterproof vinyl / die-cut / ten at a time</p>
            <h1 className="hero__title">
              <TextReveal as="span" text="TEN SHEETS." stagger={55} duration={760} />
              <TextReveal as="span" text="NO REPEATS." stagger={55} duration={760} />
            </h1>
            <Reveal as="p" className="hero__sub" variant="up" delay={420}>
              Every pack holds ten A6 sheets, printed on waterproof vinyl with a
              matte laminate. The characters are drawn by hand, then screened in
              Leeds.
            </Reveal>
          </div>
          <div className="hero__stack" aria-hidden="true">
            <div className="hero__sheet hero__sheet--back">
              <Glyph kind="toast" tone="paper" />
            </div>
            <div className="hero__sheet hero__sheet--front">
              <Glyph kind="moth" tone="orange" />
            </div>
          </div>
        </div>

        <div className="hero__foot">
          <Link className="cta" href="#pack">
            Open the pack
          </Link>
          <span className="hero__foot-note">Sheet 01 to 10 / in every envelope</span>
        </div>
      </section>
    </>
  );
}
