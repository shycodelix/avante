"use client";

import { clamp, easeOutCubic, ScrollScrub } from "@motion-commons/motion";
import { IrisArt } from "./camera-art";

const STOPS = [
  { stop: "f/1.4", light: "1/1", state: "WIDE OPEN" },
  { stop: "f/2", light: "1/2", state: "ONE STOP DOWN" },
  { stop: "f/2.8", light: "1/4", state: "TWO STOPS DOWN" },
  { stop: "f/4", light: "1/8", state: "THREE STOPS DOWN" },
  { stop: "f/5.6", light: "1/16", state: "FOUR STOPS DOWN" },
  { stop: "f/8", light: "1/32", state: "FIVE STOPS DOWN" },
  { stop: "f/11", light: "1/64", state: "SIX STOPS DOWN" },
  { stop: "f/16", light: "1/128", state: "SEVEN STOPS DOWN" },
] as const;

export function Aperture() {
  return (
    <section className="aperture" id="aperture">
      <ScrollScrub className="aperture__scrub" start="top" end="bottom">
        {(progress) => {
          const p = clamp(progress);
          const eased = easeOutCubic(p);
          const index = Math.min(STOPS.length - 1, Math.floor(p * STOPS.length));
          const current = STOPS[index] ?? STOPS[0];
          const opening = 172 - eased * 148;
          const twist = eased * 26;

          return (
            <div className="aperture__stage">
              <div className="aperture__head">
                <span className="eyebrow">02 / The aperture</span>
                <h2>Eight blades. One opening.</h2>
              </div>

              <div className="aperture__body">
                <div className="aperture__readout">
                  <span className="aperture__fstop">{current.stop}</span>
                  <span className="aperture__state">{current.state}</span>
                  <dl className="aperture__facts">
                    <div>
                      <dt>Light</dt>
                      <dd>{current.light} relative</dd>
                    </div>
                    <div>
                      <dt>Blades</dt>
                      <dd>08, straight edge</dd>
                    </div>
                    <div>
                      <dt>Drive</dt>
                      <dd>Stepping motor, 1/3 stop</dd>
                    </div>
                  </dl>
                  <p className="aperture__note">
                    The iris sits behind the mount on every prime. Stopping down
                    moves all eight leaves together, so the corner of the frame
                    falls away at the same rate as the centre.
                  </p>
                </div>

                <div className="aperture__iris-wrap">
                  <IrisArt opening={opening} twist={twist} />
                  <span className="iris__caption">IRIS / REAR ELEMENT</span>
                </div>
              </div>

              <div className="aperture__foot">
                <div className="aperture__scale" aria-hidden="true">
                  {STOPS.map((step, stepIndex) => (
                    <span
                      key={step.stop}
                      className={stepIndex === index ? "is-current" : undefined}
                    >
                      {step.stop}
                    </span>
                  ))}
                </div>
                <div className="aperture__rail" aria-hidden="true">
                  <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
                </div>
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
