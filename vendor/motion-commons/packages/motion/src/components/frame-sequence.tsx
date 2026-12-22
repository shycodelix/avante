"use client";

import { useCallback, useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { useReducedMotion } from "../hooks/use-reduced-motion.js";
import {
  useScrollProgress,
  type ScrollAnchor,
} from "../hooks/use-scroll-progress.js";
import { clamp } from "../lib/math.js";

export interface FrameSequenceProps {
  /** Ordered frame URLs. One frame is drawn per scroll step. */
  frames: string[];
  /** Accessible description of the sequence. */
  alt?: string;
  start?: ScrollAnchor;
  end?: ScrollAnchor;
  className?: string;
  style?: CSSProperties;
}

/** Scrubs a canvas image sequence. Smoother than seeking a video in most browsers. */
export function FrameSequence({
  frames,
  alt,
  start,
  end,
  className,
  style,
}: FrameSequenceProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const drawRef = useRef<() => void>(() => {});
  const progressRef = useRef(0);
  const reducedRef = useRef(false);
  const { ref: scrollRef, progress } = useScrollProgress<HTMLDivElement>({
    start,
    end,
  });
  const reduced = useReducedMotion();

  progressRef.current = progress;
  reducedRef.current = reduced;

  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node;
      scrollRef(node);
    },
    [scrollRef],
  );

  const key = frames.join("|");

  useEffect(() => {
    // #621: keep URLs on the element but load frames on demand from draw().
    const images = frames.map((src) => {
      const image = new Image();
      image.decoding = "async";
      image.dataset.src = src;
      return image;
    });
    imagesRef.current = images;

    return () => {
      imagesRef.current = [];
    };
    // `key` captures the ordered frame list without reacting to new array identities.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    // Capture the exact array so cleanup removes listeners from these images,
    // not from the empty array left by the preload effect's cleanup.
    const images = imagesRef.current;
    let ratioSet = false;

    function ensure(index: number) {
      images.forEach((image, i) => {
        const src = image.dataset.src;
        if (!src) return;
        if (Math.abs(i - index) <= 2) {
          if (image.getAttribute("src") !== src) {
            image.addEventListener("load", draw);
            image.src = src;
          }
        } else if (image.getAttribute("src")) {
          image.removeEventListener("load", draw);
          image.removeAttribute("src");
        }
      });
    }

    const draw = () => {
      if (!images.length) return;
      const position = reducedRef.current ? 0 : progressRef.current;
      const index = clamp(
        Math.floor(position * images.length),
        0,
        images.length - 1,
      );
      ensure(index);
      const image = images[index];
      if (!image?.complete || !image.naturalWidth) return;
      if (!ratioSet) {
        ratioSet = true;
        container.style.aspectRatio = `${image.naturalWidth} / ${image.naturalHeight}`;
        resize();
      }

      const scale = Math.max(
        canvas.width / image.naturalWidth,
        canvas.height / image.naturalHeight,
      );
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(
        image,
        (canvas.width - width) / 2,
        (canvas.height - height) / 2,
        width,
        height,
      );
    };

    drawRef.current = draw;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(container.clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(container.clientHeight * ratio));
      draw();
    };

    resize();
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    observer?.observe(container);

    return () => {
      observer?.disconnect();
      images.forEach((image) => image.removeEventListener("load", draw));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    drawRef.current();
  }, [progress, reduced]);

  return (
    <div
      ref={setRef}
      className={["hf-frames", className].filter(Boolean).join(" ")}
      style={style}
      role={alt ? "img" : undefined}
      aria-label={alt}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
