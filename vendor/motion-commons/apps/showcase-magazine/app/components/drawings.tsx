"use client";

import { useId, type CSSProperties } from "react";

/**
 * All drawings in SECTION are original SVG: measured plan, elevation and
 * section studies plus three typeset covers and a correspondents' route
 * diagram. Nothing is traced, downloaded or borrowed; every line, label and
 * hatch mark is generated here from flat geometry.
 */

function Grid({ id, width, height }: { id: string; width: number; height: number }) {
  return (
    <defs>
      <pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="0.7" className="m-dot" />
      </pattern>
      <pattern id={`${id}-hatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0V8" className="m-hatch" />
      </pattern>
      <rect id={`${id}-size`} width={width} height={height} />
    </defs>
  );
}

function Reg({ x, y }: { x: number; y: number }) {
  return (
    <g className="m-reg">
      <circle cx={x} cy={y} r="6" />
      <path d={`M${x - 12} ${y}h6 M${x + 6} ${y}h6 M${x} ${y - 12}v6 M${x} ${y + 6}v6`} />
    </g>
  );
}

function Dim({
  x1,
  x2,
  y,
  label,
}: {
  x1: number;
  x2: number;
  y: number;
  label: string;
}) {
  return (
    <g className="m-dim">
      <path d={`M${x1} ${y - 5}v10 M${x2} ${y - 5}v10 M${x1} ${y}H${x2}`} />
      <path d={`M${x1} ${y}l7 -3v6z M${x2} ${y}l-7 -3v6z`} className="m-dim-fill" />
      <text x={(x1 + x2) / 2} y={y - 8} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

function Caption({ x, y, code, title }: { x: number; y: number; code: string; title: string }) {
  return (
    <g>
      <path d={`M${x} ${y - 12}H${x + 320}`} className="m-line" />
      <text className="m-caption" x={x} y={y}>
        {code}
      </text>
      <text className="m-caption" x={x + 320} y={y} textAnchor="end">
        {title}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Three spread drawings, drawn large enough to read on their own        */
/* ------------------------------------------------------------------ */

function PlanDiagram() {
  return (
    <g>
      <path d="M56 54h288v244H56Z" className="m-fill m-line" />
      <path d="M56 168h150 M206 54v108 M206 190v108 M120 168v130 M120 54v76" className="m-line" />
      <path d="M206 162a22 22 0 0 1-22-22 M206 196a22 22 0 0 0-22 22" className="m-thin" />
      <path d="M120 54a18 18 0 0 0 18 18 M120 298a20 20 0 0 1 20-20" className="m-thin" />
      <rect x="72" y="70" width="36" height="72" className="m-hatched" />
      <rect x="224" y="70" width="104" height="26" className="m-hatched" />
      <rect x="224" y="216" width="46" height="66" className="m-rust-fill" />
      <path d="M74 282h34v-18h-34z M252 110h58v40h-58z" className="m-thin" />
      <path d="M76 246q54 -44 116 -30t118 -62" className="m-route" />
      <path d="M300 152l8 -4 -2 9" className="m-dim-fill" />
      <text className="m-label" x="80" y="120">01 / THRESHOLD</text>
      <text className="m-label" x="226" y="316">02 / PUBLIC ROOM</text>
      <text className="m-label" x="64" y="44">N ↑ &nbsp;·&nbsp; 1:200</text>
      <Dim x1={56} x2={344} y={328} label="22 400 MM" />
      <Caption x={56} y={362} code="FIG. 01 / PLAN" title="ARRIVAL · THRESHOLD · ROUTE" />
    </g>
  );
}

function ElevationDiagram() {
  return (
    <g>
      <path d="M52 70h296v232H52Z" className="m-fill m-line" />
      {[0, 1, 2, 3, 4, 5].map((index) => {
        const x = 58 + index * 48;
        return (
          <g key={index}>
            <rect x={x} y={86} width="38" height={index === 3 ? 186 : 156} className="m-hatched" />
            <path d={`M${x + 19} 86v${index === 3 ? 186 : 156}`} className="m-thin" />
            <path d={`M${x} ${86 + (index === 3 ? 186 : 156) / 2}h38`} className="m-thin" />
          </g>
        );
      })}
      <path d="M52 276h296" className="m-route" />
      <path d="M40 276h24 M344 276h24" className="m-thin" />
      <text className="m-label" x="52" y="58">SOUTH FACE / RAIN SIDE</text>
      <text className="m-label" x="218" y="248">BAY 04 / PATCHED 2019</text>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
        <path key={index} d={`M${52 + index * 42} 296v8`} className="m-thin" />
      ))}
      <Dim x1={52} x2={348} y={314} label="28 800 MM / SIX BAYS" />
      <Caption x={52} y={362} code="FIG. 02 / ELEVATION" title="FACE · MATERIAL · WEATHER" />
    </g>
  );
}

function SectionDiagram() {
  return (
    <g>
      <path d="M52 62h296v240H52Z" className="m-fill m-line" />
      {[0, 1, 2, 3].map((index) => {
        const y = 96 + index * 54;
        return (
          <g key={index}>
            <path d={`M${60 + index * 8} ${y}h${264 - index * 16}v10H${60 + index * 8}Z`} className="m-solid" />
            <path d={`M${72 + index * 8} ${y - 14}h${34} M${180} ${y - 22}h${62}`} className="m-thin" />
          </g>
        );
      })}
      <path d="M262 56v244" className="m-route" />
      <path d="M264 72l-6 12h12z M264 126l-6 12h12z M264 180l-6 12h12z" className="m-dim-fill" />
      <path d="M124 290l14 -22 14 22 M124 236l14 -22 14 22" className="m-thin" />
      <rect x="84" y="266" width="34" height="24" className="m-rust-fill" />
      <text className="m-label" x="58" y="52">CUT A—A / LOOKING EAST</text>
      <text className="m-label" x="272" y="304">LIGHT WELL</text>
      <Dim x1={52} x2={348} y={324} label="FOUR LEVELS / 3 400 MM" />
      <Caption x={52} y={362} code="FIG. 03 / SECTION" title="CUT · FLOOR · LIGHT" />
    </g>
  );
}

const spreadDiagrams = {
  PLAN: PlanDiagram,
  ELEVATION: ElevationDiagram,
  SECTION: SectionDiagram,
} as const;

export type SpreadKind = keyof typeof spreadDiagrams;

export function SpreadDrawing({ kind }: { kind: SpreadKind }) {
  const id = useId().replace(/:/g, "");
  const Diagram = spreadDiagrams[kind];
  return (
    <svg
      className="m-drawing"
      viewBox="0 0 400 390"
      role="img"
      aria-label={`Measured ${kind.toLowerCase()} drawing with figure number, scale, dimension line and caption.`}
      style={{ "--hatch": `url(#spread-${kind}-${id}-hatch)` } as CSSProperties}
    >
      <Grid id={`spread-${kind}-${id}`} width={400} height={390} />
      <rect width="400" height="390" fill={`url(#spread-${kind}-${id})`} />
      <Reg x={18} y={18} />
      <Reg x={382} y={18} />
      <Reg x={18} y={372} />
      <Reg x={382} y={372} />
      <Diagram />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Covers — typeset and ruled, with a real drawing on every sheet        */
/* ------------------------------------------------------------------ */

const coverDiagrams = {
  plan: (id: string) => (
    <g key="plan">
      <path d="M62 168h276v152H62Z" className="m-fill m-line" />
      <path d="M62 238h132 M194 168v70 M194 240v80 M116 238v82" className="m-line" />
      <path d="M194 232a18 18 0 0 1-18-18" className="m-thin" />
      <rect x="74" y="180" width="30" height="44" className="m-hatched" />
      <rect x="210" y="180" width="112" height="22" className="m-hatched" />
      <path d="M78 300q56 -36 116 -24t96 -38" className="m-route" />
      <text className="m-label" x="72" y="308">THRESHOLD / PUBLIC ROOM</text>
      <text className="m-label" x="286" y="164" textAnchor="end">1:200</text>
      <path d={`M62 336h276`} className="m-thin" />
      <text className="m-caption" x="62" y="352">FIG. 01 / PLAN — SECTION 21</text>
    </g>
  ),
  frame: (id: string) => (
    <g key="frame">
      {[0, 1, 2, 3, 4].map((index) => (
        <g key={index}>
          <path d={`M${68 + index * 54} 168v152`} className="m-line" />
          <path d={`M${68 + index * 54} 168l-8 -12 M${68 + index * 54} 168l8 -12`} className="m-thin" />
        </g>
      ))}
      <path d="M62 168h278 M62 254h278 M62 320h278" className="m-line" />
      <path d="M62 320l278 -152 M340 320L62 168" className="m-thin" opacity="0.5" />
      <rect x="122" y="168" width="54" height="86" className="m-rust-fill" />
      <text className="m-label" x="68" y="156">BAY 04 / PATCHED 2019</text>
      <text className="m-caption" x="62" y="352">FIG. 02 / FRAME — SECTION 20</text>
    </g>
  ),
  reuse: (id: string) => (
    <g key="reuse">
      <path d="M62 168h276v152H62Z" className="m-fill m-line" />
      {[0, 1, 2].map((index) => (
        <path key={index} d={`M${70 + index * 6} ${204 + index * 46}h${260 - index * 12}v9H${70 + index * 6}Z`} className="m-solid" />
      ))}
      <path d="M300 168v152" className="m-route" />
      <path d="M84 300l16 -24 16 24 M84 254l16 -24 16 24" className="m-thin" />
      <rect x="112" y="272" width="38" height="32" className="m-rust-fill" />
      <text className="m-label" x="68" y="156">AFTER USE / CUT A—A</text>
      <text className="m-caption" x="62" y="352">FIG. 03 / SECTION — SECTION 19</text>
    </g>
  ),
} as const;

export type CoverKind = keyof typeof coverDiagrams;

export function CoverArt({
  issue,
  kind,
  title,
  deck,
}: {
  issue: string;
  kind: CoverKind;
  title: [string, string, string];
  deck: string;
}) {
  const id = useId().replace(/:/g, "");
  const [line1, line2, line3] = title;
  return (
    <svg
      className="cover-art"
      viewBox="0 0 400 520"
      role="img"
      aria-label={`SECTION issue ${issue}, ${title.join(" ")}. A typeset cover with an original ${kind} drawing.`}
      style={{ "--hatch": `url(#cover-${kind}-${id}-hatch)` } as CSSProperties}
    >
      <Grid id={`cover-${kind}-${id}`} width={400} height={520} />
      <rect width="400" height="520" fill={`url(#cover-${kind}-${id})`} opacity="0.5" />
      <Reg x={18} y={18} />
      <Reg x={382} y={18} />
      <Reg x={18} y={502} />
      <Reg x={382} y={502} />
      <rect x="62" y="48" width="276" height="424" className="m-cover-frame" />

      <text className="m-masthead" x="62" y="86">SECTION</text>
      <text className="m-masthead" x="338" y="86" textAnchor="end">NO. {issue}</text>
      <path d="M62 98h276" className="m-rule-thick" />
      {coverDiagrams[kind](id)}

      <text className="m-cover-title" x="62" y="402">{line1}</text>
      <text className="m-cover-title" x="62" y="444">{line2}</text>
      <text className="m-cover-title" x="62" y="486">{line3}</text>
      <text className="m-label" x="338" y="486" textAnchor="end">{deck}</text>
      {Array.from({ length: 6 }, (_, index) => (
        <rect key={index} x={296 + index * 8} y={92} width="6" height="6" className={index === 0 ? "m-tick-on" : "m-tick"} />
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Correspondents diagram — fills the closing band of the network list   */
/* ------------------------------------------------------------------ */

const nodes = [
  { city: "LISBON", x: 110, y: 128, label: "38°43′N / 9°08′W" },
  { city: "ROTTERDAM", x: 310, y: 58, label: "51°55′N / 4°29′E" },
  { city: "MEXICO CITY", x: 78, y: 248, label: "19°26′N / 99°08′W" },
  { city: "OSAKA", x: 620, y: 156, label: "34°41′N / 135°30′E" },
] as const;

export function RouteDiagram() {
  const id = useId().replace(/:/g, "");
  return (
    <svg className="route-diagram" viewBox="0 0 800 300" role="img" aria-label="A ruled route diagram linking the four SECTION correspondents in Lisbon, Rotterdam, Mexico City and Osaka, with coordinates.">
      <Grid id={`route-${id}`} width={800} height={300} />
      <rect width="800" height="300" fill={`url(#route-${id})`} />
      <Reg x={18} y={18} />
      <Reg x={782} y={18} />
      <Reg x={18} y={282} />
      <Reg x={782} y={282} />
      {[0, 1, 2, 3, 4].map((index) => (
        <path key={index} d={`M40 ${52 + index * 50}H760`} className="m-thin" opacity="0.4" />
      ))}
      <path d="M110 128L310 58 M110 128L78 248 M310 58L620 156 M78 248L620 156" className="m-route" />
      {nodes.map((node) => (
        <g key={node.city}>
          <circle cx={node.x} cy={node.y} r="6" className="m-node" />
          <path d={`M${node.x - 14} ${node.y}h8 M${node.x + 6} ${node.y}h8 M${node.x} ${node.y - 14}v8 M${node.x} ${node.y + 6}v8`} className="m-line" />
          <text className="m-city" x={node.x > 500 ? node.x - 14 : node.x + 14} y={node.y - 8} textAnchor={node.x > 500 ? "end" : "start"}>{node.city}</text>
          <text className="m-label" x={node.x > 500 ? node.x - 14 : node.x + 14} y={node.y + 10} textAnchor={node.x > 500 ? "end" : "start"}>{node.label}</text>
        </g>
      ))}
      <text className="m-caption" x="40" y="286">FIG. 04 / CORRESPONDENTS — FILED WITH THE MEASURED DRAWING</text>
    </svg>
  );
}
