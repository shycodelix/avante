"use client";

import { Reveal, TextReveal } from "@motion-commons/motion";
import { BoardDrawing, GridTexture } from "./skate-art";

export function Hero() {
  return (
    <section className="hero" id="top">
      <GridTexture className="hero__grid" />

      <div className="hero__bar">
        <a className="brand" href="#top" aria-label="CURB home">
          CURB
          <i className="brand__dot" aria-hidden="true" />
        </a>
        <span className="hero__meta">Skateboards — Bristol, UK</span>
        <span className="hero__meta">Team of six / est. 2016</span>
      </div>

      <div className="hero__body">
        <div className="hero__copy">
          <Reveal variant="fade" delay={60}>
            <p className="eyebrow">Weekend series — deck 08</p>
          </Reveal>

          <TextReveal
            as="h1"
            className="hero__title"
            text="THE STREET IS THE COURSE."
            split="words"
            stagger={85}
            duration={760}
          />

          <Reveal variant="up" delay={520}>
            <p className="hero__sub">
              Seven-ply maple, 52 mm wheels, and a shape drawn around a ledge.
              Four runs a year, ridden by six people who spend their weekends
              outside.
            </p>
          </Reveal>

          <Reveal variant="up" delay={660}>
            <a className="cta" href="#flip">
              Watch the flip <span aria-hidden="true">↓</span>
            </a>
          </Reveal>
        </div>

        <div className="hero__figure">
          <div className="hero__figure-top">
            <span>FIG. 01</span>
            <span>8.0 × 31.5 IN</span>
          </div>
          <BoardDrawing variant="graphic" className="hero__board-art" />
          <div className="hero__figure-foot">
            <span>52 MM / 99A</span>
            <span>139 MM TRUCKS</span>
          </div>
        </div>
      </div>

      <div className="hero__foot">
        <span>01 / CURB</span>
        <span>Scroll to rotate</span>
        <span>07-PLY MAPLE</span>
      </div>
    </section>
  );
}
