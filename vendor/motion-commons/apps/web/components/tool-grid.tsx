"use client";

import Link from "next/link";
import { Parallax, Reveal, ScrollScrub } from "@motion-commons/motion";

const tools = [
  {
    number: "01",
    name: "Scroll",
    text: "Drive any value from viewport travel. One animation frame loop, passive listeners, no smoothing runtime.",
    href: "/docs#scroll-progress",
    demo: "scroll",
  },
  {
    number: "02",
    name: "Reveal",
    text: "Bring copy and media in on entry. Directional travel, clip wipe, scale, or blur.",
    href: "/docs#reveal",
    demo: "reveal",
  },
  {
    number: "03",
    name: "Parallax",
    text: "Offset layers against the scroll. Opposing travel gives depth without a 3D engine.",
    href: "/docs#parallax",
    demo: "parallax",
  },
  {
    number: "04",
    name: "Pin",
    text: "Hold a full-screen stage while the story moves past it. Progress stays readable.",
    href: "/docs#pinned",
    demo: "pin",
  },
  {
    number: "05",
    name: "Type",
    text: "Stage words and characters on entry, or scrub them one by one with the scroll.",
    href: "/docs#text",
    demo: "type",
  },
  {
    number: "06",
    name: "Media",
    text: "Scrub a video playhead or draw a canvas frame sequence, frame by frame.",
    href: "/docs#video",
    demo: "media",
  },
] as const;

function ScrollDemo() {
  return (
    <ScrollScrub start="enter" end="exit">
      {(p) => (
        <div className="mini mini--scroll" aria-hidden="true">
          <svg viewBox="0 0 180 36" preserveAspectRatio="none">
            <path d="M0 18 L180 18" stroke="currentColor" strokeWidth="1" opacity="0.35" />
            {Array.from({ length: 10 }, (_, i) => (
              <path key={i} d={`M${i * 20} 12 L${i * 20} 24`} stroke="currentColor" strokeWidth="1" opacity="0.4" />
            ))}
            <rect x="0" y="14" width={Math.max(2, p * 180)} height="8" style={{ fill: "var(--signal)" }} />
            <path d={`M${p * 180} 6 L${p * 180} 30`} style={{ stroke: "var(--signal)" }} strokeWidth="3" />
          </svg>
          <span>{Math.round(p * 100)}%</span>
        </div>
      )}
    </ScrollScrub>
  );
}

function RevealDemo() {
  return (
    <div className="mini mini--reveal" aria-hidden="true">
      <Reveal variant="clip" distance="100%" duration={700}>
        <span className="mini__clip">CLIP / WIPE</span>
      </Reveal>
      <Reveal variant="up" delay={140}>
        <span className="mini__caption">ENTRY, NOT A TIMELINE</span>
      </Reveal>
    </div>
  );
}

function ParallaxDemo() {
  return (
    <div className="mini mini--parallax" aria-hidden="true">
      <div className="mini__layers">
        <Parallax distance={26} axis="x">
          <span className="mini__layer mini__layer--front">FG</span>
        </Parallax>
        <Parallax distance={26} axis="x" reverse>
          <span className="mini__layer mini__layer--back">BG</span>
        </Parallax>
      </div>
    </div>
  );
}

function PinDemo() {
  return (
    <ScrollScrub start="enter" end="exit">
      {(p) => (
        <div className="mini mini--pin" aria-hidden="true">
          <span className="mini__pin-frame">
            HOLD
            <span className="mini__pin-fill" style={{ transform: `scaleX(${p})` }} />
          </span>
          <span>{Math.round(p * 100)}%</span>
        </div>
      )}
    </ScrollScrub>
  );
}

function TypeDemo() {
  return (
    <ScrollScrub start="enter" end="exit">
      {(p) => (
        <div className="mini mini--type" aria-hidden="true">
          <span className="mini__type-staged">
            {"TYPE".split("").map((ch, i) => {
              const on = p >= (i + 0.35) / 4;
              return (
                <i
                  key={ch}
                  style={{
                    opacity: on ? 1 : 0.2,
                    transform: `translateY(${on ? 0 : 10}px)`,
                  }}
                >
                  {ch}
                </i>
              );
            })}
          </span>
          <span className="mini__caption">CHARS · {Math.round(p * 100)}%</span>
        </div>
      )}
    </ScrollScrub>
  );
}

function MediaDemo() {
  return (
    <ScrollScrub start="enter" end="exit">
      {(p) => {
        const frame = Math.min(2, Math.floor(p * 3));
        return (
          <div className="mini mini--media" aria-hidden="true">
            <div className="mini__film">
              {[0, 1, 2].map((i) => (
                <svg
                  key={i}
                  className={`mini__frame${i === frame ? " is-active" : ""}`}
                  viewBox="0 0 80 40"
                  preserveAspectRatio="none"
                >
                  <rect width="80" height="40" fill="currentColor" opacity="0.1" />
                  <path d="M0 34 L80 34" stroke="currentColor" strokeWidth="1" opacity="0.45" />
                  <circle cx={18 + i * 22} cy="18" r={7 + i * 3} style={{ fill: "var(--signal)" }} />
                  <path d={`M${18 + i * 22} 4 L${18 + i * 22} 12`} stroke="currentColor" strokeWidth="2" />
                  <text x="4" y="12" fill="currentColor" fontSize="8" opacity="0.7">
                    {String(i + 1).padStart(2, "0")}
                  </text>
                </svg>
              ))}
            </div>
            <span className="mini__film-meter">
              <i style={{ width: `${Math.max(10, p * 100)}%` }} />
            </span>
            <span>F{frame + 1}/3 · SCRUB</span>
          </div>
        );
      }}
    </ScrollScrub>
  );
}

function MiniDemo({ kind }: { kind: (typeof tools)[number]["demo"] }) {
  switch (kind) {
    case "scroll":
      return <ScrollDemo />;
    case "reveal":
      return <RevealDemo />;
    case "parallax":
      return <ParallaxDemo />;
    case "pin":
      return <PinDemo />;
    case "type":
      return <TypeDemo />;
    case "media":
      return <MediaDemo />;
  }
}

export function ToolGrid() {
  return (
    <div className="tool-grid">
      {tools.map((tool) => (
        <Link className="tool" href={tool.href} key={tool.number}>
          <span className="tool__number">{tool.number}</span>
          <span className="tool__name">{tool.name}</span>
          <span className="tool__text">{tool.text}</span>
          <span className="tool__demo" aria-hidden="true">
            <MiniDemo kind={tool.demo} />
          </span>
          <span className="tool__arrow" aria-hidden="true">↗</span>
        </Link>
      ))}
    </div>
  );
}
