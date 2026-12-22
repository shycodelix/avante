"use client";

import { useScrollProgress } from "@motion-commons/motion";

export function GalleryRail() {
  const { ref, progress } = useScrollProgress<HTMLDivElement>({
    start: "enter",
    end: "exit",
  });
  const seen = Math.min(4, Math.floor(progress * 4.6));

  return (
    <div className="gallery-rail" ref={ref}>
      <span className="eyebrow">PLATES SEEN</span>
      <span className="gallery-rail__count">
        {String(seen).padStart(2, "0")} / 04
      </span>
      <div className="gallery-rail__track">
        <span style={{ transform: `scaleX(${Math.min(1, progress)})`, transformOrigin: "left" }} />
      </div>
      <span className="eyebrow">LOW TIDE → NIGHT TRANSIT</span>
    </div>
  );
}
