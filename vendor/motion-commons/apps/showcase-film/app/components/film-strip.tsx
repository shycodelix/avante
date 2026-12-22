type FilmStripProps = {
  label: string;
  frames: string[];
  className?: string;
};

/** Original drawn film strip: filled perforations, gate marks, edge lettering. */
export function FilmStrip({ label, frames, className }: FilmStripProps) {
  const holes = Array.from({ length: 28 }, (_, index) => index);

  return (
    <div className={["filmstrip", className].filter(Boolean).join(" ")} aria-hidden="true">
      <div className="filmstrip__perf">
        {holes.map((hole) => (
          <span key={`t-${hole}`} />
        ))}
      </div>
      <div className="filmstrip__track">
        {frames.map((frame, index) => (
          <div className="filmstrip__cell" key={`${frame}-${index}`}>
            <span className="filmstrip__n">{String(index + 1).padStart(2, "0")}</span>
            <span className="filmstrip__frame">
              <span className="filmstrip__frame-fill" />
              <span className="filmstrip__frame-mark" />
              <span className="filmstrip__frame-code">{String(index + 24).padStart(2, "0")}</span>
            </span>
            <span className="filmstrip__caption">{frame}</span>
          </div>
        ))}
        <span className="filmstrip__edge">{label}</span>
      </div>
      <div className="filmstrip__perf">
        {holes.map((hole) => (
          <span key={`b-${hole}`} />
        ))}
      </div>
    </div>
  );
}

export function Sprockets({ count = 9 }: { count?: number }) {
  return (
    <span className="sprockets" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span key={index} />
      ))}
    </span>
  );
}
