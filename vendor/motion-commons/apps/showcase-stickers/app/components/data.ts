import type { GlyphKind, GlyphTone } from "./glyph";

export interface Sheet {
  no: string;
  name: string;
  kind: GlyphKind;
  tone: GlyphTone;
  size: string;
}

export const sheets: Sheet[] = [
  { no: "01", name: "Moth with a luggage tag", kind: "moth", tone: "ink", size: "70 × 55 mm" },
  { no: "02", name: "Sad toast", kind: "toast", tone: "orange", size: "62 × 70 mm" },
  { no: "03", name: "Dog in a raincoat", kind: "dog", tone: "ink", size: "75 × 60 mm" },
  { no: "04", name: "Angry pear", kind: "pear", tone: "orange", size: "58 × 72 mm" },
  { no: "05", name: "Cat on a skateboard", kind: "cat", tone: "ink", size: "68 × 64 mm" },
  { no: "06", name: "Teapot with legs", kind: "teapot", tone: "paper", size: "66 × 70 mm" },
  { no: "07", name: "Frog in a hat", kind: "frog", tone: "orange", size: "60 × 58 mm" },
  { no: "08", name: "Disappointed sun", kind: "sun", tone: "ink", size: "72 × 72 mm" },
  { no: "09", name: "Bicycle with a fish", kind: "bike", tone: "ink", size: "78 × 52 mm" },
  { no: "10", name: "Sleeping axolotl", kind: "axolotl", tone: "orange", size: "80 × 50 mm" },
];
