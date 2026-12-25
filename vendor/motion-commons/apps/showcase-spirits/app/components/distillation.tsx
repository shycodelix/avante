"use client";

import { PinnedSection, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";
import { CaskArt } from "./art";

const phases = [
  {
    code: "01",
    name: "WASH",
    strength: "40% WASH",
    note: "The 120L still takes its first charge. Wash comes in at 40% and climbs the wash column one tray at a time.",
    detail: "Two runs a week. The first hour is watched, not measured.",
  },
  {
    code: "02",
    name: "SPIRIT",
    strength: "46% CUT",
    note: "Over the spirit column the vapour turns twice. We take the heart by nose and stop the run at 46% ABV.",
    detail: "Foreshots and feints are set aside. Only the middle goes to cask.",
  },
  {
    code: "03",
    name: "CASK",
    strength: "8 YEARS",
    note: "Cask 08 was filled in 2017. Eight years in first-fill oak leave 46% ABV and a bottle that needs no water.",
    detail: "One cask, 03 expressions drawn from it, numbered by hand.",
  },
];

function phaseFill(progress: number, index: number): number {
  return clamp((progress - index / phases.length) * phases.length);
}

/* Outgoing copy is hidden instantly and stops taking pointer events; the
   incoming phase fades in only afterwards. Headlines never share the space. */
function swapStyle(isActive: boolean): CSSProperties {
  return {
    opacity: isActive ? 1 : 0,
    pointerEvents: isActive ? "auto" : "none",
    transition: isActive
      ? "opacity 220ms ease 130ms"
      : "opacity 0ms linear 0ms",
  };
}

/** Layered CSS columns: fills rise, the transfer line opens, the cask comes forward. */
export function Distillation() {
  return (
    <PinnedSection
      className="rig-pin"
      stageClassName="rig-pin__stage"
      length="165vh"
      start="top"
      end="bottom"
    >
      {(progress) => {
        const p = clamp(progress);
        const active = p < 1 / 3 ? 0 : p < 2 / 3 ? 1 : 2;
        const phase = phases[active];
        const wash = phaseFill(p, 0);
        const spirit = phaseFill(p, 1);
        const cask = phaseFill(p, 2);
        const transfer = clamp((p - 0.16) / 0.34);

        return (
          <div className="rig__inner">
            <div className="rig__head">
              <span className="eyebrow">DISTIL / 03 — RUN NO. 003</span>
              <span className="rig__phase">PHASE {phase.code} / {phase.name}</span>
            </div>

            <div className={`rig__scene rig__scene--phase-${active}`}>
              <div className="rig" aria-hidden="true">
                <div className={active === 0 ? "column column--wash is-active" : "column column--wash"}>
                  <span className="column__name">WASH / 40%</span>
                  <span className="column__shell">
                    <span className="column__dome" aria-hidden="true" />
                    <span className="column__fill" style={{ height: `${wash * 100}%` }} />
                    <span className="column__plates">
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="column__rivets">
                      {Array.from({ length: 8 }, (_, i) => (
                        <i key={i} />
                      ))}
                    </span>
                    <span className="column__rivets column__rivets--right">
                      {Array.from({ length: 8 }, (_, i) => (
                        <i key={i} />
                      ))}
                    </span>
                  </span>
                  <span className="column__base">01 / CHARGE</span>
                </div>

                <div className={active === 1 ? "column column--spirit is-active" : "column column--spirit"}>
                  <span className="column__name">SPIRIT / 46%</span>
                  <span className="column__shell">
                    <span className="column__dome" aria-hidden="true" />
                    <span className="column__fill" style={{ height: `${spirit * 100}%` }} />
                    <span className="column__plates">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="column__rivets">
                      {Array.from({ length: 8 }, (_, i) => (
                        <i key={i} />
                      ))}
                    </span>
                    <span className="column__rivets column__rivets--right">
                      {Array.from({ length: 8 }, (_, i) => (
                        <i key={i} />
                      ))}
                    </span>
                  </span>
                  <span className="column__base">02 / CUT BY NOSE</span>
                </div>

                <div className="rig__transfer">
                  <span style={{ transform: `scaleX(${transfer})` }} />
                </div>

                <div className="rig__condenser">
                  <span className="rig__condenser-name">CONDENSER</span>
                  <span className="rig__coil">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="rig__condenser-base">COLD / 12°C</span>
                </div>

                <div className={active === 2 ? "rig__cask is-active" : "rig__cask"}>
                  <span className="rig__cask-name">CASK 08 / FIRST FILL</span>
                  <span className="rig__cask-body">
                    <CaskArt level={cask} id="rig" compact />
                  </span>
                  <span className="rig__cask-base">{Math.round(cask * 8)} / 8 YEARS</span>
                </div>
              </div>

              <div className="rig__notes">
                <div className="rig__phases">
                  {phases.map((entry, index) => (
                    <div
                      className="rig__phase-step"
                      key={entry.code}
                      style={swapStyle(index === active)}
                    >
                      <span className="rig__index">{entry.code} / 03</span>
                      <h3>{entry.name}</h3>
                      <p className="rig__note">{entry.note}</p>
                      <p className="rig__detail">{entry.detail}</p>
                      <div className="rig__readout">
                        <span>{entry.strength}</span>
                        <span>{Math.round(p * 100)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="rig__bar" aria-hidden="true">
                  <span style={{ width: `${phaseFill(p, active) * 100}%` }} />
                </div>
              </div>
            </div>

            <div className="rig__foot">
              <span>WASH → SPIRIT → CASK</span>
              <p>From the first charge to eight years in oak, one run at a time.</p>
              <span>{Math.round(p * 100)}%</span>
            </div>
            <div className="rig__track" aria-hidden="true">
              <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
