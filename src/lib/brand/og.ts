import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Brand assets for the Open Graph renderer.
 *
 * `next/og` runs on the Node runtime and needs the actual bytes: the brand kit's
 * lockup, the ink-flow key visual and the licensed typefaces. They are read once
 * per process and cached, so generating twenty share cards costs three file reads.
 *
 * Every path is written out in full so the bundler can trace exactly these files
 * (a computed path segment would pull the whole project into the function), and
 * `next.config.ts` lists the same files under `outputFileTracingIncludes`.
 */
export type OgFont = {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 500 | 700 | 900;
  style: "normal";
};

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  ) as ArrayBuffer;
}

let fontsPromise: Promise<OgFont[]> | null = null;

/** IT Kroxen Black for headlines, Helvena Medium/Regular for everything else. */
export function ogFonts(): Promise<OgFont[]> {
  fontsPromise ??= Promise.all([
    readFile(join(process.cwd(), "src/fonts/og/ITKroxen-Black.ttf")).then(
      (buffer): OgFont => ({
        name: "IT Kroxen",
        data: toArrayBuffer(buffer),
        weight: 900,
        style: "normal",
      }),
    ),
    readFile(join(process.cwd(), "src/fonts/og/Helvena-Medium.ttf")).then(
      (buffer): OgFont => ({
        name: "Helvena",
        data: toArrayBuffer(buffer),
        weight: 500,
        style: "normal",
      }),
    ),
    readFile(join(process.cwd(), "src/fonts/og/Helvena-Regular.ttf")).then(
      (buffer): OgFont => ({
        name: "Helvena",
        data: toArrayBuffer(buffer),
        weight: 400,
        style: "normal",
      }),
    ),
  ]).catch((error: unknown) => {
    // A missing font must not take the share route down: the card falls back to
    // the renderer's default family and still shows the real logo and copy.
    fontsPromise = null;
    console.error("og: brand fonts unavailable", error);
    return [];
  });
  return fontsPromise;
}

let lockupPromise: Promise<string> | null = null;
let backdropPromise: Promise<string> | null = null;

/** The official mark + wordmark, white, on transparency. */
export function ogLockup(): Promise<string> {
  lockupPromise ??= readFile(
    join(process.cwd(), "public/images/avante-lockup.png"),
  )
    .then((buffer) => `data:image/png;base64,${buffer.toString("base64")}`)
    .catch((error: unknown) => {
      lockupPromise = null;
      console.error("og: lockup unavailable", error);
      return "";
    });
  return lockupPromise;
}

/** Ink-flow key visual, already cropped to 1200×630 and darkened. */
export function ogBackdrop(): Promise<string> {
  backdropPromise ??= readFile(join(process.cwd(), "public/images/ink-flow.jpg"))
    .then((buffer) => `data:image/jpeg;base64,${buffer.toString("base64")}`)
    .catch((error: unknown) => {
      backdropPromise = null;
      console.error("og: backdrop unavailable", error);
      return "";
    });
  return backdropPromise;
}
