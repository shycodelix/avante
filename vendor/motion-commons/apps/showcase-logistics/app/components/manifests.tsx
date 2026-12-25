"use client";

import { ImageReveal, Parallax, Reveal } from "@motion-commons/motion";

const BARS = [2, 1, 3, 1, 2, 4, 1, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 2, 1, 3, 4, 1, 2, 1, 3, 2];
const SCANS = [
  { code: "RTM", time: "04:40", note: "Loaded / seal 8821" },
  { code: "LYS", time: "09:15", note: "Cross-dock / bay 07" },
  { code: "MIL", time: "16:05", note: "Line release / seal intact" },
  { code: "BRI", time: "18:42", note: "Delivered / name on file" },
];

type Document = "note" | "manifest" | "delivery";

const DOCUMENTS: {
  n: string;
  title: string;
  spec: string;
  note: string;
  document: Document;
  direction: "up" | "left";
}[] = [
  {
    n: "01",
    title: "Consignment note",
    spec: "Issued at origin / one page",
    note: "The number is printed once and travels with the box. Every scan after that refers back to it, so there is only one record to read.",
    document: "note",
    direction: "left",
  },
  {
    n: "02",
    title: "Hub manifest",
    spec: "Sorted by lane / four scans",
    note: "A hub manifest lists what is on the trailer in departure order. It is closed at seal time and never edited at the next stop.",
    document: "manifest",
    direction: "up",
  },
  {
    n: "03",
    title: "Proof of delivery",
    spec: "Two-hour slot / name captured",
    note: "Signed at the door, timestamped, and held with the scan history for 24 hours. No delivery is closed from a driver's note.",
    document: "delivery",
    direction: "up",
  },
];

function DocumentArt({ document }: { document: Document }) {
  if (document === "note") {
    return (
      <div className="doc doc--note" aria-hidden="true">
        <svg className="doc__svg" viewBox="0 0 280 360" role="presentation">
          <rect className="doc__sheet" x="12" y="12" width="256" height="336" />
          <rect className="doc__band" x="12" y="12" width="256" height="48" />
          <text className="doc__band-type" x="28" y="42">
            ROUTE / 01
          </text>
          <text className="doc__band-meta" x="248" y="42" textAnchor="end">
            CN
          </text>
          <rect className="doc__stamp-box" x="28" y="78" width="72" height="28" />
          <text className="doc__stamp-type" x="64" y="97" textAnchor="middle">
            R / 01
          </text>
          <text className="doc__k" x="28" y="140">
            CONSIGNMENT
          </text>
          <text className="doc__v" x="28" y="162">
            R01-2026-0148
          </text>
          <line className="doc__rule" x1="28" y1="176" x2="252" y2="176" />
          <text className="doc__k" x="28" y="200">
            LANE
          </text>
          <text className="doc__v" x="28" y="222">
            RTM → BRI
          </text>
          <line className="doc__rule" x1="28" y1="236" x2="252" y2="236" />
          <text className="doc__k" x="28" y="260">
            SEAL
          </text>
          <text className="doc__v" x="28" y="282">
            8821 · ORIGIN LOCKED
          </text>
          {BARS.map((width, index) => (
            <rect
              key={index}
              className="doc__bar"
              x={28 + index * 8}
              y={304}
              width={width}
              height={28}
            />
          ))}
        </svg>
      </div>
    );
  }

  if (document === "manifest") {
    return (
      <div className="doc doc--manifest" aria-hidden="true">
        <svg className="doc__svg" viewBox="0 0 280 360" role="presentation">
          <rect className="doc__sheet" x="12" y="12" width="256" height="336" />
          <rect className="doc__band" x="12" y="12" width="256" height="48" />
          <text className="doc__band-type" x="28" y="42">
            HUB MANIFEST
          </text>
          <text className="doc__band-meta" x="248" y="42" textAnchor="end">
            04
          </text>
          <rect className="doc__stamp-box" x="28" y="78" width="88" height="28" />
          <text className="doc__stamp-type" x="72" y="97" textAnchor="middle">
            HUB / 04
          </text>
          {SCANS.map((scan, index) => {
            const y = 140 + index * 48;
            return (
              <g key={scan.code}>
                <rect className="doc__scan-mark" x="28" y={y - 14} width="10" height="10" />
                <text className="doc__v" x="48" y={y - 4}>
                  {scan.code}
                </text>
                <text className="doc__k" x="108" y={y - 4}>
                  {scan.time}
                </text>
                <text className="doc__k" x="252" y={y - 4} textAnchor="end">
                  {scan.note}
                </text>
                <line className="doc__rule" x1="28" y1={y + 14} x2="252" y2={y + 14} />
              </g>
            );
          })}
          <text className="doc__k" x="140" y="340" textAnchor="middle">
            CLOSED AT SEAL · NO EDITS DOWNSTREAM
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="doc doc--delivery" aria-hidden="true">
      <svg className="doc__svg" viewBox="0 0 280 360" role="presentation">
        <rect className="doc__sheet" x="12" y="12" width="256" height="336" />
        <rect className="doc__band" x="12" y="12" width="256" height="48" />
        <text className="doc__band-type" x="28" y="42">
          PROOF OF DELIVERY
        </text>
        <text className="doc__band-meta" x="248" y="42" textAnchor="end">
          POD
        </text>
        <rect className="doc__stamp-box doc__stamp-box--accent" x="28" y="78" width="110" height="28" />
        <text className="doc__stamp-type" x="83" y="97" textAnchor="middle">
          POD / 18:42
        </text>
        <text className="doc__k" x="28" y="140">
          DELIVERED TO
        </text>
        <text className="doc__v" x="28" y="162">
          A. Moretti / Bari
        </text>
        <line className="doc__rule" x1="28" y1="176" x2="252" y2="176" />
        <text className="doc__k" x="28" y="200">
          SLOT
        </text>
        <text className="doc__v" x="28" y="222">
          16:00 — 18:00
        </text>
        <line className="doc__rule" x1="28" y1="236" x2="252" y2="236" />
        <path
          className="doc__signature"
          d="M40 290 C70 250, 90 310, 120 275 S170 250, 200 285 S230 300, 250 270"
        />
        <line className="doc__rule" x1="28" y1="310" x2="252" y2="310" />
        <text className="doc__k" x="28" y="334">
          SIGNATURE CAPTURED AT DOOR
        </text>
      </svg>
    </div>
  );
}

export function Manifests() {
  return (
    <section className="manifests" id="documents">
      <div className="manifests__head">
        <div>
          <p className="eyebrow">04 / The paperwork</p>
          <Reveal variant="clip" threshold={0.08}>
            <h2>
              Paper that
              <br />
              matches the truck.
            </h2>
          </Reveal>
        </div>
        <p>
          A consignment is only as good as its record. These are the three
          documents that travel with every box, in the same order, on every
          lane we run.
        </p>
      </div>

      <Parallax distance={48} className="manifests__pull">
        <p>If it isn&apos;t scanned, it didn&apos;t move.</p>
      </Parallax>

      <div className="manifests__grid">
        {DOCUMENTS.map((item, index) => (
          <article className="document" key={item.n}>
            <ImageReveal
              className="document__visual"
              direction={item.direction}
              duration={1000}
              delay={index * 90}
            >
              <DocumentArt document={item.document} />
            </ImageReveal>
            <div className="document__meta">
              <span className="document__n">{item.n}</span>
              <span>{item.spec}</span>
            </div>
            <h3 className="document__title">{item.title}</h3>
            <p className="document__note">{item.note}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
