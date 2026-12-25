"use client";

import { ScrollScrub } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { Wheel } from "./bike-art";

export function WheelScrub() {
  return (
    <ScrollScrub className="revolution" start="enter" end="exit">
      {(progress) => {
        const p = Math.min(1, Math.max(0, progress));
        const degrees = Math.round(p * 360);
        const meters = (p * 2.13).toFixed(2);
        const teeth = 10 + Math.floor(p * 32);

        return (
          <div
            className="revolution__inner"
            id="revolution"
            style={{ "--p": p } as CSSProperties}
          >
            <div className="revolution__head">
              <span className="eyebrow">02 / 05 — One revolution</span>
              <span className="revolution__note">
                Scrub the page · the wheel follows your scroll
              </span>
            </div>

            <div className="revolution__body">
              <div className="revolution__art">
                <Wheel rotation={degrees} className="revolution__wheel" />
                <span className="revolution__hubline" aria-hidden="true" />
              </div>

              <div className="revolution__readout">
                <div className="revolution__value">
                  {String(degrees).padStart(3, "0")}<span>°</span>
                </div>
                <p className="revolution__caption">
                  Degrees of crank travel. One turn of the wheels takes you
                  2.13 metres down the road.
                </p>
                <dl className="revolution__facts">
                  <div>
                    <dt>Distance</dt>
                    <dd>{meters} m</dd>
                  </div>
                  <div>
                    <dt>Cassette</dt>
                    <dd>{teeth} t selected</dd>
                  </div>
                  <div>
                    <dt>Speeds</dt>
                    <dd>2 × 11 = 22</dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="revolution__track" aria-hidden="true">
              <span className="revolution__fill" />
              <span className="revolution__marker" />
            </div>

            <div className="revolution__foot">
              <span>0° — top dead centre</span>
              <span>180° — bottom bracket passes over</span>
              <span>360° — back where you started</span>
            </div>
          </div>
        );
      }}
    </ScrollScrub>
  );
}
