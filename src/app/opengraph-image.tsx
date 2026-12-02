import { OG_ALT, OG_SIZE, brandImage } from "@/lib/og";

export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

/** Shared link previews render the Avante mark and wordmark, never a blank box. */
export default function OpengraphImage() {
  return brandImage();
}
