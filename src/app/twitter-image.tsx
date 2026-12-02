import { OG_ALT, OG_SIZE, brandImage } from "@/lib/og";

export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

/** The same card for Twitter/X, which looks for `/twitter-image`. */
export default function TwitterImage() {
  return brandImage();
}
