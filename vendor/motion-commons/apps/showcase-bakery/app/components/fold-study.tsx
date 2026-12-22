"use client";

import { ScrollScrub, useReducedMotion } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Scored dough slab — crust ear, flour dust, fold crease. Not a flat beige blob. */
function DoughArt({ progress }: { progress: number }) {
  const fold = progress;
  const creaseOpacity = Math.max(0.15, 1 - fold);
  const earLift = 8 + fold * 14;

  return (
    <svg className="fold__dough-svg" viewBox="0 0 420 320" fill="none" aria-hidden="true">
      <rect width="420" height="320" fill="#e8dfcc" />
      {/* bench grain */}
      <g stroke="#d4c4a8" strokeWidth="1" opacity="0.55">
        <line x1="24" y1="48" x2="396" y2="48" />
        <line x1="24" y1="272" x2="396" y2="272" />
        <line x1="48" y1="24" x2="48" y2="296" />
        <line x1="372" y1="24" x2="372" y2="296" />
      </g>

      {/* shadow */}
      <ellipse cx="210" cy="248" rx="148" ry="18" fill="#cbb89a" opacity="0.55" />

      {/* dough body */}
      <path
        d={`M78 ${150 - earLift * 0.15}
           C96 96 140 72 210 ${68 - earLift * 0.2}
           C280 72 324 96 342 ${150 - earLift * 0.15}
           C348 188 330 228 210 236
           C90 228 72 188 78 ${150 - earLift * 0.15} Z`}
        fill="#dcc7a5"
        stroke="#201c17"
        strokeWidth="1.6"
      />
      <path
        d={`M96 ${148 - earLift * 0.1}
           C120 108 160 90 210 ${86 - earLift * 0.15}
           C260 90 300 108 324 ${148 - earLift * 0.1}
           C328 178 308 210 210 216
           C112 210 92 178 96 ${148 - earLift * 0.1} Z`}
        fill="#e5cca3"
        stroke="#8f4a2a"
        strokeWidth="1"
        opacity="0.85"
      />

      {/* crust scoring — three parallel ears */}
      <g stroke="#8f4a2a" strokeWidth="2.2" strokeLinecap="round" fill="none">
        <path d={`M118 ${128 - earLift * 0.3} C150 ${108 - earLift} 180 ${100 - earLift} 210 ${98 - earLift}`} />
        <path d={`M210 ${98 - earLift} C240 ${100 - earLift} 270 ${108 - earLift} 302 ${128 - earLift * 0.3}`} />
        <path d={`M130 ${148 - earLift * 0.2} C170 ${132 - earLift * 0.6} 210 ${128 - earLift * 0.7} 250 ${132 - earLift * 0.6} C280 ${136 - earLift * 0.4} 300 ${148 - earLift * 0.2} 310 ${158}`} opacity="0.7" />
      </g>
      <g stroke="#f2ecdf" strokeWidth="1.4" strokeLinecap="round" opacity="0.75">
        <path d={`M140 ${134 - earLift * 0.35} C175 ${118 - earLift * 0.85} 210 ${112 - earLift} 245 ${118 - earLift * 0.85}`} />
      </g>

      {/* fold crease that opens with scrub */}
      <path
        d={`M210 ${90 - earLift * 0.5} L210 220`}
        stroke="#201c17"
        strokeWidth="1.5"
        strokeDasharray="5 4"
        opacity={creaseOpacity}
      />
      <path
        d={`M210 ${110 - earLift * 0.3}
           C${210 - 40 * fold} ${140} ${210 - 55 * fold} ${170} ${210 - 30 * fold} 210`}
        stroke="#a5361f"
        strokeWidth="1.8"
        fill="none"
        opacity={0.35 + fold * 0.45}
      />
      <path
        d={`M210 ${110 - earLift * 0.3}
           C${210 + 40 * fold} ${140} ${210 + 55 * fold} ${170} ${210 + 30 * fold} 210`}
        stroke="#a5361f"
        strokeWidth="1.8"
        fill="none"
        opacity={0.35 + fold * 0.45}
      />

      {/* flour dust */}
      <g fill="#f2ecdf" opacity="0.7">
        {[
          [92, 120], [118, 98], [156, 86], [248, 84], [292, 102], [318, 130],
          [108, 186], [148, 202], [268, 198], [304, 176], [180, 78], [230, 76],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={i % 3 === 0 ? 2.4 : 1.5} />
        ))}
      </g>

      {/* crumb peek at high fold */}
      <g opacity={fold * 0.85}>
        <ellipse cx="210" cy="168" rx="54" ry="28" fill="#e8dfcc" stroke="#8f4a2a" strokeWidth="1" />
        {[
          [188, 160, 5], [210, 172, 7], [228, 158, 4], [200, 178, 3], [222, 180, 5],
        ].map(([cx, cy, r], i) => (
          <ellipse key={i} cx={cx} cy={cy} rx={r} ry={r * 0.7} fill="#c9a66e" stroke="#8f4a2a" strokeWidth="0.5" />
        ))}
      </g>
    </svg>
  );
}

/** A sticky study: scroll folds the dough and traces the hydration curve. */
export function FoldStudy() {
  const reduced = useReducedMotion();

  return (
    <section className="fold" id="method" aria-labelledby="method-title">
      <ScrollScrub className="fold__scroll" start="top" end="bottom">
        {(progress) => {
          const p = reduced ? 0.5 : clamp01(progress);
          const foldCount = Math.min(4, Math.floor(p * 4) + 1);
          const hydration = Math.round(62 + p * 16);
          const stageStyle = {
            "--fold-p": p,
            background:
              p > 0.85
                ? `color-mix(in srgb, #e8dfcc ${Math.max(0, (1 - p) / 0.15) * 100}%, #201c17)`
                : undefined,
          } as CSSProperties;

          return (
            <div className="fold__stage" style={stageStyle} data-exit={p > 0.88 ? "true" : "false"}>
              <div
                className="fold__scene"
                style={{ opacity: p <= 0.88 ? 1 : 1 - (p - 0.88) / 0.12 }}
              >
                <span className="fold__frame" aria-hidden="true" />
                <div className="fold__art" aria-hidden="true">
                  <DoughArt progress={p} />
                </div>
                <p className="fold__scene-note">
                  LAMINATION / {String(Math.round(p * 100)).padStart(3, "0")}%
                </p>
              </div>

              <div
                className="fold__readout"
                style={{ opacity: p <= 0.88 ? 1 : 1 - (p - 0.88) / 0.12 }}
              >
                <p className="kicker">02 / THE METHOD</p>
                <h2 className="fold__title" id="method-title">
                  Fold, then wait.
                </h2>
                <p className="fold__copy">
                  The dough is stretched and folded four times, thirty minutes apart. Between folds
                  it rests. Nothing is rushed to meet a shelf life.
                </p>
                <div className="fold__meter">
                  <span className="fold__figure">
                    {hydration}
                    <small>%</small>
                  </span>
                  <span className="fold__label">HYDRATION / TARGET 78%</span>
                </div>
                <div className="fold__ticks" aria-hidden="true">
                  {[0, 1, 2, 3].map((tick) => (
                    <span
                      className="fold__tick"
                      key={tick}
                      data-on={p * 4 > tick ? "true" : "false"}
                    />
                  ))}
                </div>
                <p className="fold__step">
                  FOLD {String(foldCount).padStart(2, "0")} / 04 &nbsp;·&nbsp; 30 MIN APART
                </p>
              </div>
            </div>
          );
        }}
      </ScrollScrub>
    </section>
  );
}
