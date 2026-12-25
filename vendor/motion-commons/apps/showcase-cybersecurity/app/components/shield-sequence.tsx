"use client";

import type { CSSProperties } from "react";
import { PinnedSection } from "@motion-commons/motion";
import { ShieldDiagram } from "./shield-diagram";

const LAYERS = [
  {
    id: "perimeter",
    number: "01",
    title: "PERIMETER",
    label: "THE EDGE",
    body: "Every ingress is watched where it meets the network: identity providers, DNS, public applications and the paths out. Traffic is judged before it reaches a person.",
    stack: "EDGE / DNS / WAF / EGRESS",
  },
  {
    id: "identity",
    number: "02",
    title: "IDENTITY",
    label: "THE PERSON",
    body: "One record holds every credential, device and privilege. A session is checked against that record on every step, and access ends when the shift ends.",
    stack: "SSO / MFA / DEVICE / ROLE",
  },
  {
    id: "response",
    number: "03",
    title: "RESPONSE",
    label: "THE HAND",
    body: "Two standing teams take the alert from triage to containment. Ninety seconds to a named analyst, then a recorded decision and a clean hand-back.",
    stack: "SOC / TRIAGE / CONTAIN / VERIFY",
  },
] as const;

export function ShieldSequence() {
  return (
    <section className="shield" id="shield" aria-labelledby="shield-title">
      <PinnedSection
        className="shield__pin"
        stageClassName="shield__stage"
        length="145vh"
      >
        {(progress) => {
          const step = Math.min(2, Math.floor(progress * 3));
          const local = Math.min(1, progress * 3 - step);
          const sceneStyle = {
            "--spin": `${(progress * 90).toFixed(2)}deg`,            "--lock-scale": (0.94 + local * 0.06).toFixed(3),
          } as CSSProperties;

          return (
            <div className="shield__inner shell">
              <div className="shield__head">
                <span className="eyebrow">02 / Three layers</span>
                <span className="eyebrow">Scroll to move through the shield</span>
              </div>

              <div className="shield__body">
                <div className="shield__rail">
                  {LAYERS.map((item, index) => {
                    const filled = Math.max(
                      0,
                      Math.min(1, progress * 3 - index),
                    );
                    return (
                      <div
                        className={`shield__step${index === step ? " is-active" : ""}${index < step ? " is-done" : ""}`}
                        key={item.id}
                      >
                        <span className="shield__step-index">{item.number}</span>
                        <span className="shield__step-name">{item.title}</span>
                        <span className="shield__step-bar">
                          <span style={{ width: `${filled * 100}%` }} />
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="shield__scene">
                  <ShieldDiagram step={step} style={sceneStyle} />
                </div>

                <div className="shield__copies" aria-live="polite">
                  {LAYERS.map((layer, index) => (
                    <div
                      key={layer.id}
                      className={`shield__copy${index === step ? " is-active" : ""}`}
                      aria-hidden={index !== step}
                    >
                      <span className="eyebrow shield__eyebrow">
                        {layer.label} / {layer.number} OF 03
                      </span>
                      <h2 id={index === step ? "shield-title" : undefined}>
                        {layer.title}
                      </h2>
                      <p>{layer.body}</p>
                      <div className="shield__stack">{layer.stack}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="shield__foot">
                <span className="eyebrow">PERIMETER → IDENTITY → RESPONSE</span>
                <span className="shield__progress">
                  <span style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} />
                </span>
                <span className="eyebrow">LOCK / 02</span>
              </div>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
