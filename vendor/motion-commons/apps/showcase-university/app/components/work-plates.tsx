"use client";

import { ImageReveal, Reveal } from "@motion-commons/motion";
import { BriefStamp, GridMarks, ThesisSeal } from "./artwork";

export function WorkPlates() {
  return (
    <section className="work" id="work" aria-label="Work from the terms">
      <div className="work__head">
        <div>
          <span className="label">03 / Work</span>
          <Reveal as="h2" className="section-title">
            A year, in three documents.
          </Reveal>
        </div>
        <Reveal as="p" className="work__intro" variant="up" delay={120}>
          A grid sheet, a live brief and a thesis cover. Each is a record of a
          decision made in public — the same work the mentors argued about.
        </Reveal>
      </div>

      <div className="work__grid">
        <figure className="sheet">
          <ImageReveal
            className="sheet__window"
            direction="up"
            mode="scroll"
            start="enter"
            end="center"
          >
            <div className="sheet__art sheet__art--grid">
              <span className="sheet__tag">FOUNDATIONS / G—04</span>
              <span className="sheet__specimen" aria-hidden="true">
                Aa
              </span>
              <GridMarks className="sheet__drawing" />
              <span className="sheet__footer">TYPE / GRID / MATTER</span>
            </div>
          </ImageReveal>
          <figcaption className="sheet__caption">
            <span>Sheet 01</span>
            <span>Grid study · Term one, week 04</span>
          </figcaption>
        </figure>

        <figure className="sheet">
          <ImageReveal
            className="sheet__window"
            direction="right"
            mode="scroll"
            start="enter"
            end="center"
          >
            <div className="sheet__art sheet__art--brief">
              <span className="sheet__tag">STUDIO / BRIEF 07</span>
              <BriefStamp className="sheet__stamp" />
              <span className="sheet__large" aria-hidden="true">
                07
              </span>
              <span className="sheet__footer">CRITIQUE / THURSDAY 16:00</span>
            </div>
          </ImageReveal>
          <figcaption className="sheet__caption">
            <span>Sheet 02</span>
            <span>Live brief · Term two, week 19</span>
          </figcaption>
        </figure>

        <figure className="sheet">
          <ImageReveal
            className="sheet__window"
            direction="up"
            mode="scroll"
            start="enter"
            end="center"
          >
            <div className="sheet__art sheet__art--thesis">
              <span className="sheet__tag">THESIS / T—03</span>
              <span className="sheet__index" aria-hidden="true">
                INDEX
              </span>
              <ThesisSeal className="sheet__stamp sheet__stamp--seal" />
              <span className="sheet__footer">36 WEEKS / ONE QUESTION</span>
            </div>
          </ImageReveal>
          <figcaption className="sheet__caption">
            <span>Sheet 03</span>
            <span>Thesis cover · Term three, week 36</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
