import type { CSSProperties } from "react";

type PressMachineProps = {
  /** 0 → 1 compression of the basket. */
  crush: number;
  /** 0 → 1 visibility of the juice stream. */
  drip: number;
  /** 0 → 1 fill level of the bottle. */
  bottle: number;
};

const label: CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: 12,
  letterSpacing: "0.1em",
  fill: "var(--ink)",
};

const small: CSSProperties = { ...label, fontSize: 11 };

/**
 * A cold-press rig drawn entirely from SVG geometry: hopper, auger, cloth
 * stack, slatted basket, travelling platen, juice stream and a fillable bottle.
 * No images, gradients or external assets are used.
 */
export function PressMachine({ crush, drip, bottle }: PressMachineProps) {
  const platenDrop = crush * 42;
  const liquidHeight = bottle * 38;

  return (
    <div className="press__machine" aria-hidden="true">
      <svg
        className="press__svg"
        viewBox="0 0 520 380"
        xmlns="http://www.w3.org/2000/svg"
        role="presentation"
      >
        <defs>
          <pattern id="pm-grid" width="26" height="26" patternUnits="userSpaceOnUse">
            <path
              d="M26 0 H0 V26"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.13"
              strokeWidth="1"
            />
          </pattern>
          <clipPath id="pm-bottle-clip">
            <path d="M374 300 L374 338 Q374 346 382 346 L422 346 Q430 346 430 338 L430 300 Q418 292 402 292 Q386 292 374 300 Z" />
          </clipPath>
        </defs>

        <rect width="520" height="380" fill="url(#pm-grid)" />

        {/* registration marks */}
        <g stroke="var(--ink)" strokeWidth="1">
          <path d="M14 20 H26 M20 14 V26 M494 20 H506 M500 14 V26" />
          <path d="M14 360 H26 M20 354 V366 M494 360 H506 M500 354 V366" />
        </g>

        {/* frame */}
        <rect x="44" y="24" width="432" height="14" fill="var(--ink)" />
        <rect x="58" y="38" width="12" height="306" fill="var(--ink)" />
        <rect x="450" y="38" width="12" height="306" fill="var(--ink)" />
        <rect x="38" y="344" width="444" height="12" fill="var(--ink)" />
        <path d="M74 356 h36 v10 h-36 Z M410 356 h36 v10 h-36 Z" fill="var(--ink)" />

        {/* 01 — hopper with whole fruit */}
        <path d="M92 52 H186 L158 116 H120 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" />
        <path d="M92 52 H186" stroke="var(--ink)" strokeWidth="3" />
        <g stroke="var(--ink)" strokeWidth="2">
          <circle cx="122" cy="76" r="12" fill="var(--accent)" />
          <circle cx="146" cy="84" r="13" fill="var(--cream)" />
          <circle cx="166" cy="74" r="11" fill="var(--paper)" />
          <path d="M110 76 H134 M122 64 V88 M136 84 V96 M140 84 H152 M166 63 V85" strokeWidth="1" />
        </g>
        <text x="92" y="44" style={label}>01 HOPPER</text>
        <text x="194" y="70" style={small}>18 KG / WHOLE FRUIT</text>

        {/* 02 — screw / auger with helical thread */}
        <rect x="120" y="128" width="186" height="34" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" />
        <g stroke="var(--ink)" strokeWidth="1.5">
          {Array.from({ length: 9 }, (_, index) => (
            <path key={index} d={`M${132 + index * 20} 130 l16 30`} />
          ))}
        </g>
        <circle cx="120" cy="145" r="8" fill="var(--cream)" stroke="var(--ink)" strokeWidth="2" />
        <circle cx="306" cy="145" r="8" fill="var(--cream)" stroke="var(--ink)" strokeWidth="2" />
        <text x="120" y="178" style={small}>02 AUGER / 90 S</text>

        {/* 03 — cloth stack and slatted basket */}
        <rect x="272" y="184" width="150" height="96" fill="var(--cream)" stroke="var(--ink)" strokeWidth="2" />
        <g stroke="var(--ink)" strokeOpacity="0.5" strokeWidth="1">
          {Array.from({ length: 9 }, (_, index) => (
            <path key={index} d={`M${284 + index * 16} 186 V278`} />
          ))}
        </g>
        <g stroke="var(--ink)" strokeWidth="2">
          <circle cx="302" cy="206" r="14" fill="var(--accent)" />
          <circle cx="334" cy="210" r="13" fill="var(--paper)" />
          <circle cx="366" cy="205" r="14" fill="var(--cream)" />
          <path d="M288 206 H316 M302 192 V220 M322 210 H346 M334 197 V223 M352 205 H380 M366 191 V219" strokeWidth="1" />
        </g>
        <g>
          <path d="M274 232 H420 V239 H274 Z M274 244 H420 V251 H274 Z M274 256 H420 V263 H274 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
        </g>
        <path d="M252 242 H270" stroke="var(--ink)" strokeWidth="1" />
        <text x="88" y="246" style={small}>03 CLOTH + BASKET</text>

        {/* travelling platen */}
        <g transform={`translate(0 ${platenDrop})`}>
          <path d="M298 160 V148 M396 160 V148" stroke="var(--ink)" strokeWidth="3" />
          <rect x="282" y="160" width="130" height="16" fill="var(--ink)" />
          <rect x="282" y="172" width="130" height="4" fill="var(--accent)" />
        </g>

        {/* juice stream */}
        <g opacity={drip}>
          <path d="M348 280 V292 H402 V300" fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinejoin="round" />
          <circle cx="360" cy="286" r="3" fill="var(--accent)" />
          <circle cx="380" cy="292" r="3" fill="var(--accent)" />
          <circle cx="402" cy="296" r="4" fill="var(--accent)" />
        </g>

        {/* 04 — bottle with a live fill level */}
        <rect x="386" y="278" width="28" height="10" fill="var(--ink)" />
        <g stroke="var(--cream)" strokeWidth="1">
          {Array.from({ length: 5 }, (_, index) => (
            <path key={index} d={`M${390 + index * 5} 278 V288`} />
          ))}
        </g>
        <rect x="390" y="288" width="20" height="10" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" />
        <path d="M374 300 L374 338 Q374 346 382 346 L422 346 Q430 346 430 338 L430 300 Q418 292 402 292 Q386 292 374 300 Z" fill="var(--cream)" stroke="var(--ink)" strokeWidth="2" />
        <g clipPath="url(#pm-bottle-clip)">
          <rect x="370" y={346 - liquidHeight} width="64" height={liquidHeight} fill="var(--accent)" />
        </g>
        <path d="M374 300 L374 338 Q374 346 382 346 L422 346 Q430 346 430 338 L430 300" fill="none" stroke="var(--ink)" strokeWidth="2" />
        <rect x="380" y="312" width="44" height="24" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
        <text x="402" y="328" textAnchor="middle" style={small}>P / 3</text>
        <text x="476" y="310" textAnchor="end" style={small}>04 BOTTLE</text>
        <text x="476" y="326" textAnchor="end" style={label}>11 L</text>

        {/* measurement line */}
        <path d="M44 372 H476 M44 368 V376 M476 368 V376" stroke="var(--ink)" strokeWidth="1" />
        <text x="260" y="367" textAnchor="middle" style={small}>18 KG IN / 11 L OUT / PULP COMPOSTED</text>
        <text x="92" y="320" style={small}>ROOM 4°C</text>
      </svg>
    </div>
  );
}
