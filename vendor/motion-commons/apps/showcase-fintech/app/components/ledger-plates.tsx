"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";

const statementLines = [
  ["02 Feb", "Card settlement", "1,840.00"],
  ["04 Feb", "Client invoice 118", "12,500.00"],
  ["07 Feb", "Payroll", "18,960.00"],
  ["11 Feb", "Freight supplier", "3,215.40"],
  ["14 Feb", "VAT receipt", "740.16"],
];

const exportLines = [
  ["02/02", "GBP", "1,840.00", "settlement"],
  ["04/02", "GBP", "12,500.00", "receivable"],
  ["07/02", "GBP", "18,960.00", "payroll"],
  ["11/02", "SEK", "3,215.40", "supplier"],
  ["14/02", "GBP", "740.16", "tax"],
];

const rates = [
  ["GBP", "1.0000"],
  ["EUR", "0.8421"],
  ["USD", "1.2684"],
  ["SEK", "11.092"],
  ["JPY", "187.31"],
  ["CHF", "0.9137"],
  ["CAD", "1.7102"],
  ["AUD", "1.9348"],
];

/** Ruled paper sheet with filled stamp — a page you can actually read. */
function StatementArt() {
  return (
    <div className="sheet">
      <svg className="sheet__ruling" viewBox="0 0 280 360" aria-hidden="true">
        <rect width="280" height="360" fill="var(--paper)" />
        {Array.from({ length: 18 }, (_, i) => (
          <path key={i} d={`M16 ${28 + i * 18}h248`} stroke="var(--tick)" strokeWidth="1" />
        ))}
        <path d="M48 12v336" stroke="var(--accent)" strokeWidth="1.5" />
        <path d="M16 20h248" stroke="var(--ink)" strokeWidth="2" />
      </svg>
      <div className="sheet__content">
        <div className="sheet__head">
          <span>LEDGER / Period 02</span>
          <span>GBP</span>
        </div>
        {statementLines.map(([date, description, amount]) => (
          <div className="sheet__row" key={description}>
            <span>{date}</span>
            <span>{description}</span>
            <span>{amount}</span>
          </div>
        ))}
        <span className="sheet__total">Balance carried: 41,684.22</span>
        <span className="sheet__stamp">RECONCILED</span>
      </div>
    </div>
  );
}

function ExportArt() {
  return (
    <div className="export-card">
      <div className="export-card__head">EXPORT / LEDGER.CSV</div>
      <div className="export-card__columns">
        <span>date</span>
        <span>ccy</span>
        <span>amount</span>
        <span>category</span>
      </div>
      {exportLines.map(([date, currency, amount, category]) => (
        <div className="export-card__row" key={`${date}-${category}`}>
          <span>{date}</span>
          <span>{currency}</span>
          <span>{amount}</span>
          <span>{category}</span>
        </div>
      ))}
      <div className="export-card__bars" aria-hidden="true">
        {[72, 48, 90, 36, 64].map((h, i) => (
          <span key={i} style={{ height: `${h}%` }} />
        ))}
      </div>
      <span className="export-card__foot">SHA-256 sealed · 412 rows · 14 columns</span>
    </div>
  );
}

function RatesArt() {
  return (
    <div className="rates">
      <div className="rates__head">
        <span>Rate card</span>
        <span>140 currencies</span>
      </div>
      <svg className="rates__globe" viewBox="0 0 240 100" aria-hidden="true">
        <rect width="240" height="100" fill="var(--wash)" />
        <circle cx="120" cy="50" r="36" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
        <ellipse cx="120" cy="50" rx="18" ry="36" fill="none" stroke="var(--tick)" />
        <path d="M84 50h72M120 14v72" stroke="var(--tick)" />
        <path d="M88 32h64M88 68h64" stroke="var(--accent)" strokeWidth="1.5" />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect
            key={i}
            x={12 + i * 18}
            y={70 - i * 8}
            width="12"
            height={20 + i * 8}
            fill={i === 3 ? "var(--accent)" : "var(--ink)"}
          />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <rect
            key={`r${i}`}
            x={168 + i * 14}
            y={40 + (i % 2) * 12}
            width="10"
            height={28 - i * 3}
            fill={i === 1 ? "var(--accent)" : "var(--ink)"}
            opacity={0.85}
          />
        ))}
      </svg>
      <div className="rates__list">
        {rates.map(([code, value]) => (
          <div className="rates__row" key={code}>
            <span>{code}</span>
            <span>{value}</span>
          </div>
        ))}
      </div>
      <span className="rates__foot">Fixed at 16:00 London · 28 Feb 2026</span>
    </div>
  );
}

export function LedgerPlates() {
  return (
    <div className="plates">
      <figure className="plate">
        <ImageReveal className="plate__frame" direction="up" duration={950}>
          <Parallax className="plate__move" distance={48}>
            <StatementArt />
          </Parallax>
        </ImageReveal>
        <figcaption className="plate__caption">
          <span className="plate__index">01 / The record</span>
          <span className="plate__title">A page you can read.</span>
          <span className="plate__text">
            Date, source, category, amount, and the reference back to the original document.
          </span>
        </figcaption>
      </figure>

      <figure className="plate">
        <ImageReveal className="plate__frame" direction="up" duration={950} delay={90}>
          <Parallax className="plate__move" distance={48} reverse>
            <ExportArt />
          </Parallax>
        </ImageReveal>
        <figcaption className="plate__caption">
          <span className="plate__index">02 / The handoff</span>
          <span className="plate__title">Bank-grade export.</span>
          <span className="plate__text">
            CSV or PDF, with every adjustment attributed and a digest your auditor can verify.
          </span>
        </figcaption>
      </figure>

      <figure className="plate">
        <ImageReveal className="plate__frame" direction="up" duration={950} delay={180}>
          <Parallax className="plate__move" distance={48}>
            <RatesArt />
          </Parallax>
        </ImageReveal>
        <figcaption className="plate__caption">
          <span className="plate__index">03 / The range</span>
          <span className="plate__title">One book, many currencies.</span>
          <span className="plate__text">
            Hold balances in 140 currencies and close them against a single published rate.
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
