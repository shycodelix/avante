import { cn } from "@/lib/cn";
import type { FormResult } from "@/lib/types";

/**
 * Recent-form sparkline.
 *
 * The line plots the running win differential (a win steps up, a loss steps down)
 * so a 3–1 run has a visible shape, while the last result is emphasised with a
 * dot. Text alternative states the exact sequence, so the graphic is never the
 * only carrier of the information.
 */
export function FormSparkline({
  form,
  className,
}: {
  form: FormResult[];
  className?: string;
}) {
  if (form.length === 0) {
    return (
      <span className={cn("text-[10px] text-bone/45", className)} title="No completed series">
        —
      </span>
    );
  }

  const width = 76;
  const height = 18;
  const padding = 3;
  const step = form.length > 1 ? (width - padding * 2) / (form.length - 1) : 0;

  const runs = form.reduce<number[]>((points, result) => {
    const previous = points.at(-1) ?? 0;
    return [...points, previous + (result === "W" ? 1 : -1)];
  }, []);
  const lowest = Math.min(0, ...runs);
  const highest = Math.max(0, ...runs);
  const span = Math.max(1, highest - lowest);

  const points = runs.map((value, index) => {
    const x = padding + index * step;
    const y = height - padding - ((value - lowest) / span) * (height - padding * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const last = points.at(-1)?.split(",") ?? ["0", "0"];
  const positive = form.at(-1) === "W";

  return (
    <span
      className={cn("inline-flex items-center", className)}
      role="img"
      aria-label={`Recent form: ${form.join(" ")}`}
      title={`Recent form: ${form.join(" ")}`}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden
        focusable="false"
      >
        <line
          x1={padding}
          x2={width - padding}
          y1={height - padding}
          y2={height - padding}
          stroke="currentColor"
          strokeOpacity={0.16}
          strokeWidth={1}
        />
        <polyline
          points={points.join(" ")}
          fill="none"
          stroke={positive ? "var(--color-bone, #f1ede3)" : "var(--color-chrome, #2f4bff)"}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx={Number(last[0])}
          cy={Number(last[1])}
          r={2.2}
          fill={positive ? "var(--color-bone, #f1ede3)" : "var(--color-chrome, #2f4bff)"}
        />
      </svg>
      <span className="sr-only">{form.join(" ")}</span>
    </span>
  );
}
