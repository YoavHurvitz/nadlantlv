import { joinRoutes, representativeRoute, type LonLat } from "@fj/film/geometry";

import type { AtlasCoord, AtlasStop } from "./atlas-types";

/** Pairwise representative segments, the same shape build_story stores per hop. */
export function routeThrough(stops: Pick<AtlasStop, "lng" | "lat">[], bend: number): AtlasCoord[] {
  const points: LonLat[] = stops.map((stop) => [stop.lng, stop.lat]);
  if (points.length < 2) return points;
  const segments: LonLat[][] = [];
  for (let index = 1; index < points.length; index++) {
    segments.push(representativeRoute([points[index - 1]!, points[index]!], bend));
  }
  return joinRoutes(segments);
}

export function mainStops(stops: AtlasStop[]): AtlasStop[] {
  return stops.filter((stop) => stop.kind !== "second-origin");
}
