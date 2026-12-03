/**
 * Monogram tile backgrounds for entries without photography.
 *
 * Shared by the gallery grid and the lightbox so an entry keeps the same colour
 * in both views. Kept out of the lightbox module on purpose: the grid must not
 * import the lightbox (and its animation library) just to read a gradient.
 */
export const TILE_GRADIENTS = [
  "linear-gradient(150deg, #1a2436 0%, #0d1013 70%)",
  "linear-gradient(150deg, #2a1f2e 0%, #0d1013 70%)",
  "linear-gradient(150deg, #142a26 0%, #0d1013 70%)",
  "linear-gradient(150deg, #2c2519 0%, #0d1013 70%)",
] as const;

export function tileGradient(index: number): string {
  return TILE_GRADIENTS[index % TILE_GRADIENTS.length] ?? TILE_GRADIENTS[0];
}
