import { clamp } from "./math.js";

export type RevealVariant = "up" | "down" | "left" | "right" | "scale" | "fade" | "clip";
export type ClipDirection = "up" | "down" | "left" | "right";

/** CSS custom properties that drive a reveal from its hidden state. */
export function revealVars(
  variant: RevealVariant,
  distance: string | number,
  delay: number,
  duration: number,
): Record<string, string> {
  const offset = typeof distance === "number" ? `${distance}px` : distance;

  return {
    "--hf-delay": `${delay}ms`,
    "--hf-duration": `${duration}ms`,
    "--hf-x": variant === "left" ? offset : variant === "right" ? `-${offset}` : "0px",
    "--hf-y": variant === "up" ? offset : variant === "down" ? `-${offset}` : "0px",
    "--hf-scale": variant === "scale" ? "0.92" : "1",
    "--hf-blur": variant === "fade" ? "6px" : "0px",
  };
}

/** clip-path inset for a reveal that uncovers content in `direction`. */
export function clipInset(direction: ClipDirection, progress: number): string {
  const hidden = (1 - clamp(progress)) * 100;
  switch (direction) {
    case "up":
      return `inset(${hidden}% 0 0 0)`;
    case "down":
      return `inset(0 0 ${hidden}% 0)`;
    case "left":
      return `inset(0 ${hidden}% 0 0)`;
    case "right":
      return `inset(0 0 0 ${hidden}%)`;
  }
}

export interface TextWord {
  value: string;
  chars: string[];
}

/** Splits text into words and characters for staggered reveals. */
export function splitText(text: string): TextWord[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((value) => ({ value, chars: Array.from(value) }));
}
