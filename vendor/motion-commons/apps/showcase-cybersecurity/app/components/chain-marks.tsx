/** Small filled glyphs for the desk chain strip — distinct from the plate diagrams. */
export function ChainMark({ kind }: { kind: "ingest" | "decide" | "move" }) {
  if (kind === "ingest") {
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" role="presentation">
        <rect className="cm-fill" x="6" y="8" width="10" height="10" />
        <rect className="cm-fill" x="6" y="19" width="10" height="10" />
        <rect className="cm-fill" x="6" y="30" width="10" height="10" />
        <path className="cm-stroke" d="M18 13 H26 M18 24 H26 M18 35 H26" />
        <rect className="cm-frame" x="28" y="14" width="14" height="20" />
        <rect className="cm-fill" x="31" y="18" width="8" height="3" />
        <rect className="cm-fill" x="31" y="24" width="8" height="3" />
        <rect className="cm-fill" x="31" y="30" width="8" height="3" />
      </svg>
    );
  }

  if (kind === "decide") {
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" role="presentation">
        {Array.from({ length: 9 }, (_, index) => {
          const col = index % 3;
          const row = Math.floor(index / 3);
          return (
            <rect
              key={index}
              className={row === col ? "cm-fill" : "cm-frame"}
              x={8 + col * 11}
              y={8 + row * 11}
              width="9"
              height="9"
            />
          );
        })}
        <path className="cm-stroke" d="M40 12 V36" />
        <circle className="cm-fill" cx="40" cy="16" r="3" />
        <circle className="cm-frame" cx="40" cy="24" r="3" />
        <circle className="cm-frame" cx="40" cy="32" r="3" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" role="presentation">
      <path className="cm-stroke" d="M8 24 H40" />
      <circle className="cm-fill" cx="14" cy="24" r="5" />
      <circle className="cm-frame" cx="24" cy="24" r="5" />
      <circle className="cm-frame" cx="34" cy="24" r="5" />
      <rect className="cm-fill" x="11" y="8" width="6" height="6" />
      <rect className="cm-frame" x="21" y="8" width="6" height="6" />
      <rect className="cm-frame" x="31" y="8" width="6" height="6" />
      <path className="cm-stroke" d="M14 14 V19 M24 14 V19 M34 14 V19" />
    </svg>
  );
}
