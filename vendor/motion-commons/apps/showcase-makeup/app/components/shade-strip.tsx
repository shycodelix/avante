"use client";

import { ScrollScrub, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";

type Shade = {
  code: string;
  name: string;
  hex: string;
  formula: string;
  finish: string;
  undertone: string;
};

const shades: Shade[] = [
  { code: "01", name: "Veil", hex: "#f2e6d9", formula: "SHEER", finish: "SATIN", undertone: "NEUTRAL" },
  { code: "02", name: "Chalk", hex: "#eee0cc", formula: "SHEER", finish: "MATTE", undertone: "COOL" },
  { code: "03", name: "Porcelain", hex: "#ead4bd", formula: "BUILD", finish: "SATIN", undertone: "COOL" },
  { code: "04", name: "Ivory", hex: "#e5c9ad", formula: "COVER", finish: "MATTE", undertone: "WARM" },
  { code: "05", name: "Sand", hex: "#dfc0a2", formula: "BUILD", finish: "SATIN", undertone: "WARM" },
  { code: "06", name: "Linen", hex: "#d7b394", formula: "GLOW", finish: "SATIN", undertone: "NEUTRAL" },
  { code: "07", name: "Oat", hex: "#cfab8c", formula: "MATTE", finish: "MATTE", undertone: "NEUTRAL" },
  { code: "08", name: "Biscuit", hex: "#c7a080", formula: "BUILD", finish: "SATIN", undertone: "WARM" },
  { code: "09", name: "Beige", hex: "#be9474", formula: "COVER", finish: "MATTE", undertone: "NEUTRAL" },
  { code: "10", name: "Honey", hex: "#b58967", formula: "GLOW", finish: "SATIN", undertone: "WARM" },
  { code: "11", name: "Caramel", hex: "#aa7b5a", formula: "BUILD", finish: "SATIN", undertone: "WARM" },
  { code: "12", name: "Amber", hex: "#9f6e4e", formula: "MATTE", finish: "MATTE", undertone: "WARM" },
  { code: "13", name: "Toffee", hex: "#906145", formula: "COVER", finish: "MATTE", undertone: "NEUTRAL" },
  { code: "14", name: "Chestnut", hex: "#81543c", formula: "BUILD", finish: "SATIN", undertone: "WARM" },
  { code: "15", name: "Cocoa", hex: "#724835", formula: "MATTE", finish: "MATTE", undertone: "NEUTRAL" },
  { code: "16", name: "Espresso", hex: "#603c2f", formula: "COVER", finish: "MATTE", undertone: "COOL" },
  { code: "17", name: "Ink", hex: "#3c2926", formula: "COVER", finish: "SATIN", undertone: "COOL" },
  { code: "18", name: "Rose", hex: "#ca9081", formula: "SHEER", finish: "SATIN", undertone: "COOL" },
  { code: "19", name: "Petal", hex: "#c67b71", formula: "BUILD", finish: "SATIN", undertone: "COOL" },
  { code: "20", name: "Coral", hex: "#cd6b52", formula: "GLOW", finish: "SATIN", undertone: "WARM" },
  { code: "21", name: "Vermilion", hex: "#de411f", formula: "MATTE", finish: "MATTE", undertone: "WARM" },
  { code: "22", name: "Brick", hex: "#a94d38", formula: "BUILD", finish: "MATTE", undertone: "WARM" },
  { code: "23", name: "Plum", hex: "#6e3b4b", formula: "COVER", finish: "SATIN", undertone: "COOL" },
  { code: "24", name: "Berry", hex: "#522c3b", formula: "GLOW", finish: "SATIN", undertone: "COOL" },
];

/** Scroll-controlled shade strip: 24 pans, one live readout. */
export function ShadeStrip() {
  return (
    <ScrollScrub className="spectrum__scrub" start="top" end="bottom">
      {(progress) => {
        const p = clamp(progress);
        const position = p * (shades.length - 1);
        const active = Math.round(position);
        const shade = shades[active];

        return (
          <div className="spectrum__stage" style={{ "--p": p } as CSSProperties}>
            <div className="spectrum__head">
              <span className="eyebrow">Spectrum / 01 — 24</span>
              <span className="spectrum__counter">SHADE {shade.code} / 24</span>
            </div>

            <div className="spectrum__body">
              <div className="spectrum__readout" key={shade.code}>
                <div className="spectrum__figure">
                  <span className="spectrum__index">{shade.code}</span>
                  <span className="spectrum__name">{shade.name}</span>
                </div>
                <div className="spectrum__specs">
                  <div className="spectrum__spec">
                    <span>FORMULA</span>
                    <span className="spectrum__spec-value">{shade.formula}</span>
                  </div>
                  <div className="spectrum__spec">
                    <span>UNDERTONE</span>
                    <span>{shade.undertone}</span>
                  </div>
                  <div className="spectrum__spec">
                    <span>FINISH</span>
                    <span className="spectrum__spec-value">{shade.finish}</span>
                  </div>
                  <div className="spectrum__spec">
                    <span>PIGMENT CODE</span>
                    <span>P-{shade.code}</span>
                  </div>
                  <div className="spectrum__hex">{shade.hex.toUpperCase()} / LOT 02</div>
                </div>
              </div>

              <div className="swatches" aria-hidden="true">
                {shades.map((item, index) => {
                  const distance = Math.abs(index - position);
                  const grow = 1 + Math.max(0, 2.2 - distance) * 1.9;
                  return (
                    <span
                      className={index === active ? "swatch is-active" : "swatch"}
                      key={item.code}
                      style={{ backgroundColor: item.hex, flexGrow: grow }}
                    />
                  );
                })}
              </div>
              <div className="spectrum__axis" aria-hidden="true">
                <span>01 / SHEER</span>
                <span>12 / DEPTH</span>
                <span>24 / INTENSE</span>
              </div>
            </div>

            <div className="spectrum__foot">
              <span>DRAG THE SCROLL / READ THE MARKER</span>
              <span className="spectrum__track">
                <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
              </span>
              <span>{String(Math.round(p * 100)).padStart(3, "0")} / 100</span>
            </div>
          </div>
        );
      }}
    </ScrollScrub>
  );
}
