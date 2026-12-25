"use client";

import { PinnedSection } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { DestinationPanorama, RouteMapArt } from "./art";

const chapters = [
  {
    number: "I",
    place: "reykjavik",
    city: "Reykjavík",
    coordinates: "64.14° N / 21.94° W",
    dates: "06—11 FEB 2026",
    detail: "Six days on the ice, in the water, and along the south coast.",
  },
  {
    number: "II",
    place: "lisbon",
    city: "Lisbon",
    coordinates: "38.72° N / 9.14° W",
    dates: "17—21 APR 2026",
    detail: "Five days of tiled façades, river light, and two hill towns.",
  },
  {
    number: "III",
    place: "kyoto",
    city: "Kyoto",
    coordinates: "35.01° N / 135.77° E",
    dates: "09—15 NOV 2026",
    detail: "Seven days of gateways, gardens, and the last warm trains.",
  },
] as const;

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function RoutePin() {
  return (
    <PinnedSection
      className="route"
      stageClassName="route__stage"
      length="90vh"
      start="top"
      end="bottom"
    >
      {(progress) => {
        const p = clamp01(progress);
        /* Three equal chapters — hard hand-offs, never a blank sticky stage. */
        const segment = p * 3;
        const active = Math.min(2, Math.floor(Math.min(segment, 2.999)));

        return (
          <div className="route__inner">
            <div className="route__head">
              <span className="eyebrow">02 / The route</span>
              <span className="route__legend">Three chapters / one line</span>
            </div>

            <h2 className="route__title">
              Three stops.
              <br />
              One line.
            </h2>

            <div className="route__map-wrap" aria-hidden="true">
              <RouteMapArt progress={p} className="route__map-art" />
            </div>

            <div className="route__chapters">
              {chapters.map((chapter, index) => {
                const isActive = index === active;
                return (
                  <article
                    className={isActive ? "route__chapter is-active" : "route__chapter"}
                    key={chapter.number}
                    aria-hidden={!isActive}
                    style={
                      {
                        opacity: isActive ? 1 : 0,
                        visibility: isActive ? "visible" : "hidden",
                      } as CSSProperties
                    }
                  >
                    <div className="route__chapter-art">
                      <DestinationPanorama place={chapter.place} className="route__panorama" />
                    </div>
                    <div className="route__chapter-copy">
                      <div className="route__stop-top">
                        <span className="route__roman">{chapter.number}</span>
                        <span className="route__dates">{chapter.dates}</span>
                      </div>
                      <h3>{chapter.city}</h3>
                      <span className="route__coords">{chapter.coordinates}</span>
                      <p>{chapter.detail}</p>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="route__nav" aria-hidden="true">
              {chapters.map((chapter, index) => (
                <span
                  className={index === active ? "route__nav-item is-active" : "route__nav-item"}
                  key={chapter.number}
                >
                  {chapter.number} {chapter.city}
                </span>
              ))}
            </div>

            <div className="route__foot">
              <span>Departure log / 2026</span>
              <span style={{ "--route-p": p } as CSSProperties}>
                {String(active + 1).padStart(2, "0")} — {chapters[active].city}
              </span>
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
