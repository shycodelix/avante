"use client";

import { ScrollScrub } from "@motion-commons/motion";
import { BoardDrawing } from "./skate-art";

const TICKS = [0, 90, 180, 270, 360];

export function Flip() {
  return (
    <section className="flip" id="flip">
      <ScrollScrub className="flip__track" start="top" end="bottom">
        {(progress) => {
          const degrees = progress * 360;
          const active = Math.min(4, Math.round(progress * 4));
          const face = progress < 0.5 ? "GRIP / BLACK" : "GRAPHIC / ORANGE";

          return (
            <div className="flip__inner">
              <div className="flip__head">
                <p className="eyebrow">02 / Kickflip, one rotation</p>
                <span className="flip__face">{face}</span>
              </div>

              <div className="flip__stage">
                <div
                  className="deck"
                  style={{ transform: `rotateY(${degrees}deg) rotateZ(-4deg) scale(0.92)` }}
                >
                  <div className="deck__face deck__face--top">
                    <BoardDrawing variant="grip" />
                  </div>
                  <div className="deck__face deck__face--bottom">
                    <BoardDrawing variant="graphic" />
                  </div>
                </div>
                <span className="flip__axis" aria-hidden="true" />
              </div>

              <div className="flip__readout">
                <div className="flip__angle">
                  <span className="flip__deg">
                    {String(Math.round(degrees)).padStart(3, "0")}
                    <i>°</i>
                  </span>
                  <span className="flip__caption">7-PLY MAPLE / 52 MM / 139 MM</span>
                </div>
                <ol className="flip__ticks">
                  {TICKS.map((tick, index) => (
                    <li className={index === active ? "is-active" : ""} key={tick}>
                      {String(tick).padStart(3, "0")}°
                    </li>
                  ))}
                </ol>
              </div>

              <div className="flip__bar">
                <i style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} />
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
