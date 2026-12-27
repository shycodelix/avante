/* Adapter for the whole MIT rgb-hex repository in vendor/rgb-hex (4.1.0). */
import rgbHex from "../../../vendor/rgb-hex/index.js";

/** Pack three 0..1 channels into one 0xRRGGBB integer, matching the old night-street helper. */
export function toHex(rgb) {
  if (!Array.isArray(rgb) || rgb.length < 3) {
    throw new Error("rgb-hex: expected an RGB array");
  }
  const channels = [0, 1, 2].map((index) =>
    Math.round(Math.max(0, Math.min(1, Number(rgb[index]))) * 255),
  );
  return Number.parseInt(rgbHex(...channels), 16);
}
