import { mercY, representativeRoute, type LonLat } from "@fj/film/geometry";

import { routeDraw } from "./route-draw";

export type Pt = { x: number; y: number };

/** Known pins on the engraved poster, so a gazetteer city lands on that art. */
const ANCHORS: { lon: number; lat: number; x: number; y: number }[] = [
  { lon: -7.5898, lat: 33.5731, x: 48, y: 464 },
  { lon: 5.3698, lat: 43.2965, x: 253, y: 269 },
  { lon: 21.0122, lat: 52.2297, x: 499, y: 61 },
  { lon: 34.9896, lat: 32.794, x: 717, y: 480 },
];

function fit(samples: { v: number; out: number }[]): { a: number; b: number } {
  let sV = 0;
  let sV2 = 0;
  let sO = 0;
  let sVO = 0;
  const n = samples.length;
  for (const sample of samples) {
    sV += sample.v;
    sV2 += sample.v * sample.v;
    sO += sample.out;
    sVO += sample.v * sample.out;
  }
  const det = n * sV2 - sV * sV;
  const a = (n * sVO - sV * sO) / det;
  const b = (sV2 * sO - sV * sVO) / det;
  return { a, b };
}

const xFit = fit(ANCHORS.map((anchor) => ({ v: anchor.lon, out: anchor.x })));
const yFit = fit(ANCHORS.map((anchor) => ({ v: mercY(anchor.lat), out: anchor.y })));

export function projectPoster(lon: number, lat: number): Pt {
  const { w, h } = routeDraw.poster;
  const x = xFit.a * lon + xFit.b;
  const y = yFit.a * mercY(lat) + yFit.b;
  return {
    x: Math.min(w - 24, Math.max(24, x)),
    y: Math.min(h - 24, Math.max(24, y)),
  };
}

export function projectLeg(from: LonLat, to: LonLat): Pt[] {
  return representativeRoute([from, to]).map(([lon, lat]) => projectPoster(lon, lat));
}

export function pointAlong(points: Pt[], amount: number): Pt {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1 || amount <= 0) return points[0]!;
  if (amount >= 1) return points[points.length - 1]!;
  const cursor = amount * (points.length - 1);
  const index = Math.min(points.length - 2, Math.floor(cursor));
  const local = cursor - index;
  const a = points[index]!;
  const b = points[index + 1]!;
  return { x: a.x + (b.x - a.x) * local, y: a.y + (b.y - a.y) * local };
}

/** Push the label to the side of the curve that faces away from the route's middle. */
export function labelOffset(at: Pt, prev: Pt | null, next: Pt | null, centroid: Pt): Pt {
  const tangent = next
    ? { x: next.x - (prev?.x ?? at.x), y: next.y - (prev?.y ?? at.y) }
    : { x: at.x - (prev?.x ?? at.x - 1), y: at.y - (prev?.y ?? at.y) };
  const length = Math.hypot(tangent.x, tangent.y) || 1;
  const nx = -tangent.y / length;
  const ny = tangent.x / length;
  const gap = routeDraw.labelGap;
  const left = Math.hypot(at.x + nx * gap - centroid.x, at.y + ny * gap - centroid.y);
  const right = Math.hypot(at.x - nx * gap - centroid.x, at.y - ny * gap - centroid.y);
  const sign = left >= right ? 1 : -1;
  return { x: nx * gap * sign, y: ny * gap * sign };
}

export function toPath(points: Pt[]): string {
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");
}
