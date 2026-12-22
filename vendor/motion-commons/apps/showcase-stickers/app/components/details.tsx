"use client";

import { Reveal, ScrollScrub } from "@motion-commons/motion";
import { MailerArt } from "./mailer-art";

export function Details() {
  return (
    <section className="details" id="details">
      <ScrollScrub className="details__scrub">
        {(progress) => (
          <>
            <div className="details__scrub-head">
              <span>Pack 011 / run of 500</span>
              <span>{String(Math.round(progress * 100)).padStart(3, "0")}%</span>
            </div>
            <div className="details__scrub-track">
              <div
                className="details__scrub-fill"
                style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }}
              />
            </div>
          </>
        )}
      </ScrollScrub>

      <div className="details__content">
        <div className="details__lead">
          <Reveal as="h2" className="details__title" variant="up">
            Get the next ten.
          </Reveal>
          <Reveal as="p" className="details__copy" variant="up" delay={110}>
            Pack 011 is at the printer now. It ships with a numbered card and one
            spare of whichever sheet you tear first.
          </Reveal>
          <a className="cta cta--large" href="mailto:ten@packoften.studio">
            Order pack 011
          </a>
        </div>

        <div className="details__lists">
          <div className="spec">
            <h3 className="spec__title">Finishes</h3>
            <dl>
              <dt>Laminate</dt>
              <dd>Matte, standard on every pack</dd>
              <dt>Alternate</dt>
              <dd>Gloss, pack 04 only</dd>
              <dt>Film</dt>
              <dd>Clear waterproof vinyl, 180 micron</dd>
            </dl>
          </div>
          <div className="spec">
            <h3 className="spec__title">Sizes</h3>
            <dl>
              <dt>Sheet</dt>
              <dd>A6 — 105 × 148 mm</dd>
              <dt>Character</dt>
              <dd>50–78 mm at the longest edge</dd>
              <dt>Border</dt>
              <dd>3 mm white die-cut edge</dd>
            </dl>
          </div>
          <div className="spec">
            <h3 className="spec__title">Shipping</h3>
            <dl>
              <dt>Packing</dt>
              <dd>Rigid mailer, tracked</dd>
              <dt>Dispatch</dt>
              <dd>Within two working days</dd>
              <dt>Rates</dt>
              <dd>UK £4 / EU £8 / Rest £12</dd>
            </dl>
          </div>
        </div>
      </div>

      <Reveal as="div" className="details__mailer" variant="up">
        <MailerArt />
      </Reveal>

      <footer className="footer">
        <span>PACK OF TEN / Drawn in Leeds</span>
        <span>Ten at a time / screened, not printed on demand</span>
        <span className="footer__credit">
          Original vector artwork —{" "}
          <a href="https://ramezhany.github.io/motion-commons/">
            Motion Commons index
          </a>{" "}
          · <a href="https://github.com/ramezhany/motion-commons">GitHub</a> ·{" "}
          <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
        </span>
      </footer>
    </section>
  );
}
