"use client";

import { PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const CHAPTERS = [
  {
    id: "01",
    name: "FRAME",
    title: "A frame you can read.",
    copy: "6061 aluminium, drawn once and kept. The 2026 geometry slackens the head angle to 72.5° and shortens the reach by 12 mm. You sit over the front wheel, not behind it.",
    detail: "6061-T6 · 72.5° head · 1,012 mm wheelbase",
  },
  {
    id: "02",
    name: "DRIVE",
    title: "Twenty-two ways forward.",
    copy: "A 2 × 11 drivetrain gives 22 speeds with a 10–42 t cassette. The shifts are short and deliberate, and quiet enough that you still hear the road under the tyres.",
    detail: "2 × 11 · 10–42 t · 11 kg complete",
  },
  {
    id: "03",
    name: "TRAIL",
    title: "Eleven kilograms of purpose.",
    copy: "The complete bike weighs 11 kg in size 54. It climbs without argument, descends without drama, and asks for nothing except a road worth taking.",
    detail: "700c · 32 mm tyres · hydraulic disc brakes",
  },
] as const;

const COGS = [36, 54, 72, 90, 108, 126, 144, 162] as const;
const TEETH_PER_COG = Array.from({ length: 24 }, (_, index) => index * 15);
const CONTOURS = [
  "M0 300 C 90 280, 150 240, 230 250 C 320 262, 370 190, 450 200 C 520 210, 550 150, 600 140",
  "M0 268 C 90 248, 150 208, 230 218 C 320 230, 370 158, 450 168 C 520 178, 550 118, 600 108",
  "M0 236 C 90 216, 150 176, 230 186 C 320 198, 370 126, 450 136 C 520 146, 550 86, 600 76",
  "M0 204 C 90 184, 150 144, 230 154 C 320 166, 370 94, 450 104 C 520 114, 550 54, 600 44",
  "M0 172 C 90 152, 150 112, 230 122 C 320 134, 370 62, 450 72 C 520 82, 550 22, 600 12",
] as const;
const ELEVATION = [28, 42, 34, 66, 58, 92, 74, 110, 86, 64, 48] as const;

function FrameScene() {
  return (
    <svg className="scene-svg" viewBox="0 0 600 380" aria-hidden="true">
      <g className="scene-svg__grid">
        {Array.from({ length: 9 }, (_, index) => (
          <line key={`v${index}`} x1={index * 75} y1="20" x2={index * 75} y2="360" />
        ))}
        {Array.from({ length: 6 }, (_, index) => (
          <line key={`h${index}`} x1="10" y1={30 + index * 66} x2="590" y2={30 + index * 66} />
        ))}
      </g>
      {/* slender stroke tubes — matched to orange callout weight */}
      <g className="scene-svg__frame-lines" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path className="scene-svg__tube-stroke" d="M98 312 L250 84 L446 112" />
        <path className="scene-svg__tube-stroke" d="M250 84 L268 312" />
        <path className="scene-svg__tube-stroke" d="M98 312 L268 312" />
        <path className="scene-svg__tube-stroke" d="M446 112 L466 180" />
        <path className="scene-svg__tube-stroke scene-svg__tube-stroke--fork" d="M466 180 L540 304" />
        <path className="scene-svg__tube-stroke scene-svg__tube-stroke--fork" d="M472 186 L540 304" />
      </g>
      <circle className="scene-svg__hub-front" cx="540" cy="304" r="14" />
      <circle className="scene-svg__hub-front" cx="540" cy="304" r="5" />
      {/* TIG joints */}
      <circle className="scene-svg__node" cx="250" cy="84" r="6" />
      <circle className="scene-svg__node" cx="446" cy="112" r="6" />
      <circle className="scene-svg__node" cx="268" cy="312" r="6" />
      <circle className="scene-svg__node" cx="96" cy="312" r="6" />
      <circle className="scene-svg__node" cx="466" cy="180" r="5" />
      <path className="scene-svg__angle" d="M410 112 A 40 40 0 0 1 444 148" />
      <text className="scene-svg__label scene-svg__label--accent" x="392" y="98">
        72.5° HEAD
      </text>
      <text className="scene-svg__label" x="276" y="118">
        73.5° SEAT
      </text>
      <text className="scene-svg__label" x="478" y="168">
        FORK
      </text>
      <text className="scene-svg__label" x="278" y="280">
        BB
      </text>
      <g className="scene-svg__measure">
        <line x1="96" y1="348" x2="540" y2="348" />
        <line x1="96" y1="340" x2="96" y2="356" />
        <line x1="540" y1="340" x2="540" y2="356" />
        <line x1="268" y1="342" x2="268" y2="354" />
        <line x1="236" y1="60" x2="264" y2="60" />
        <line x1="236" y1="54" x2="236" y2="66" />
        <line x1="264" y1="54" x2="264" y2="66" />
      </g>
      <text className="scene-svg__label" x="318" y="345" textAnchor="middle">
        1,012 MM WHEELBASE
      </text>
      <text className="scene-svg__label scene-svg__label--accent" x="250" y="52" textAnchor="middle">
        Ø 31.8
      </text>
      <text className="scene-svg__caption" x="16" y="32">
        FIG. 01 — MAIN TRIANGLE + FORK / 6061-T6
      </text>
    </svg>
  );
}

function DriveScene() {
  return (
    <svg className="scene-svg" viewBox="0 0 600 380" aria-hidden="true">
      <g className="scene-svg__grid">
        <line x1="300" y1="26" x2="300" y2="350" />
        <line x1="26" y1="188" x2="574" y2="188" />
      </g>
      <g transform="translate(300 188)">
        {COGS.map((diameter, index) => (
          <g key={diameter}>
            <circle
              className={
                index === 5
                  ? "scene-svg__cog scene-svg__cog--active"
                  : "scene-svg__cog"
              }
              r={diameter}
            />
            {TEETH_PER_COG.map((angle) => {
              const radians = (angle * Math.PI) / 180;
              return (
                <line
                  key={angle}
                  className={index === 5 ? "scene-svg__tooth scene-svg__tooth--active" : "scene-svg__tooth"}
                  x1={Math.cos(radians) * (diameter - 5)}
                  y1={Math.sin(radians) * (diameter - 5)}
                  x2={Math.cos(radians) * (diameter + 3)}
                  y2={Math.sin(radians) * (diameter + 3)}
                />
              );
            })}
          </g>
        ))}
        <circle className="scene-svg__cog-core" r="22" />
        <text className="scene-svg__readout" x="0" y="9" textAnchor="middle">
          22
        </text>
      </g>
      <line className="scene-svg__chain" x1="460" y1="118" x2="560" y2="88" />
      <line className="scene-svg__chain" x1="460" y1="258" x2="560" y2="288" />
      <text className="scene-svg__caption" x="16" y="32">
        FIG. 02 — CASSETTE / 10–42 T
      </text>
      <text className="scene-svg__label scene-svg__label--accent" x="16" y="354">
        2 × 11 = 22 SPEEDS
      </text>
    </svg>
  );
}

function TrailScene() {
  return (
    <svg className="scene-svg" viewBox="0 0 600 380" aria-hidden="true">
      <g className="scene-svg__grid">
        {Array.from({ length: 9 }, (_, index) => (
          <line key={`v${index}`} x1={index * 75} y1="20" x2={index * 75} y2="340" />
        ))}
      </g>
      {CONTOURS.map((path) => (
        <path className="scene-svg__contour" key={path} d={path} />
      ))}
      <polyline
        className="scene-svg__route"
        points="10,318 100,270 180,286 260,208 340,236 420,150 500,172 590,96"
      />
      <circle className="scene-svg__marker" cx="420" cy="150" r="10" />
      <g className="scene-svg__bars">
        {ELEVATION.map((height, index) => (
          <rect key={index} x={30 + index * 52} y={352 - height} width="26" height={height} />
        ))}
      </g>
      <text className="scene-svg__caption" x="16" y="32">
        FIG. 03 — ELEVATION / 700C × 32 MM
      </text>
      <text className="scene-svg__label scene-svg__label--accent" x="500" y="368" textAnchor="end">
        11 KG COMPLETE
      </text>
    </svg>
  );
}

const SCENES = [FrameScene, DriveScene, TrailScene];

export function Chapters() {
  return (
    <section className="chapters" id="chapters">
      <PinnedSection
        length="120vh"
        className="chapters__pin"
        stageClassName="chapters__stage"
      >
        {(progress) => {
          const p = Math.min(1, Math.max(0, progress));
          const count = CHAPTERS.length;
          const scaled = p * count;
          const active = Math.min(count - 1, Math.floor(scaled));
          const t = scaled - active;
          const hold =
            active === 0 && t < 0.1
              ? 1
              : t < 0.12
                ? t / 0.12
                : active === count - 1 || t <= 0.88
                  ? 1
                  : 1 - (t - 0.88) / 0.12;
          const counter = String(Math.round(p * 100)).padStart(3, "0");

          return (
            <div className="chapters__inner" style={{ "--p": p } as CSSProperties}>
              <div className="chapters__head">
                <span className="eyebrow">03 / 05 — Three chapters</span>
                <span className="chapters__counter">{counter} / 100</span>
              </div>

              <div className="chapters__body">
                <div className="chapters__scene">
                  {SCENES.map((Scene, index) => {
                    const isActive = index === active;
                    return (
                      <div
                        className={isActive ? "scene is-active" : "scene"}
                        key={CHAPTERS[index].id}
                        style={
                          {
                            opacity: isActive ? 1 : 0,
                            visibility: isActive ? "visible" : "hidden",
                            pointerEvents: isActive ? "auto" : "none",
                          } as CSSProperties
                        }
                      >
                        <Scene />
                        <span className="scene__name">{CHAPTERS[index].name}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="chapters__copy">
                  <ol className="chapters__list">
                    {CHAPTERS.map((chapter, index) => (
                      <li
                        className={index === active ? "is-active" : undefined}
                        aria-current={index === active ? "step" : undefined}
                        key={chapter.id}
                      >
                        <span className="chapters__num">{chapter.id}</span>
                        <span>{chapter.name}</span>
                      </li>
                    ))}
                  </ol>
                  <div
                    className="chapters__copy-swap"
                    key={CHAPTERS[active].id}
                    style={
                      {
                        opacity: Math.max(hold, 0.92),
                        visibility: hold > 0.02 ? "visible" : "hidden",
                        transform: `translate3d(0, ${(1 - hold) * 12}px, 0)`,
                      } as CSSProperties
                    }
                  >
                    <h2>{CHAPTERS[active].title}</h2>
                    <p>{CHAPTERS[active].copy}</p>
                    <span className="chapters__detail">{CHAPTERS[active].detail}</span>
                  </div>
                </div>
              </div>

              <div className="chapters__foot">
                <span>Frame · Drive · Trail</span>
                <span>2026 geometry · 11 kg · 22 speeds</span>
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
