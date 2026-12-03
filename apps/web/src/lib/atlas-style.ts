import type { StyleSpecification } from "maplibre-gl";

/**
 * Engraved atlas: paper land, sea fill, water-lines.
 * No roads, no place labels, no emphasized modern borders.
 * Tiles: OpenFreeMap / OpenStreetMap.
 */
export const ATLAS_STYLE: StyleSpecification = {
  version: 8,
  name: "misham-kan-atlas",
  sources: {
    openmaptiles: {
      type: "vector",
      url: "https://tiles.openfreemap.org/planet",
    },
  },
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#F3EBD9" },
    },
    {
      id: "water",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "water",
      paint: { "fill-color": "#D9E3DD" },
    },
    {
      id: "waterway",
      type: "line",
      source: "openmaptiles",
      "source-layer": "waterway",
      minzoom: 3,
      paint: {
        "line-color": "#5C7F8F",
        "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.4, 6, 1.1],
      },
    },
  ],
};
