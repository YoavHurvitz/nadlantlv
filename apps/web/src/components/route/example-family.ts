import type { LonLat } from "@fj/film/geometry";

/** Casablanca → Marseille → Haifa. A labeled example, not a client's story. */
export const EXAMPLE_FAMILY = {
  tag: "משפחת דוגמה",
  badge: "דוגמה",
  stops: [
    { id: "casa", name: "קזבלנקה", year: "1954", place: [-7.5898, 33.5731] as LonLat, ring: false },
    { id: "mars", name: "מרסיי", year: "1956", place: [5.3698, 43.2965] as LonLat, ring: false },
    { id: "haifa", name: "חיפה", year: "1956", place: [34.9896, 32.794] as LonLat, ring: true },
  ],
} as const;

export type RoutePlace = {
  id: string;
  name: string;
  year: string;
  place: LonLat | null;
  ring?: boolean;
};
