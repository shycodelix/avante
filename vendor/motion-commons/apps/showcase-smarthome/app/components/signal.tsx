"use client";

import { clamp, easeOutCubic, PinnedSection } from "@motion-commons/motion";
import { MESH_DEVICES, MeshMap } from "./art";

/** Mesh join counter is driven by pin progress so it counts while on screen. */
export function Signal() {
  return (
    <section className="signal" id="signal">
      <PinnedSection
        className="signal__pin"
        stageClassName="signal__stage"
        length="100vh"
        start="top"
        end="bottom"
      >
        {(progress) => {
          const p = clamp(progress);
          /* Enter with nodes already joining — never 00 / 12 on screen. */
          const linked = Math.min(
            MESH_DEVICES.length,
            Math.max(2, Math.round(2 + p * (MESH_DEVICES.length - 2))),
          );
          const percent = Math.round((linked / MESH_DEVICES.length) * 100);

          return (
            <>
              <div className="signal__head">
                <span className="eyebrow">04 / Local control</span>
                <h2>The mesh stays in the house.</h2>
              </div>

              <div className="signal__body">
                <div className="signal__left">
                  <MeshMap linked={linked} />
                  <div className="signal__mesh" aria-hidden="true">
                    {MESH_DEVICES.map((device, index) => (
                      <div
                        key={`${device.label}-${device.room}`}
                        className={
                          index < linked
                            ? "signal__node is-linked"
                            : "signal__node"
                        }
                        style={{
                          opacity:
                            0.55 +
                            easeOutCubic(
                              clamp(p * MESH_DEVICES.length - index),
                            ) *
                              0.45,
                        }}
                      >
                        <i />
                        <span>{device.label}</span>
                        <small>{device.room}</small>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="signal__readout">
                  <span className="signal__count">
                    <em>{String(linked).padStart(2, "0")}</em>
                    <small>/ 12</small>
                  </span>
                  <span className="signal__state">
                    {linked === MESH_DEVICES.length
                      ? "MESH COMPLETE"
                      : "JOINING MESH"}
                  </span>
                  <dl className="signal__facts">
                    <div>
                      <dt>Protocol</dt>
                      <dd>Thread, 2.4 GHz</dd>
                    </div>
                    <div>
                      <dt>Hub</dt>
                      <dd>Local, in the study</dd>
                    </div>
                    <div>
                      <dt>Account</dt>
                      <dd>None required</dd>
                    </div>
                  </dl>
                  <p>
                    A scene is a list of device commands stored on the hub. If
                    the internet drops, the house keeps the hour.
                  </p>
                </div>
              </div>

              <div className="signal__foot">
                <span>{percent}% OF NODES LINKED</span>
                <div className="signal__rail" aria-hidden="true">
                  <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
                </div>
              </div>
            </>
          );
        }}
      </PinnedSection>
    </section>
  );
}
