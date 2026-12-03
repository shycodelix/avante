"use client";

import dynamic from "next/dynamic";

import type { SearchEntry } from "@/lib/search-index";

/**
 * Code-splits the palette out of the initial bundle. `ssr: false` is correct
 * here: there is no server-rendered state to preserve and nothing can focus a
 * closed dialog before hydration.
 */
const CommandPalette = dynamic(
  () => import("@/components/command-palette").then((mod) => mod.CommandPalette),
  { ssr: false },
);

export function CommandPaletteMount({ index }: { index: SearchEntry[] }) {
  return <CommandPalette index={index} />;
}
