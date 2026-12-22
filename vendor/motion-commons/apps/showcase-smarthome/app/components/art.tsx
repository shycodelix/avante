import type { CSSProperties } from "react";

/* Original vector artwork for HABITAT. Everything is drawn from lines,
   rectangles and circles — no images, gradients, glow or borrowed assets. */

const ink = "#0c1219";
const paper = "#dfe7ef";
const canvas = "#e7edf3";
const rule = "#9aabbd";
const accent = "#0f52d8";

const mono: CSSProperties = {
  fontFamily: "var(--font-mono), monospace",
  fontSize: "12px",
  letterSpacing: "0.08em",
};

const label: CSSProperties = {
  fontFamily: "var(--font-mono), monospace",
  fontSize: "13px",
  letterSpacing: "0.12em",
};

export function HouseElevation() {
  const tiles = Array.from({ length: 11 }, (_, i) => 90 + i * 46);
  return (
    <svg className="house__svg" viewBox="0 0 640 500" role="img" aria-label="Section elevation of a three-room house with twelve connected devices">
      <g fill="none" stroke={ink} strokeWidth="2">
        <path d="M48 158 320 28 592 158" />
        <path d="M78 158 320 48 562 158" strokeWidth="1" />
        {tiles.map((x) => (
          <path key={x} d={`M${x} ${158 - (x - 48) * 0.47} l-16 16`} strokeWidth="1" opacity="0.5" />
        ))}
        <rect x="80" y="158" width="480" height="292" fill={paper} />
        <path d="M240 158v292M400 158v292" strokeWidth="1.5" />
        <path d="M60 450h520" strokeWidth="1.5" />
      </g>

      {/* Kitchen: cupboard, counter, kettle, plug, sensor */}
      <g fill="none" stroke={ink} strokeWidth="1.5">
        <rect x="100" y="186" width="112" height="78" />
        <path d="M100 225h112M156 186v78" strokeWidth="1" />
        <path d="M104 352h132v10H104z" />
        <path d="M112 352v-24h40v24M172 352v-40h48v40" />
        <path d="M186 288c0-14 26-14 26 0v22h-26z" />
        <path d="M212 294c12 0 14 12 2 14M185 288h28" />
        <circle cx="199" cy="281" r="3" fill={accent} stroke="none" />
        <rect x="118" y="330" width="18" height="12" fill={canvas} />
        <circle cx="127" cy="336" r="2" fill={accent} stroke="none" />
        <circle cx="214" cy="340" r="7" fill={canvas} stroke={accent} strokeWidth="1.5" />
        <circle cx="214" cy="340" r="2.5" fill={accent} stroke="none" />
      </g>
      <text x="100" y="378" style={mono} fill={ink}>KITCHEN / 03</text>

      {/* Living: sofa, floor lamp, rug, wall lamp, motion sensor */}
      <g fill="none" stroke={ink} strokeWidth="1.5">
        <path d="M264 336h112v26H264zM268 336v-24h104v24M272 312v24M364 312v24" />
        <path d="M386 362h56v8h-56zM392 336v26M436 336v26" />
        <path d="M278 398h104M282 404h96M290 410h80" strokeWidth="1" />
        <path d="M348 296v-56M334 240h28l8 18h-44z" />
        <path d="M268 210h36v10H268zM286 220v18" />
        <path d="M268 210 L286 190 L304 210" fill={ink} stroke="none" />
      </g>
      <circle cx="348" cy="238" r="5" fill={accent} />
      <circle cx="286" cy="188" r="4" fill={accent} stroke="none" />
      <circle cx="372" cy="318" r="6" fill={canvas} stroke={accent} strokeWidth="1.5" />
      <circle cx="372" cy="318" r="2" fill={accent} stroke="none" />
      <text x="264" y="378" style={mono} fill={ink}>LIVING / 04</text>

      {/* Hall: stair, console, lock, hub, thermostat, back lock */}
      <g fill="none" stroke={ink} strokeWidth="1.5">
        <path d="M410 420h20v-16h20v-16h20v-16h20v-16h20v-16h16" />
        <path d="M410 420h86" />
        <rect x="412" y="344" width="56" height="8" />
        <path d="M418 352v34M462 352v34" />
        <rect x="520" y="230" width="26" height="72" />
        <circle cx="539" cy="266" r="3" fill={accent} stroke="none" />
        <path d="M520 302h26" />
        <circle cx="150" cy="278" r="18" fill={canvas} stroke={ink} strokeWidth="1.5" />
        <path d="M150 278 L150 266" stroke={accent} strokeWidth="2" />
        <circle cx="150" cy="278" r="3" fill={ink} stroke="none" />
        <rect x="540" y="348" width="16" height="40" />
        <circle cx="548" cy="368" r="2.5" fill={accent} stroke="none" />
      </g>
      <g fill="none" stroke={accent} strokeWidth="1.5">
        <rect x="412" y="300" width="52" height="32" fill={canvas} />
        <path d="M426 300v-16M450 300v-16" />
        <path d="M420 316h6M432 316h6M444 316h6" />
        <circle cx="450" cy="310" r="3" fill={accent} stroke="none" />
      </g>
      <text x="412" y="292" style={mono} fill={accent}>HUB / STUDY</text>
      <text x="410" y="378" style={mono} fill={ink}>HALL / 05</text>

      {/* Device callouts */}
      <g stroke={accent} strokeWidth="1.5" fill="none">
        <path d="M168 278h42" />
        <path d="M348 238v-20h40" />
        <path d="M286 188h-36V170" />
        <path d="M539 302v20h-24" />
        <circle cx="150" cy="278" r="3" fill={accent} />
        <circle cx="348" cy="238" r="3" fill={accent} />
        <circle cx="286" cy="188" r="3" fill={accent} />
        <circle cx="539" cy="302" r="3" fill={accent} />
      </g>
      <text x="214" y="274" style={mono} fill={accent}>DEV 01 / STAT</text>
      <text x="392" y="222" style={mono} fill={accent}>DEV 02 / LAMP</text>
      <text x="214" y="166" style={mono} fill={accent}>DEV 03 / LAMP</text>
      <text x="468" y="330" style={mono} fill={accent}>DEV 10 / LOCK</text>

      {/* Dimension line */}
      <g stroke={ink} strokeWidth="1">
        <path d="M80 470h480M80 464v12M560 464v12" />
        <path d="M80 470l8-4v8zM560 470l-8-4v8z" fill={ink} />
      </g>
      <text x="304" y="490" textAnchor="middle" style={label} fill={ink}>11.4 M — SECTION A/A</text>
      <text x="8" y="16" style={label} fill={ink}>FIG. 01 / ELEVATION · 12 DEVICES</text>
    </svg>
  );
}

export function RoomArt({ scene, local }: { scene: string; local: number }) {
  const night = scene === "EVENING";
  const away = scene === "AWAY";
  const line = night || away ? canvas : ink;
  const softLine = rule;
  const sunY = night ? 168 + local * 34 : 152 - local * 82;
  const sunOpacity = away ? 0 : night ? 0.3 : 1;
  const beamWidth = away ? 28 + local * 18 : night ? 78 + local * 64 : 42 + local * 26;
  const hatch = Array.from({ length: 7 }, (_, i) => 268 + i * 13);
  const wall = away ? "#1a222c" : night ? ink : paper;
  const floor = away ? "#121820" : night ? "#161613" : canvas;
  const windowFill = away ? "#0a1018" : night ? "#101010" : canvas;

  return (
    <svg className="rooms__svg" viewBox="0 0 640 360" aria-hidden="true">
      <rect x="0" y="0" width="640" height="264" fill={wall} />
      <rect x="0" y="264" width="640" height="96" fill={floor} />
      <g stroke={line} strokeWidth="1" opacity="0.75">
        {hatch.map((y) => (
          <path key={y} d={`M0 ${y}h640`} />
        ))}
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${i * 48} 264l-24 96`} opacity="0.35" />
        ))}
      </g>
      <g stroke={line} strokeWidth="2" fill="none">
        <path d="M0 264h640" />
        <rect x="36" y="34" width="176" height="140" fill={windowFill} />
        <path d="M36 74h176M36 114h176M36 154h176M124 34v140" strokeWidth="1" />
      </g>
      {!away && (
        <g opacity={sunOpacity}>
          <circle cx="124" cy={sunY} r="22" fill={accent} />
          <g stroke={accent} strokeWidth="1">
            <path d={`M124 ${sunY - 32}v-14M124 ${sunY + 32}v14M84 ${sunY}h-14M164 ${sunY}h14`} />
            <path d={`M96 ${sunY - 28}l-10-10M152 ${sunY - 28}l10-10M96 ${sunY + 28}l-10 10M152 ${sunY + 28}l10 10`} />
          </g>
        </g>
      )}
      {away && (
        <g opacity={0.35 + local * 0.25}>
          <rect x="48" y="48" width="40" height="28" fill="none" stroke={accent} strokeWidth="1.5" />
          <text x="52" y="66" style={mono} fill={accent}>ARMED</text>
        </g>
      )}

      {/* Table, chair, floor lamp */}
      <g stroke={line} strokeWidth="2" fill="none">
        <path d="M262 262h140v5H262zM278 267v58M386 267v58" />
        <path d="M432 325h58v6h-58zM438 267v58M484 267v58M432 267h58" />
        <path d="M560 264v-88M548 176h24l10 24h-44zM544 264h32" />
      </g>
      {/* Dim standby beam when away; full beam otherwise */}
      <g>
        <path
          d={`M560 200 L${560 - beamWidth / 2} 264 L${560 + beamWidth / 2} 264 Z`}
          fill={accent}
          opacity={away ? 0.08 + local * 0.06 : night ? 0.42 : 0.12}
        />
        {!away &&
          Array.from({ length: 5 }, (_, i) => (
            <path
              key={i}
              d={`M560 208 L${560 - beamWidth / 2 + (i * beamWidth) / 5} 264`}
              stroke={accent}
              strokeWidth="1"
              opacity={night ? 0.5 : 0.18}
            />
          ))}
      </g>

      {/* Door + locked bolts (front + back) */}
      <g stroke={line} strokeWidth="2" fill="none">
        <path d="M40 264V104h84v160" />
        <rect x="98" y="182" width="14" height="30" fill={night || away ? wall : canvas} />
        <circle cx="105" cy="195" r="3" fill={away ? accent : night ? softLine : accent} stroke="none" />
        {away && (
          <>
            <path d="M112 192h22" stroke={accent} strokeWidth="3" />
            <rect x="128" y="186" width="10" height="14" fill={accent} stroke="none" />
            <path d="M580 264V120h44v144" />
            <rect x="598" y="186" width="14" height="30" fill={wall} />
            <circle cx="605" cy="199" r="3" fill={accent} stroke="none" />
            <path d="M598 198h-18" stroke={accent} strokeWidth="3" />
            <rect x="570" y="192" width="10" height="14" fill={accent} stroke="none" />
          </>
        )}
      </g>

      {/* Sensors: armed rings when away */}
      <g>
        <circle
          cx="228"
          cy="212"
          r="8"
          fill={away ? "none" : night ? softLine : accent}
          stroke={away ? accent : line}
          strokeWidth={away ? 2.5 : 1.5}
        />
        {away && <circle cx="228" cy="212" r="3" fill={accent} stroke="none" />}
        <circle
          cx="516"
          cy="230"
          r="8"
          fill={away ? "none" : night ? softLine : accent}
          stroke={away ? accent : line}
          strokeWidth={away ? 2.5 : 1.5}
        />
        {away && <circle cx="516" cy="230" r="3" fill={accent} stroke="none" />}
        {away && (
          <g stroke={accent} strokeWidth="1" fill="none" opacity={0.7 + local * 0.3}>
            <circle cx="228" cy="212" r={14 + local * 6} strokeDasharray="3 4" />
            <circle cx="516" cy="230" r={14 + local * 6} strokeDasharray="3 4" />
          </g>
        )}
      </g>

      {/* Wall lamp dimmed for away */}
      {away && (
        <g>
          <path d="M300 84h40v8H300z" fill={line} stroke="none" opacity="0.5" />
          <path d="M308 92v18M332 92v18" stroke={line} strokeWidth="1.5" />
          <path
            d={`M320 110 L${300 - local * 8} 160 L${340 + local * 8} 160 Z`}
            fill={accent}
            opacity={0.1 + local * 0.08}
          />
          <text x="300" y="76" style={mono} fill={accent}>
            LAMP 03 / 8%
          </text>
        </g>
      )}

      <g style={mono} fill={line}>
        <text x="36" y="92">{away ? "ENTRY / LOCKED" : "ENTRY / DEV 06"}</text>
        <text x="198" y="238">{away ? "SENSOR ARMED" : "STAT / DEV 11"}</text>
        <text x="500" y="256">{away ? "SENSOR ARMED" : "SENSOR / DEV 08"}</text>
        <text x="560" y="150" textAnchor="middle">
          {away ? "LAMP 04 / OFF" : "LAMP 04"}
        </text>
        {away && (
          <text x="580" y="112" textAnchor="middle" fill={accent}>
            BACK / LOCKED
          </text>
        )}
      </g>
      <text x="604" y="26" textAnchor="end" style={label} fill={away ? accent : line}>
        {scene}
      </text>
      {away && (
        <text x="36" y="26" style={label} fill={accent}>
          STATE / AWAY · BRIDGE AWAKE
        </text>
      )}
    </svg>
  );
}

export type DeviceKind = "stat" | "lamp" | "lock";

export function DeviceArt({ kind }: { kind: DeviceKind }) {
  if (kind === "stat") {
    return (
      <svg className="device__svg" viewBox="0 0 300 220" role="img" aria-label="Thermostat with a numbered dial and twelve devices marked">
        <g fill="none" stroke={ink} strokeWidth="1.5">
          <circle cx="150" cy="106" r="72" fill={canvas} />
          <circle cx="150" cy="106" r="60" />
          <circle cx="150" cy="106" r="44" strokeWidth="1" />
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i * Math.PI) / 12;
            const r1 = i % 2 === 0 ? 61 : 65;
            return (
              <path
                key={i}
                d={`M${150 + Math.sin(a) * r1} ${106 - Math.cos(a) * r1} L${150 + Math.sin(a) * 69} ${106 - Math.cos(a) * 69}`}
                stroke={i < 14 ? accent : ink}
                strokeWidth={i % 2 === 0 ? 1.5 : 1}
              />
            );
          })}
          <path d="M150 106 L150 62" stroke={accent} strokeWidth="2" />
          <circle cx="150" cy="106" r="4" fill={ink} />
          <path d="M34 24h22M34 24v22M266 24h-22M266 24v22M34 196h22M34 196v-22M266 196h-22M266 196v-22" strokeWidth="1" />
        </g>
        <text x="150" y="126" textAnchor="middle" style={{ fontFamily: "var(--font-display), sans-serif", fontSize: "38px", fontWeight: 700, letterSpacing: "-0.05em" }} fill={ink}>21°</text>
        <text x="150" y="204" textAnchor="middle" style={mono} fill={accent}>HALL / DEV 01</text>
      </svg>
    );
  }

  if (kind === "lamp") {
    return (
      <svg className="device__svg" viewBox="0 0 300 220" role="img" aria-label="Floor lamp with a cone of light and a dimmer dial">
        <g fill="none" stroke={ink} strokeWidth="1.5">
          <path d="M126 40h48l14 34h-76z" fill={ink} />
          <path d="M150 74v112M118 190h64M136 186l14 4 14-4" />
          <path d="M164 150h18a9 9 0 1 1 0 18h-18" strokeWidth="1" />
          <path d="M34 24h22M34 24v22M266 24h-22M266 24v22M34 196h22M34 196v-22M266 196h-22M266 196v-22" strokeWidth="1" />
        </g>
        <path d="M150 76 L92 200 L208 200 Z" fill={accent} opacity="0.12" />
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} d={`M150 80 L${96 + i * 22} 200`} stroke={accent} strokeWidth="1" opacity="0.5" />
        ))}
        <circle cx="178" cy="159" r="3" fill={accent} />
        <text x="150" y="214" textAnchor="middle" style={mono} fill={accent}>FOUR ROOMS / DEV 02–05</text>
      </svg>
    );
  }

  return (
    <svg className="device__svg" viewBox="0 0 300 220" role="img" aria-label="Door lock with keypad, status light and extended bolt">
      <g fill="none" stroke={ink} strokeWidth="1.5">
        <rect x="106" y="16" width="88" height="172" fill={canvas} />
        <rect x="114" y="24" width="72" height="156" strokeWidth="1" />
        <path d="M194 76h30v34h-30M224 84h12M224 102h12" />
        <path d="M34 24h22M34 24v22M266 24h-22M266 24v22M34 196h22M34 196v-22M266 196h-22M266 196v-22" strokeWidth="1" />
      </g>
      <g fill="none" stroke={ink} strokeWidth="1">
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={128 + (i % 3) * 22} cy={60 + Math.floor(i / 3) * 22} r="6" />
        ))}
      </g>
      <rect x="134" y="134" width="32" height="20" fill={accent} />
      <circle cx="150" cy="38" r="4" fill={accent} />
      <text x="150" y="214" textAnchor="middle" style={mono} fill={accent}>FRONT + BACK / DEV 10–11</text>
    </svg>
  );
}

export const MESH_DEVICES = [
  { label: "BRIDGE", room: "STUDY" },
  { label: "LAMP", room: "KITCHEN" },
  { label: "LAMP", room: "LIVING" },
  { label: "LAMP", room: "HALL" },
  { label: "LAMP", room: "BEDROOM" },
  { label: "SENSOR", room: "ENTRY" },
  { label: "SENSOR", room: "LIVING" },
  { label: "SENSOR", room: "BEDROOM" },
  { label: "LOCK", room: "FRONT" },
  { label: "LOCK", room: "BACK" },
  { label: "STAT", room: "HALL" },
  { label: "PLUG", room: "STUDY" },
];

export function MeshMap({ linked }: { linked: number }) {
  const nodes = MESH_DEVICES.slice(1).map((device, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / 11;
    const radius = i < 5 ? 100 : 158;
    const x = 360 + Math.cos(angle) * radius * 1.25;
    // Keep bottom nodes above the caption band.
    const y = Math.min(200 + Math.sin(angle) * radius * 0.88, 318);
    return {
      ...device,
      x,
      y,
      index: i + 1,
      // Place labels toward the hub when near the caption.
      labelOut: y > 290 ? (x > 360 ? -1 : 1) : x > 360 ? 1 : -1,
    };
  });

  return (
    <svg className="mesh__svg" viewBox="0 0 720 420" role="img" aria-label="Thread mesh topology showing the hub and twelve devices joining one by one">
      <g stroke={ink} strokeWidth="1.25" fill="none" strokeDasharray="4 5" opacity="0.45">
        <circle cx="360" cy="190" r="100" />
        <circle cx="360" cy="190" r="158" />
        <circle cx="360" cy="190" r="210" opacity="0.7" />
      </g>
      <g stroke={ink} strokeWidth="1" opacity="0.35">
        <path d="M360 16v340M76 190h568" />
      </g>
      <text x="12" y="24" style={label} fill={ink}>THREAD MESH / 2.4 GHZ</text>
      <text x="708" y="24" textAnchor="end" style={label} fill={accent}>{String(linked).padStart(2, "0")} / 12 NODES</text>

      {nodes.map((node) => {
        const on = node.index < linked;
        const labelX = node.x + node.labelOut * 19;
        const anchor = node.labelOut > 0 ? "start" : "end";
        return (
          <g key={`${node.label}-${node.room}`}>
            <path
              d={`M360 190 L${node.x} ${node.y}`}
              stroke={on ? accent : ink}
              strokeWidth={on ? 2.4 : 1.25}
              opacity={on ? 1 : 0.35}
              strokeDasharray={on ? undefined : "3 5"}
            />
            <circle
              cx={node.x}
              cy={node.y}
              r="14"
              fill={on ? accent : canvas}
              stroke={on ? accent : ink}
              strokeWidth="2"
            />
            <circle cx={node.x} cy={node.y} r="5" fill={on ? canvas : rule} />
            <text
              x={labelX}
              y={node.y + 4}
              textAnchor={anchor}
              style={mono}
              fill={on ? accent : ink}
            >
              {node.label}
            </text>
            <text
              x={labelX}
              y={node.y + 18}
              textAnchor={anchor}
              style={{ ...mono, fontSize: "10px" }}
              fill={on ? accent : rule}
            >
              {node.room}
            </text>
          </g>
        );
      })}

      <g>
        <circle cx="360" cy="190" r="30" fill={canvas} stroke={ink} strokeWidth="2" />
        <rect x="346" y="176" width="28" height="28" fill={linked > 0 ? accent : canvas} stroke={ink} strokeWidth="2" />
        <path d="M350 176v-10M356 176v-14M362 176v-10M368 176v-14" stroke={ink} strokeWidth="1.5" />
        <text x="360" y="240" textAnchor="middle" style={label} fill={ink}>BRIDGE</text>
        <text x="360" y="258" textAnchor="middle" style={mono} fill={accent}>LOCAL / STUDY</text>
      </g>
      <text x="360" y="404" textAnchor="middle" style={label} fill={ink}>EVERY SCENE STAYS INSIDE THE HOUSE</text>
    </svg>
  );
}

export function HubDiagram() {
  return (
    <svg className="hub__svg" viewBox="0 0 380 150" role="img" aria-label="Bridge hub with four ports, an antenna and a local-only indicator">
      <g fill="none" stroke={ink} strokeWidth="1.5">
        <rect x="34" y="44" width="212" height="72" fill={canvas} />
        <rect x="46" y="56" width="52" height="48" strokeWidth="1" />
        <path d="M114 56h28M114 68h28M114 80h28M114 92h28" strokeWidth="1" />
        <path d="M162 56h70v48h-70z" strokeWidth="1" />
        {Array.from({ length: 6 }, (_, i) => (
          <circle key={i} cx={174 + i * 11} cy="66" r="2" fill={i === 0 ? accent : rule} stroke="none" />
        ))}
        <path d="M212 92v-16M212 76l14-14M212 76l-14-14" />
        <path d="M34 134h212M34 128v12M246 128v12" strokeWidth="1" />
        <circle cx="150" cy="44" r="5" fill={accent} />
        <path d="M150 39V22M138 32a17 17 0 0 1 24 0" strokeWidth="1" />
      </g>
      <text x="34" y="24" style={label} fill={ink}>HUB / STUDY</text>
      <text x="150" y="154" textAnchor="middle" style={mono} fill={ink}>NO ACCOUNT · NO CLOUD</text>
    </svg>
  );
}
