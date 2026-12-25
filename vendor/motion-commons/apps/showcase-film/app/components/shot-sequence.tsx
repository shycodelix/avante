"use client";

import type { CSSProperties } from "react";
import { PinnedSection } from "@motion-commons/motion";
import { Sprockets } from "./film-strip";

const SHOTS = [
  {
    id: "slate",
    number: "01",
    title: "SLATE",
    label: "BEFORE THE CAMERA",
    note: "The day starts with a written frame: scene, take, lens and the reason this shot exists. Everyone on the crew reads the same slate.",
    readout: "SC 04 / TK 01 / 40MM",
  },
  {
    id: "take",
    number: "02",
    title: "TAKE",
    label: "ON THE CLOCK",
    note: "We shoot at 24 fps and keep the camera rolling through the pause. The best performance usually arrives after the first take ends.",
    readout: "24 FPS / SYNCHRONISED",
  },
  {
    id: "cut",
    number: "03",
    title: "CUT",
    label: "AFTER THE CAMERA",
    note: "The edit keeps what holds up without music. Timecode, sound and picture stay locked from the first assembly to the final master.",
    readout: "01:24:07:12 / LOCKED",
  },
] as const;

function timecode(progress: number) {
  const frames = Math.floor(progress * 24 * 12);
  const seconds = Math.floor(frames / 24);
  return `00:00:${String(seconds).padStart(2, "0")}:${String(frames % 24).padStart(2, "0")}`;
}

function SlateArt({ local }: { local: number }) {
  return (
    <div
      className="clap"
      style={{ "--clap": `${(-24 + local * 24).toFixed(1)}deg` } as CSSProperties}
    >
      <div className="clap__stick" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} />
        ))}
      </div>
      <div className="clap__board">
        <div className="clap__perf" aria-hidden="true">
          <Sprockets count={16} />
        </div>
        <div className="clap__rows">
          <div className="clap__row">
            <span>PROD.</span>
            <strong>FRAME / 24</strong>
          </div>
          <div className="clap__row">
            <span>SCENE</span>
            <strong>04 / TAKE 01</strong>
          </div>
          <div className="clap__row">
            <span>DATE</span>
            <strong>2026 / SLATE</strong>
          </div>
        </div>
        <span className="clap__number">24</span>
        <div className="clap__perf clap__perf--end" aria-hidden="true">
          <Sprockets count={16} />
        </div>
        <span className="clap__stock">STOCK 24 / 24 FPS / 2.39:1</span>
      </div>
    </div>
  );
}

function TakeArt({ progress, local }: { progress: number; local: number }) {
  return (
    <div className="viewfinder">
      <div className="viewfinder__perf" aria-hidden="true">
        <Sprockets count={18} />
      </div>
      <div className="viewfinder__perf viewfinder__perf--bottom" aria-hidden="true">
        <Sprockets count={18} />
      </div>
      <span className="viewfinder__corner viewfinder__corner--tl" />
      <span className="viewfinder__corner viewfinder__corner--tr" />
      <span className="viewfinder__corner viewfinder__corner--bl" />
      <span className="viewfinder__corner viewfinder__corner--br" />
      <svg className="viewfinder__scene" viewBox="0 0 640 360" aria-hidden="true">
        <rect x="0" y="0" width="640" height="360" fill="rgba(243,239,229,0.03)" />
        <line x1="0" y1="244" x2="640" y2="244" stroke="rgba(243,239,229,0.35)" strokeWidth="2" />
        <rect x="72" y="72" width="196" height="172" fill="none" stroke="rgba(243,239,229,0.28)" strokeWidth="2" />
        <line x1="170" y1="72" x2="170" y2="244" stroke="rgba(243,239,229,0.24)" strokeWidth="1" />
        <circle cx="430" cy="152" r="42" fill="none" stroke="#f3efe5" strokeWidth="2" />
        <path d="M372 244 C372 178 488 178 488 244" fill="none" stroke="#f3efe5" strokeWidth="2" />
        <path d="M392 244 H468 V308 H392 Z" fill="none" stroke="#f3efe5" strokeWidth="2" />
        <line x1="512" y1="40" x2="592" y2="26" stroke="#e23a2b" strokeWidth="4" />
        <rect x="586" y="18" width="24" height="12" rx="2" fill="none" stroke="#e23a2b" strokeWidth="2" />
        <text x="24" y="330" fill="rgba(243,239,229,0.62)" fontSize="13" letterSpacing="3">SC 04 / TK 01 — LOCKED OFF</text>
      </svg>
      <span className="viewfinder__reticle" />
      <span className="viewfinder__rec">
        <span />
        REC
      </span>
      <span className="viewfinder__sweep" style={{ top: `${local * 100}%` }} />
      <div className="viewfinder__bars" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
          <span key={index} style={{ height: `${20 + ((index * 7) % 70)}%` }} />
        ))}
      </div>
      <span className="viewfinder__time">{timecode(progress)}</span>
      <span className="viewfinder__focal">40MM / T2.0</span>
    </div>
  );
}

function CutArt({ progress }: { progress: number }) {
  return (
    <div className="cutboard">
      <div className="cutboard__perf" aria-hidden="true">
        <Sprockets count={20} />
      </div>
      <div className="cutboard__strip" aria-hidden="true">
        {Array.from({ length: 14 }, (_, index) => (
          <span className={index % 3 === 0 ? "is-cut" : ""} key={index} />
        ))}
      </div>
      <div className="cutboard__line hf-cursor-x" style={{ "--hf-cursor": progress } as CSSProperties} />
      <div className="cutboard__frame">
        <span className="cutboard__mark" />
        <span className="cutboard__time">{timecode(progress)}</span>
        <span className="cutboard__label">SETUP 04 / TAKE 01</span>
      </div>
      <div className="cutboard__tracks" aria-hidden="true">
        <span className="cutboard__track cutboard__track--picture" />
        <span className="cutboard__track cutboard__track--sound" />
      </div>
      <div className="cutboard__perf cutboard__perf--bottom" aria-hidden="true">
        <Sprockets count={20} />
      </div>
    </div>
  );
}

/** Exclusive hard cut — active shot at full contrast, never a grey ghost. */
function layerStyle(isActive: boolean): CSSProperties {
  return {
    opacity: isActive ? 1 : 0,
    visibility: isActive ? "visible" : "hidden",
    pointerEvents: isActive ? "auto" : "none",
  };
}

export function ShotSequence() {
  return (
    <section className="shots" id="sequence" aria-labelledby="shot-title">
      <PinnedSection
        className="shots__pin"
        stageClassName="shots__stage"
        length="90vh"
        start="top"
        end="bottom"
      >
        {(progress) => {
          const step = Math.min(
            2,
            Math.floor(Math.min(progress * 3, 2.999)),
          );
          const local = Math.min(1, progress * 3 - step);

          return (
            <div className="shots__inner shell">
              <div className="shots__head">
                <span className="eyebrow">02 / One shot, three states</span>
                <span className="eyebrow">Scroll to move from slate to cut</span>
              </div>

              <div className="shots__body">
                <div className="shots__scene">
                  {SHOTS.map((item, index) => {
                    const active = index === step;
                    return (
                      <div
                        className="shots__scene-layer"
                        data-active={active}
                        key={item.id}
                        style={layerStyle(active)}
                        aria-hidden={!active}
                      >
                        <div className="shots__art-in">
                          {index === 0 ? <SlateArt local={active ? local : 1} /> : null}
                          {index === 1 ? (
                            <TakeArt progress={progress} local={active ? local : 0.5} />
                          ) : null}
                          {index === 2 ? <CutArt progress={progress} /> : null}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="shots__copy">
                  {SHOTS.map((item, index) => {
                    const active = index === step;
                    return (
                      <div
                        className="shots__copy-layer"
                        data-active={active}
                        key={item.id}
                        style={layerStyle(active)}
                        aria-hidden={!active}
                      >
                        <span className="eyebrow shots__eyebrow">
                          {item.number} / {item.label}
                        </span>
                        <h2 id={active ? "shot-title" : undefined}>{item.title}</h2>
                        <p>{item.note}</p>
                        <span className="shots__readout">{item.readout}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="shots__rail">
                {SHOTS.map((item, index) => {
                  const filled = Math.max(
                    0,
                    Math.min(1, progress * 3 - index),
                  );
                  return (
                    <div
                      className={`shots__step${index === step ? " is-active" : ""}${index < step ? " is-done" : ""}`}
                      key={item.id}
                    >
                      <span>{item.number}</span>
                      <span>{item.title}</span>
                      <span className="shots__step-track">
                        <span style={{ width: `${filled * 100}%` }} />
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
