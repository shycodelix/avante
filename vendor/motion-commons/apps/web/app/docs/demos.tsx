"use client";

import { useState, type ReactNode } from "react";
import {
  FrameSequence,
  ImageReveal,
  Parallax,
  PinnedSection,
  Reveal,
  ScrollScrub,
  TextReveal,
} from "@motion-commons/motion";
import { CopyButton } from "@/components/code-block";

function DemoFrame({
  label,
  note,
  code,
  action,
  children,
}: {
  label: string;
  note?: string;
  code?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="demo">
      <div className="demo__bar">
        <span className="demo__live">LIVE DEMO</span>
        <span className="demo__label">{label}</span>
        {note ? <span className="demo__hint">{note}</span> : null}
        {code ? <CopyButton text={code} className="demo__action" label={`Copy code for ${label}`} /> : null}
        {action}
      </div>
      <div className="demo__stage">{children}</div>
    </div>
  );
}

function ReplayButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="demo__action" onClick={onClick}>
      REPLAY
    </button>
  );
}

/** Drawn elevation used by the parallax demo — foreground layer. */
function ElevationArt() {
  return (
    <svg className="demo__art" viewBox="0 0 460 110" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 96 L460 96" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <path d="M24 96 L24 42 L118 42 L118 96 M118 96 L118 20 L232 20 L232 96 M232 96 L232 56 L330 56 L330 96 M330 96 L330 34 L434 34 L434 96" fill="none" stroke="currentColor" strokeWidth="2" />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M${140 + i * 14} 36 L${140 + i * 14} 84`} stroke="currentColor" strokeWidth="1" opacity="0.45" />
      ))}
      <path d="M118 12 L232 12 M118 8 L118 16 M232 8 L232 16" stroke="currentColor" strokeWidth="1" opacity="0.6" />
    </svg>
  );
}

/** Drawn grid used by the parallax demo — background layer. */
function GridArt() {
  return (
    <svg className="demo__art demo__art--grid" viewBox="0 0 560 100" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: 15 }, (_, i) => (
        <path key={`v${i}`} d={`M${i * 40} 0 L${i * 40} 100`} stroke="currentColor" strokeWidth="1" opacity="0.3" />
      ))}
      {Array.from({ length: 4 }, (_, i) => (
        <path key={`h${i}`} d={`M0 ${i * 32} L560 ${i * 32}`} stroke="currentColor" strokeWidth="1" opacity="0.3" />
      ))}
      <rect x="120" y="32" width="120" height="64" fill="currentColor" opacity="0.12" />
    </svg>
  );
}

const revealCode = `<Reveal variant="up">
  <span>RISE</span>
</Reveal>`;

export function RevealDemo() {
  const [key, setKey] = useState(0);
  const [scrub, setScrub] = useState(1);
  return (
    <DemoFrame
      label="Reveal — before / after"
      note="SCRUB THE PROP"
      code={revealCode}
      action={<ReplayButton onClick={() => setKey((value) => value + 1)} />}
    >
      <div className="demo-compare" key={key}>
        <div className="demo-compare__pane" data-state="before">
          <div className="demo-stage-frame" aria-hidden="true">
            <span className="demo-stage-frame__rule" />
            <span
              className="demo-word"
              style={{
                opacity: 0.22,
                transform: `translateY(${(1 - scrub) * 18 + 18}px)`,
              }}
            >
              RISE
            </span>
            <span
              className="demo-stage-frame__meter"
              style={{ transform: `scaleX(${0.12 + (1 - scrub) * 0.2})` }}
            />
          </div>
          <span className="demo__caption">BEFORE · hidden / translated</span>
        </div>
        <div className="demo-compare__pane" data-state="after">
          <div className="demo-stage-frame" aria-hidden="true">
            <span className="demo-stage-frame__rule" />
            <span
              className="demo-word"
              style={{
                opacity: Math.max(0.15, scrub),
                transform: `translateY(${(1 - scrub) * 28}px)`,
              }}
            >
              RISE
            </span>
            <Reveal variant="clip" delay={80} threshold={0.05}>
              <span className="demo-word demo-word--outline">INTO PLACE</span>
            </Reveal>
            <span
              className="demo-stage-frame__meter"
              style={{ transform: `scaleX(${Math.max(0.15, scrub)})` }}
            />
          </div>
          <span className="demo__caption">AFTER · variant=&quot;clip&quot; · {scrub.toFixed(2)}</span>
        </div>
      </div>
      <label className="demo-scrubber">
        <span>BEFORE</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={scrub}
          onChange={(event) => setScrub(Number(event.target.value))}
          aria-label="Scrub reveal before and after"
        />
        <span>AFTER</span>
      </label>
    </DemoFrame>
  );
}

const parallaxCode = `<Parallax distance={120} axis="y">
  <Elevation />
</Parallax>
<Parallax distance={80} axis="y" reverse>
  <Grid />
</Parallax>`;

export function ParallaxDemo() {
  return (
    <DemoFrame label="Parallax — opposing layers" note="SCROLL THE PAGE" code={parallaxCode}>
      <div className="demo-parallax">
        <Parallax distance={120} axis="y">
          <div className="demo-plate demo-plate--a">
            <ElevationArt />
            <span className="demo-plate__tag">FOREGROUND / ELEVATION</span>
          </div>
        </Parallax>
        <Parallax distance={80} axis="y" reverse>
          <div className="demo-plate demo-plate--b">
            <GridArt />
            <span className="demo-plate__tag">BACKGROUND / GRID</span>
          </div>
        </Parallax>
      </div>
    </DemoFrame>
  );
}

const pinCode = `<PinnedSection length="50vh">
  {(progress) => <Stage progress={progress} />}
</PinnedSection>`;

export function PinDemo() {
  const [manual, setManual] = useState(0.4);
  return (
    <DemoFrame label="PinnedSection — hold the frame" note="SCROLL OR SCRUB" code={pinCode}>
      <PinnedSection length="50vh">
        {(progress) => {
          const use = progress > 0.02 ? progress : manual;
          return (
            <div className="demo-pin">
              <div className="demo-pin__meta">
                <span>PINNED STAGE</span>
                <span>{Math.round(use * 100)}%</span>
              </div>
              <div className="demo-compare demo-compare--pin">
                <div className="demo-compare__pane" data-state="before">
                  <div className="demo-stage-frame demo-stage-frame--pin" aria-hidden="true">
                    <span className="demo-stage-frame__rule" />
                    <span className="demo-pin__title-outline" style={{ opacity: 0.35 }}>
                      HOLD
                    </span>
                    <span className="demo-stage-frame__meter" style={{ transform: "scaleX(0.08)" }} />
                  </div>
                  <span className="demo__caption">BEFORE · progress 0</span>
                </div>
                <div className="demo-compare__pane" data-state="after">
                  <div className="demo-stage-frame demo-stage-frame--pin" aria-hidden="true">
                    <span className="demo-stage-frame__rule" />
                    <div className="demo-pin__title" style={{ opacity: 0.35 + use * 0.65 }}>
                      <span>HOLD THE</span>
                      <span className="demo-pin__title-outline">FRAME</span>
                    </div>
                    <span
                      className="demo-stage-frame__meter"
                      style={{ transform: `scaleX(${Math.max(0.08, use)})` }}
                    />
                  </div>
                  <span className="demo__caption">AFTER · progress {use.toFixed(2)}</span>
                </div>
              </div>
              <div className="demo-pin__scene" aria-hidden="true">
                <svg viewBox="0 0 600 90" preserveAspectRatio="none">
                  <path d="M0 78 L600 78" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                  {Array.from({ length: 10 }, (_, i) => (
                    <path key={i} d={`M${i * 66} 18 L${i * 66} 78`} stroke="currentColor" strokeWidth="1" opacity="0.25" />
                  ))}
                  <rect x={30 + use * 500} y="26" width="42" height="42" style={{ fill: "var(--signal)" }} />
                  <path d={`M${30 + use * 500} 12 L${30 + use * 500} 22`} stroke="currentColor" strokeWidth="2" />
                </svg>
              </div>
              <div className="demo-pin__track">
                <span style={{ transform: `scaleX(${use})` }} />
              </div>
              <label className="demo-scrubber">
                <span>0</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={use}
                  onChange={(event) => setManual(Number(event.target.value))}
                  aria-label="Scrub pin progress"
                />
                <span>1</span>
              </label>
            </div>
          );
        }}
      </PinnedSection>
    </DemoFrame>
  );
}

const textCode = `<TextReveal
  as="h3"
  text="MAKE THE SCROLL COUNT"
  split="words"
  stagger={80}
/>`;

export function TextDemo() {
  const [key, setKey] = useState(0);
  const [scrub, setScrub] = useState(1);
  const words = ["MAKE", "THE", "SCROLL", "COUNT"];
  return (
    <DemoFrame
      label="TextReveal — words"
      note="SCRUB BEFORE → AFTER"
      code={textCode}
      action={<ReplayButton onClick={() => setKey((value) => value + 1)} />}
    >
      <div className="demo-compare" key={key}>
        <div className="demo-compare__pane" data-state="before">
          <span className="demo-headline demo-headline--ghost" aria-hidden="true">MAKE THE SCROLL COUNT</span>
          <span className="demo__caption">BEFORE · unstaged</span>
        </div>
        <div className="demo-compare__pane" data-state="after">
          <span className="demo-headline demo-headline--scrub" aria-hidden="true">
            {words.map((word, i) => {
              const t = words.length <= 1 ? 1 : i / (words.length - 1);
              const on = scrub >= t * 0.92;
              return (
                <span
                  className="demo-headline__word"
                  key={`${word}-${i}`}
                  style={{
                    opacity: on ? 1 : 0.18,
                    transform: `translateY(${on ? 0 : 14}px)`,
                  }}
                >
                  {word}
                </span>
              );
            })}
          </span>
          <TextReveal
            as="h3"
            className="demo-headline demo-headline--live"
            text="MAKE THE SCROLL COUNT"
            split="words"
            stagger={80}
          />
          <span className="demo__caption">AFTER · split=&quot;words&quot; · {scrub.toFixed(2)}</span>
        </div>
      </div>
      <label className="demo-scrubber">
        <span>BEFORE</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={scrub}
          onChange={(event) => setScrub(Number(event.target.value))}
          aria-label="Scrub text reveal before and after"
        />
        <span>AFTER</span>
      </label>
    </DemoFrame>
  );
}

function PlateArt({ variant }: { variant: "one" | "two" }) {
  if (variant === "one") {
    return (
      <svg className="demo__art" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="320" height="220" style={{ fill: "var(--signal)" }} />
        <path d="M0 176 L320 176 M0 44 L320 44" style={{ stroke: "var(--bg)" }} strokeWidth="2" opacity="0.6" />
        <path d="M40 176 L40 92 L104 92 L104 176 M104 176 L104 60 L180 60 L180 176" fill="none" style={{ stroke: "var(--bg)" }} strokeWidth="3" />
        <circle cx="240" cy="110" r="42" fill="none" style={{ stroke: "var(--bg)" }} strokeWidth="3" />
      </svg>
    );
  }
  return (
    <svg className="demo__art" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="220" style={{ fill: "var(--surface-2)" }} />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={`v${i}`} d={`M${i * 46} 0 L${i * 46} 220`} stroke="currentColor" strokeWidth="1" opacity="0.3" />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <path key={`h${i}`} d={`M0 ${i * 44} L320 ${i * 44}`} stroke="currentColor" strokeWidth="1" opacity="0.3" />
      ))}
      <path d="M56 168 L140 84 L212 128 L270 56" fill="none" style={{ stroke: "var(--signal)" }} strokeWidth="5" />
      {[[140, 84], [212, 128], [270, 56]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="8" style={{ fill: "var(--bg)" }} stroke="currentColor" strokeWidth="2" />
      ))}
    </svg>
  );
}

const imageCode = `<ImageReveal direction="right">
  <Plate />
</ImageReveal>`;

export function ImageDemo() {
  const [key, setKey] = useState(0);
  return (
    <DemoFrame
      label="ImageReveal — clip edges"
      note="DEFAULT inView · REVEALS ON ENTRY"
      code={imageCode}
      action={<ReplayButton onClick={() => setKey((value) => value + 1)} />}
    >
      <div className="demo-image-grid" key={key}>
        <div className="demo-image-card">
          <ImageReveal direction="up" duration={900}>
            <PlateArt variant="one" />
          </ImageReveal>
          <span className="demo__caption">PLATE 01 / ELEVATION · direction=&quot;up&quot;</span>
        </div>
        <div className="demo-image-card">
          <ImageReveal direction="right" delay={160} duration={900}>
            <PlateArt variant="two" />
          </ImageReveal>
          <span className="demo__caption">PLATE 02 / ROUTE · direction=&quot;right&quot;</span>
        </div>
      </div>
    </DemoFrame>
  );
}

const scrubCode = `<ScrollScrub start="enter" end="exit">
  {(progress) => <Meter progress={progress} />}
</ScrollScrub>`;

export function ScrubDemo() {
  return (
    <DemoFrame label="ScrollScrub — render prop" note="SCROLL THE PAGE" code={scrubCode}>
      <ScrollScrub className="demo-scrub" start="enter" end="exit">
        {(progress) => (
          <>
            <div className="demo-scrub__head">
              <span>PROGRESS / 0 — 1</span>
              <span className="demo-scrub__value">{progress.toFixed(2).replace(/^0/, "")}</span>
            </div>
            <svg className="demo-scrub__art" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 40 L600 40" stroke="currentColor" strokeWidth="1" opacity="0.5" />
              {Array.from({ length: 11 }, (_, i) => (
                <path key={i} d={`M${i * 60} 34 L${i * 60} 46`} stroke="currentColor" strokeWidth="1" opacity="0.5" />
              ))}
              <rect x="0" y="36" width={Math.max(2, progress * 600)} height="8" style={{ fill: "var(--signal)" }} />
              <path d={`M${progress * 600} 14 L${progress * 600} 54`} style={{ stroke: "var(--signal)" }} strokeWidth="3" />
            </svg>
            <div className="demo-scrub__bar">
              <span style={{ transform: `scaleX(${progress})` }} />
            </div>
          </>
        )}
      </ScrollScrub>
    </DemoFrame>
  );
}

/** Locally generated frames: a rotating ring with one orbiting marker. */
const frames = Array.from({ length: 24 }, (_, index) => {
  const angle = (index / 23) * Math.PI * 2;
  const cx = 320 + Math.cos(angle) * 112;
  const cy = 180 + Math.sin(angle) * 74;
  const tick = (index / 23) * 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="#111113"/><path d="M0 300 L640 300" stroke="#f2efe9" stroke-opacity="0.25" stroke-width="2"/>${Array.from({ length: 16 }, (_, i) => `<path d="M${i * 40} 0 L${i * 40} 360" stroke="#f2efe9" stroke-opacity="0.08"/>`).join("")}<circle cx="320" cy="180" r="112" fill="none" stroke="#f2efe9" stroke-opacity="0.35" stroke-width="2"/><path d="M320 68 A112 112 0 0 1 ${cx.toFixed(1)} ${cy.toFixed(1)}" fill="none" stroke="#ff4b1f" stroke-width="6"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="20" fill="#ff4b1f"/><text x="24" y="52" fill="#f2efe9" font-family="monospace" font-size="22" letter-spacing="3">FRAME ${String(index).padStart(2, "0")} / ${Math.round(tick)}°</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
});

const framesCode = `<FrameSequence frames={frames} alt="Orbit drawn frame by frame" />`;

export function FramesDemo() {
  return (
    <DemoFrame label="FrameSequence — canvas scrub" note="SCROLL THE PAGE" code={framesCode}>
      <FrameSequence
        className="demo-frames"
        frames={frames}
        alt="A marker orbiting a drawn ring, one frame per scroll step"
      />
    </DemoFrame>
  );
}
