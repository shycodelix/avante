"use client";

import { ImageReveal, Reveal } from "@motion-commons/motion";

type PlateDrawingProps = { variant: 0 | 1 | 2 };

/** Original section drawings: through tenon, ash board grain, drawbore pin. */
function PlateDrawing({ variant }: PlateDrawingProps) {
  const hatch = `plate-hatch-${variant}`;
  const dots = `plate-dots-${variant}`;

  return (
    <svg
      className="plate-drawing"
      viewBox="0 0 420 360"
      role="img"
      aria-label={
        variant === 0
          ? "Section drawing of a through mortise and tenon with a walnut pin"
          : variant === 1
            ? "Ash board with longitudinal grain lines and a ruling scale"
            : "Drawbore drawing with offset holes and an angled walnut pin"
      }
    >
      <defs>
        <pattern
          id={hatch}
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="9" stroke="var(--ink)" strokeWidth="1.2" />
        </pattern>
        <pattern id={dots} width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="2" fill="var(--oak)" opacity="0.5" />
        </pattern>
      </defs>

      {variant === 0 && (
        <g>
          <rect x="40" y="76" width="150" height="208" fill={`url(#${hatch})`} stroke="var(--ink)" strokeWidth="2" />
          <rect x="104" y="126" width="52" height="108" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" />
          {[100, 124, 148, 172, 196, 220, 244, 268].map((y) => (
            <line key={y} x1="46" y1={y} x2="96" y2={y} stroke="var(--oak)" strokeWidth="1.2" />
          ))}
          <rect x="242" y="140" width="140" height="76" fill={`url(#${hatch})`} stroke="var(--ink)" strokeWidth="2" />
          <path d="M154 158 L242 158 L242 198 L154 198 Z" fill="var(--oak-soft)" stroke="var(--ink)" strokeWidth="2" />
          <path d="M154 158 L166 170 M154 198 L166 186" fill="none" stroke="var(--walnut)" strokeWidth="2" />
          {[166, 178, 190].map((y) => (
            <line key={y} x1="174" y1={y} x2="236" y2={y} stroke="var(--oak)" strokeWidth="1.2" />
          ))}
          <rect x="126" y="148" width="16" height="64" fill="var(--walnut)" stroke="var(--ink)" strokeWidth="1.5" />
          <g stroke="var(--walnut)" strokeWidth="1.4" fill="none">
            <line x1="154" y1="120" x2="242" y2="120" />
            <line x1="154" y1="114" x2="154" y2="126" />
            <line x1="242" y1="114" x2="242" y2="126" />
            <line x1="242" y1="140" x2="260" y2="158" />
            <path d="M126 148 L104 128" />
          </g>
          <text className="drawing-dim" x="198" y="114" textAnchor="middle">
            12 MM
          </text>
          <text className="drawing-dim" x="264" y="164">
            8°
          </text>
          <text className="drawing-label" x="40" y="60">
            01 / POST — THROUGH MORTISE
          </text>
          <text className="drawing-label" x="400" y="128" textAnchor="end">
            02 / RAIL
          </text>
          <text className="drawing-walnut-text" x="60" y="318">
            03 / PIN — 6 MM WALNUT
          </text>
        </g>
      )}

      {variant === 1 && (
        <g>
          <rect x="34" y="112" width="352" height="132" fill="var(--oak-soft)" stroke="var(--ink)" strokeWidth="2" />
          {[126, 142, 158, 174, 190, 206, 222, 238].map((y, i) => (
            <path
              key={y}
              d={`M42 ${y} Q140 ${y - 7 + i} 236 ${y} T378 ${y}`}
              fill="none"
              stroke="var(--oak)"
              strokeWidth={i % 3 === 0 ? 2 : 1.2}
            />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M386 ${124 + i * 24} q -14 12 0 24`}
              fill="none"
              stroke="var(--ink)"
              strokeWidth="1.2"
            />
          ))}
          <rect x="34" y="112" width="16" height="132" fill={`url(#${dots})`} stroke="var(--ink)" strokeWidth="1.5" />
          <g stroke="var(--ink)" strokeWidth="1.4" fill="none">
            <line x1="34" y1="282" x2="386" y2="282" />
            {Array.from({ length: 13 }, (_, i) => (
              <line key={i} x1={34 + i * 29.3} y1="282" x2={34 + i * 29.3} y2={i % 4 === 0 ? 268 : 276} />
            ))}
          </g>
          <text className="drawing-dim" x="210" y="302" textAnchor="middle">
            420 MM / ONE BOARD LOT
          </text>
          <text className="drawing-label" x="34" y="88">
            LONGITUDINAL GRAIN — FAS GRADE
          </text>
          <text className="drawing-walnut-text" x="34" y="336">
            GRAIN RUNS THROUGH THE SEAT
          </text>
        </g>
      )}

      {variant === 2 && (
        <g>
          <rect x="52" y="82" width="170" height="200" fill={`url(#${hatch})`} stroke="var(--ink)" strokeWidth="2" />
          <rect x="222" y="104" width="158" height="178" fill={`url(#${dots})`} stroke="var(--ink)" strokeWidth="2" />
          <circle cx="216" cy="182" r="19" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" strokeDasharray="6 5" />
          <circle cx="232" cy="182" r="19" fill="none" stroke="var(--walnut)" strokeWidth="1.6" strokeDasharray="6 5" />
          <rect x="204" y="104" width="18" height="156" transform="rotate(6 213 182)" fill="var(--walnut)" stroke="var(--ink)" strokeWidth="1.5" />
          <line x1="252" y1="182" x2="322" y2="182" stroke="var(--walnut)" strokeWidth="1.4" strokeDasharray="4 4" />
          <text className="drawing-dim" x="264" y="174">
            6 MM
          </text>
          <g stroke="var(--ink)" strokeWidth="1.2" fill="none">
            <path d="M204 182 L132 134" />
            <path d="M232 182 L300 246" />
            <path d="M222 104 L222 62" />
          </g>
          <text className="drawing-label" x="42" y="54">
            01 / DRAWBORE — OFFSET 2 MM
          </text>
          <text className="drawing-label" x="300" y="258">
            02 / PIN
          </text>
          <text className="drawing-walnut-text" x="52" y="318">
            03 / DRIVE HOME — DRY FIT
          </text>
        </g>
      )}
    </svg>
  );
}

const PLATES = [
  { index: "01 / Section", title: "Through mortise and tenon" },
  { index: "02 / Material", title: "Solid ash, one board lot" },
  { index: "03 / Lock", title: "Drawbored and pinned" },
] as const;

export function Plates() {
  return (
    <section className="craft" id="joint">
      <div className="craft__head">
        <p className="eyebrow">03 / Joinery</p>
        <Reveal variant="clip" threshold={0.08}>
          <h2>THE JOINT DOES THE WORK.</h2>
        </Reveal>
        <p className="craft__intro">
          A through tenon is cut to 12 mm with an 8° shoulder, fitted dry, then
          locked with a walnut pin. The joint carries the load; the glue only
          holds the fit.
        </p>
      </div>

      <div className="craft__dim craft__dim--h">
        <span>
          <i>420 MM</i>
        </span>
      </div>
      <div className="craft__dim craft__dim--v">
        <span>
          <i>780 MM</i>
        </span>
      </div>
      <span className="craft__registration" aria-hidden="true">
        03 / JOIN
      </span>

      <div className="plates">
        {PLATES.map((plate, index) => (
          <figure className="plate" key={plate.index}>
            <ImageReveal
              direction="up"
              className="plate__reveal"
              delay={index * 120}
              duration={900}
            >
              <div className="plate__art">
                <PlateDrawing variant={index as 0 | 1 | 2} />
              </div>
            </ImageReveal>
            <figcaption>
              <b>{plate.index}</b>
              {plate.title}
            </figcaption>
          </figure>
        ))}
      </div>

      <p className="craft__note">Collection 03 — six-week lead time — made to order</p>
    </section>
  );
}
