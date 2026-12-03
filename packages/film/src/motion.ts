/**
 * Motion for the map film, from the Misham Kan brand kit and Noa's rules.
 * Route drawing is 1800ms. Title cards sit on night. Reduced motion jumps
 * to the end state. Photographs do not breathe, and nothing spins.
 */
export const FPS = 30;
export const ROUTE_DRAW_MS = 1800;
export const NIGHT = "#0B1118";
export const ON_INK = "#F3EBD9";
export const PAPER = "#F3EBD9";
export const SEA = "#D9E3DD";
export const INK = "#1E3345";
export const WINE = "#9A3B2B";
export const GOLD = "#A9843F";
export const SEPIA = "#6B4A34";
export const PARCHMENT = "#E3D3B3";

export function routeDrawFrames(fps = FPS): number {
  return Math.round((ROUTE_DRAW_MS / 1000) * fps);
}
