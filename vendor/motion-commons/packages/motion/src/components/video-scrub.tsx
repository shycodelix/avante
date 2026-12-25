"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { useReducedMotion } from "../hooks/use-reduced-motion.js";
import {
  useScrollProgress,
  type ScrollAnchor,
} from "../hooks/use-scroll-progress.js";
import { clamp } from "../lib/math.js";

export interface VideoScrubProps {
  /** Path or URL to an encoded video with frequent keyframes. */
  src: string;
  /** Still shown before the video can seek, and always under reduced motion. */
  poster?: string;
  /** Optional text transcript exposed to assistive technology. */
  transcript?: string;
  /** Hide the video from assistive technology; use with a transcript or caption track. */
  ariaHidden?: boolean;
  start?: ScrollAnchor;
  end?: ScrollAnchor;
  className?: string;
  style?: CSSProperties;
}

/** Drives a video playhead from scroll position. Scroll up to play in reverse. */
export function VideoScrub({
  src,
  poster,
  transcript,
  ariaHidden,
  start,
  end,
  className,
  style,
}: VideoScrubProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const { ref: containerRef, progress } = useScrollProgress<HTMLDivElement>({
    start,
    end,
  });
  const reduced = useReducedMotion();

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reduced) return;

    let cancelled = false;
    const seek = () => {
      if (cancelled || !Number.isFinite(video.duration) || video.duration <= 0) return;
      const target = clamp(progress) * Math.max(video.duration - 0.05, 0);
      if (Math.abs(video.currentTime - target) > 0.02) video.currentTime = target;
    };

    if (video.readyState >= 1) seek();
    else video.addEventListener("loadedmetadata", seek, { once: true });

    return () => {
      cancelled = true;
      video.removeEventListener("loadedmetadata", seek);
    };
  }, [progress, reduced]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reduced) return;

    // iOS only paints seeked frames after one play/pause cycle.
    let cancelled = false;
    const unlock = () => {
      if (cancelled) return;
      const playback = video.play();
      if (playback) playback.then(() => video.pause()).catch(() => {});
    };

    if (video.readyState >= 1) unlock();
    else video.addEventListener("loadedmetadata", unlock, { once: true });

    return () => {
      cancelled = true;
      video.removeEventListener("loadedmetadata", unlock);
    };
  }, [reduced]);

  return (
    <div
      ref={containerRef}
      className={["hf-video", className].filter(Boolean).join(" ")}
      style={style}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        muted
        playsInline
        preload={reduced ? "metadata" : "auto"}
        aria-hidden={ariaHidden || undefined}
      />
      {transcript ? <p className="hf-sr-only">{transcript}</p> : null}
    </div>
  );
}
