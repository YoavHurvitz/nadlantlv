/**
 * Example routes for the hero. One file, so the set can change without touching the draw.
 * Each is labeled «דוגמה». Buenos Aires sits west of this engraved sheet; the map
 * keeps the name and draws the leg in from the edge.
 */
export type ExampleKind = "org" | "way" | "dest";

export type ExampleStop = {
  name: string;
  year: string;
  lon: number;
  lat: number;
  kind: ExampleKind;
};

export type ExampleFamily = {
  id: string;
  stops: ExampleStop[];
};

export const EXAMPLE_FAMILIES: readonly ExampleFamily[] = [
  {
    id: "casablanca",
    stops: [
      { name: "קזבלנקה", year: "1956", lon: -7.62, lat: 33.57, kind: "org" },
      { name: "מרסיי", year: "1957", lon: 5.37, lat: 43.3, kind: "way" },
      { name: "נמל חיפה", year: "1957", lon: 34.99, lat: 32.82, kind: "dest" },
    ],
  },
  {
    id: "kharkiv",
    stops: [
      { name: "חרקוב", year: "1921", lon: 36.23, lat: 49.99, kind: "org" },
      { name: "וינה", year: "1922", lon: 16.37, lat: 48.21, kind: "way" },
      { name: "לוד", year: "1924", lon: 34.9, lat: 31.95, kind: "dest" },
    ],
  },
  {
    id: "baghdad",
    stops: [
      { name: "בגדד", year: "1950", lon: 44.36, lat: 33.31, kind: "org" },
      { name: "לוד", year: "1951", lon: 34.9, lat: 31.95, kind: "dest" },
    ],
  },
  {
    id: "buenos-aires",
    stops: [
      { name: "בואנוס איירס", year: "1960", lon: -58.38, lat: -34.6, kind: "org" },
      { name: "חיפה", year: "1961", lon: 34.99, lat: 32.82, kind: "dest" },
    ],
  },
];

export const EXAMPLE_TAG = "דוגמה";
