import type { ReactNode } from "react";

/** Original line drawings of the three rooms. No images or borrowed artwork. */

function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="room-art">
      <svg viewBox="0 0 400 300" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
        <rect
          x="0.5"
          y="0.5"
          width="399"
          height="299"
          fill="var(--paper)"
          stroke="var(--rule)"
          strokeWidth="1"
        />
        {children}
      </svg>
      <span className="room-art__label">{label}</span>
    </div>
  );
}

export function FrontTableArt() {
  return (
    <Frame label="01 / FRONT TABLE — 09:00">
      {/* floor boards */}
      <g stroke="var(--rule)" strokeWidth="0.8" opacity="0.75">
        {[230, 242, 254, 266, 278].map((y) => (
          <path key={y} d={`M12 ${y}H388`} />
        ))}
      </g>
      {/* table top in perspective — larger so furniture reads */}
      <path
        d="M48 150L352 150L384 210L16 210Z"
        fill="var(--wash)"
        stroke="var(--ink)"
        strokeWidth="1.6"
      />
      <path d="M16 210V236M384 210V236" stroke="var(--ink)" strokeWidth="1.6" />
      <path d="M48 150L16 210M352 150L384 210" stroke="var(--ink)" strokeWidth="0.8" opacity="0.45" />
      {/* face-up books with drawn covers */}
      <g stroke="var(--ink)" strokeWidth="1.3">
        <path d="M64 128L148 128L162 168L78 168Z" fill="var(--paper-deep)" />
        <path d="M168 124L256 124L268 164L180 164Z" fill="var(--ink)" />
        <path d="M274 132L356 132L368 172L286 172Z" fill="var(--paper-deep)" />
      </g>
      <g stroke="var(--oxblood)" strokeWidth="1.3">
        <path d="M82 142H128M82 150H116" />
        <circle cx="214" cy="140" r="11" fill="none" />
        <path d="M294 146H340M294 154H328" />
      </g>
      <g stroke="var(--paper)" strokeWidth="1" opacity="0.9">
        <path d="M196 140H232M200 148H224" />
      </g>
      {/* handwritten recommendation cards */}
      <g>
        <rect x="88" y="188" width="78" height="18" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1" />
        <path d="M94 195h64M94 201h44" stroke="var(--ink)" strokeWidth="0.7" opacity="0.6" />
        <rect x="200" y="188" width="78" height="18" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1" />
        <path d="M206 195h64M206 201h50" stroke="var(--ink)" strokeWidth="0.7" opacity="0.6" />
      </g>
      {/* stack of backlist titles */}
      <g stroke="var(--ink)" strokeWidth="1.1">
        {[0, 1, 2, 3, 4].map((i) => (
          <rect
            key={i}
            x="310"
            y={96 - i * 10}
            width="58"
            height="11"
            fill={i === 2 ? "var(--oxblood)" : "var(--paper-deep)"}
          />
        ))}
      </g>
      {/* desk lamp */}
      <g stroke="var(--ink)" strokeWidth="1.4" fill="none">
        <path d="M40 150V84" />
        <path d="M28 84h24l-6 14h-12z" fill="var(--oxblood)" stroke="var(--oxblood)" />
      </g>
      <text x="16" y="28" fill="var(--ink)" fontSize="12" fontFamily="var(--font-mono)">
        NEW BOOKS / FACE UP
      </text>
    </Frame>
  );
}

export function LongRoomArt() {
  const spines = Array.from({ length: 24 }, (_, i) => 18 + ((i * 9) % 16));
  return (
    <Frame label="02 / LONG ROOM — SHELVES">
      <rect x="28" y="48" width="344" height="168" fill="var(--paper-deep)" />
      <path d="M28 48H372V216H28Z" fill="none" stroke="var(--ink)" strokeWidth="1.4" />
      <g stroke="var(--ink)" strokeWidth="1">
        {[104, 152, 200].map((y) => (
          <path key={y} d={`M28 ${y}H372`} />
        ))}
      </g>
      <g fill="var(--wash)" stroke="var(--ink)" strokeWidth="0.8">
        <rect x="28" y="104" width="344" height="6" />
        <rect x="28" y="152" width="344" height="6" />
        <rect x="28" y="200" width="344" height="6" />
      </g>
      {[104, 152].map((y) => (
        <g key={y}>
          {spines.map((h, i) => (
            <rect
              key={i}
              x={36 + i * 14}
              y={y - h}
              width="11"
              height={h}
              fill={i % 7 === 3 ? "var(--oxblood)" : i % 5 === 0 ? "var(--ink)" : "var(--paper)"}
              stroke="var(--ink)"
              strokeWidth="0.7"
            />
          ))}
        </g>
      ))}
      <g>
        {Array.from({ length: 14 }, (_, i) => (
          <rect
            key={i}
            x={44 + i * 22}
            y={200 - (14 + (i % 4) * 5)}
            width="16"
            height={14 + (i % 4) * 5}
            fill={i % 4 === 0 ? "var(--oxblood)" : "var(--paper)"}
            stroke="var(--ink)"
            strokeWidth="0.6"
          />
        ))}
      </g>
      <g stroke="var(--ink)" strokeWidth="1.5" fill="none">
        <ellipse cx="200" cy="242" rx="36" ry="6" fill="var(--wash)" />
        <path d="M172 242V272M228 242V272" />
        <path d="M176 252H224" strokeWidth="1" />
      </g>
      <text x="16" y="28" fill="var(--ink)" fontSize="12" fontFamily="var(--font-mono)">
        780 POETRY TITLES / 12 PRESSES
      </text>
    </Frame>
  );
}

export function BackRoomArt() {
  const chairs = [0, 1, 2, 3, 4, 5];
  return (
    <Frame label="03 / BACK ROOM — 19:00">
      <rect x="48" y="44" width="304" height="96" fill="var(--paper-deep)" stroke="var(--ink)" strokeWidth="1.4" />
      <g stroke="var(--ink)" strokeWidth="0.9" fill="none">
        <path d="M48 92H352M200 44V140" />
        <path d="M116 44V140M284 44V140" />
      </g>
      <g fill="var(--oxblood)" opacity="0.18">
        <rect x="54" y="50" width="58" height="36" />
        <rect x="206" y="50" width="58" height="36" />
      </g>
      <path d="M86 168H314L340 196H60Z" fill="var(--wash)" stroke="var(--ink)" strokeWidth="1.6" />
      <path d="M60 196V224M340 196V224" stroke="var(--ink)" strokeWidth="1.6" />
      <path d="M110 176H290" stroke="var(--ink)" strokeWidth="0.7" opacity="0.45" />
      <g stroke="var(--ink)" strokeWidth="1.1" fill="var(--paper)">
        <path d="M178 172L200 182L178 192Z" />
        <path d="M222 172L200 182L222 192Z" />
      </g>
      <g stroke="var(--ink)" strokeWidth="1.3" fill="none">
        {chairs.map((i) => (
          <g key={i} transform={`translate(${92 + i * 36} 236)`}>
            <path d="M0 0v-22h22v22" />
            <path d="M3 -22v-10h16v10" strokeWidth="1" />
            <path d="M0 0l-4 16M22 0l4 16" strokeWidth="1" />
          </g>
        ))}
      </g>
      <g stroke="var(--oxblood)" strokeWidth="1.5" fill="none">
        <path d="M200 32V98" />
        <path d="M178 98h44l-8 16h-28z" fill="var(--oxblood)" />
      </g>
      <path d="M28 220H372" stroke="var(--ink)" strokeWidth="1" opacity="0.5" />
      <text x="16" y="28" fill="var(--ink)" fontSize="12" fontFamily="var(--font-mono)">
        READING THURSDAY / WORKSHOP SATURDAY
      </text>
    </Frame>
  );
}

export function RoomArt({ kind }: { kind: "front" | "long" | "back" }) {
  if (kind === "front") return <FrontTableArt />;
  if (kind === "long") return <LongRoomArt />;
  return <BackRoomArt />;
}
